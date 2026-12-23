// Discovers extensions/, activates their backends and serves their routes
import fs from "fs";
import Module from "module";
import path from "path";
import Logger from "bunyan";
import express, { Request, Response, Router } from "express";
import { ExtensionManifest, PermissionDeclaration, resolveExtensions } from "../../../common/src/extensions/manifest";
import { hasPermission } from "../../../common/src/permissions";
import { SAGE_ROOT_PATH } from "../../../common/src/backend/BackendConstants";
import SageDB from "../db/SageDB";
import { extensionStates } from "../db/schema";
import HttpError from "../helpers/HttpError";
import JWTVerify from "../helpers/JWTVerify";
import Permissions from "../helpers/Permissions";
import APIRouter from "../api/APIRouter";
import { BackendContext, BackendExtension, ExtensionAdmin, ExtensionRequest, RouteHandler, RouteMethod, StreamHandler } from "./types";

const resolver = Module as unknown as { _resolveFilename: (request: string, ...rest: unknown[]) => string };
const resolveFilename = resolver._resolveFilename;
resolver._resolveFilename = function (request: string, ...rest: unknown[]) {
    const target = request === "@sage/backend" ? path.resolve(__dirname, "../sdk") : request;
    return resolveFilename.call(this, target, ...rest);
};

const CODE_DIR = path.resolve(__dirname, "../../../extensions");

const STREAM_LIFETIME = 30 * 60 * 1000;

export function readManifests(): ExtensionManifest[] {
    const dir = path.resolve(SAGE_ROOT_PATH, "extensions");
    return fs.readdirSync(dir, { withFileTypes: true })
        .filter(e => e.isDirectory() && fs.existsSync(path.join(dir, e.name, "extension.json")))
        .map(e => {
            const manifest: ExtensionManifest = JSON.parse(fs.readFileSync(path.join(dir, e.name, "extension.json"), "utf-8"));
            if (manifest.id !== e.name) throw new Error(`extensions/${e.name}: id must match the folder name`);
            return manifest;
        });
}

export default class ExtensionHost implements ExtensionAdmin {
    public readonly manifests = readManifests();
    public readonly declaredPermissions: (PermissionDeclaration & { extension: string })[] = this.manifests.flatMap(m => (m.permissions ?? []).map(p => ({ ...p, extension: m.id })));
    public readonly permissions: Permissions;

    private services = new Map<string, unknown>();
    private router: Router = express.Router();
    private failed = new Set<string>();
    private enabled = new Set<string>();

    constructor(private db: SageDB, private log: Logger) {
        this.permissions = new Permissions(db, this.declaredPermissions);
        this.services.set("permissions", this.permissions);
        this.services.set("extensions", this);
    }

    private async overrides(): Promise<Record<string, boolean>> {
        const rows = await this.db.client.select().from(extensionStates);
        return Object.fromEntries(rows.map(r => [r.extensionID, r.enabled]));
    }

    private async refresh(): Promise<void> {
        const overrides = await this.overrides();
        for (const id of this.failed) overrides[id] = false;
        this.enabled = new Set(resolveExtensions(this.manifests, overrides).map(m => m.id));
    }

    public enabledIDs(): string[] {
        return [...this.enabled];
    }

    public enabledManifests(): ExtensionManifest[] {
        return this.manifests.filter(m => this.enabled.has(m.id));
    }

    async list() {
        const overrides = await this.overrides();
        return this.manifests.map(m => ({
            ...m,
            enabled: this.enabled.has(m.id),
            wanted: m.required || (overrides[m.id] ?? m.enabledByDefault ?? true),
        }));
    }

    async setEnabled(id: string, enabled: boolean): Promise<void> {
        const manifest = this.manifests.find(m => m.id === id);
        if (!manifest) throw new HttpError(404, "errors:server.noSuchExtension");
        if (manifest.required && !enabled) throw new HttpError(400, "errors:server.coreExtensionsCannotDisabled");
        await this.db.client.insert(extensionStates)
            .values({ extensionID: id, enabled })
            .onDuplicateKeyUpdate({ set: { enabled } });
        await this.refresh();
    }

    async load(): Promise<Router> {
        const everything = resolveExtensions(this.manifests, Object.fromEntries(this.manifests.map(m => [m.id, true])));
        for (const manifest of everything) {
            const entry = ["index.ts", "index.js"]
                .map(f => path.join(CODE_DIR, manifest.id, "backend", f))
                .find(f => fs.existsSync(f));
            if (!entry) continue;

            try {
                const extension = (await import(entry)) as BackendExtension;
                await extension.activate(this.context(manifest));
            } catch (error) {
                if (manifest.required) throw error;
                this.failed.add(manifest.id);
                this.log.error(error, `Extension ${manifest.id} failed to activate`);
            }
        }
        await this.refresh();
        this.log.info(`Extensions enabled: ${this.enabledIDs().join(", ")}`);
        return this.router;
    }

    private context(manifest: ExtensionManifest): BackendContext {
        const log = this.log.child({ extension: manifest.id });
        return {
            id: manifest.id,
            log,
            stream: (routePath, permission, handler) => {
                this.requireDeclared(routePath, permission);
                this.router.get(`/api/ext/${manifest.id}/${routePath}`,
                    (req, res) => this.handleStream(manifest.id, permission, handler, log, req, res));
            },
            route: (method, routePath, permission, handler) => {
                this.requireDeclared(routePath, permission);
                this.router[method](`/api/ext/${manifest.id}/${routePath}`,
                    (req, res) => this.handle(manifest.id, method, permission, handler, log, req, res));
            },
            provide: (name, service) => {
                if (this.services.has(name)) throw new Error(`Service ${name} already provided`);
                this.services.set(name, service);
            },
            use: <T>(name: string) => {
                if (!this.services.has(name)) throw new Error(`Service ${name} is not available`);
                return this.services.get(name) as T;
            },
        };
    }

    private requireDeclared(routePath: string, permission: string): void {
        if (!this.declaredPermissions.some(p => p.id === permission))
            throw new Error(`Route ${routePath} uses undeclared permission ${permission}`);
    }

    private async authorise(id: string, permission: string, log: Logger, req: Request): Promise<ExtensionRequest> {
        if (!this.enabled.has(id)) throw new HttpError(404, "errors:server.featureNotEnabled");
        const session = await JWTVerify.verify(this.db, req).catch(() => {
            throw new HttpError(401, "errors:server.pleaseLogAgain");
        });
        const permissions = await this.permissions.of(session.user);
        if (!hasPermission(permissions, permission)) throw new HttpError(403, "errors:server.doNotPermissionDo");
        return {
            db: this.db,
            log,
            user: session.user,
            permissions,
            can: p => hasPermission(permissions, p),
            query: req.query as Record<string, string>,
            body: req.body,
            wikiClient: () => APIRouter.wmfOAuth.getAuthedAxios(session.WMFOAuthToken),
        };
    }

    private fail(error: unknown, log: Logger, res: Response): void {
        if (error instanceof HttpError) {
            res.status(error.status).json({ error: error.message, params: error.params });
            return;
        }
        log.error(error as Error);
        res.status(500).json({ error: "errors:server.internal" });
    }

    private async handleStream(
        id: string, permission: string, handler: StreamHandler, log: Logger, req: Request, res: Response,
    ): Promise<void> {
        let left = false;
        let cleanup: (() => void) | undefined;
        req.on("close", () => {
            left = true;
            cleanup?.();
        });
        try {
            const request = await this.authorise(id, permission, log, req);
            let waiting: string[] | null = [];
            const write = (text: string) => { if (!left) waiting ? waiting.push(text) : res.write(text); };
            cleanup = await handler(request, (type, data) => write(`data: ${JSON.stringify({ type, data })}\n\n`));
            if (left) return cleanup();

            res.writeHead(200, {
                "Content-Type": "text/event-stream",
                "Cache-Control": "no-cache, no-transform",
                "X-Accel-Buffering": "no",
            });
            res.write("retry: 3000\n\n");
            waiting.forEach(text => res.write(text));
            waiting = null;

            const heartbeat = setInterval(async () => {
                write(": still here\n\n");
                await this.authorise(id, permission, log, req).catch(() => res.end());
            }, 25000);
            const end = setTimeout(() => res.end(), STREAM_LIFETIME);
            res.on("close", () => {
                clearInterval(heartbeat);
                clearTimeout(end);
            });
        } catch (error) {
            this.fail(error, log, res);
        }
    }

    private async handle(
        id: string, method: RouteMethod, permission: string, handler: RouteHandler,
        log: Logger, req: Request, res: Response,
    ): Promise<void> {
        try {
            if (method !== "get" && !req.is("application/json")) throw new HttpError(415, "errors:server.sendJson");
            const result = await handler(await this.authorise(id, permission, log, req));
            res.status(200).json(result ?? {});
        } catch (error) {
            this.fail(error, log, res);
        }
    }
}
