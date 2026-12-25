import { BackendContext, HttpError, WikiSupport } from "@sage/backend";
import type { WorkspacesService } from "../../workspaces/backend";
import type { WikiSupportInfo } from "../../../common/src/objects/WikiSupportMap";
import { EVERY_WIKI, hasWiki, isEvery } from "../../../common/src/wiki/scope";
import { TOKEN_TYPES, TokenCache } from "./tokens";

interface HasWikis { workspaceConfig: { wikis?: string[] } }

export interface WikisService {
    in(workspace: HasWikis, wikiID: unknown): WikiSupportInfo | null;
    tokens: TokenCache;
}

const isKnown = (id: unknown): id is string => typeof id === "string" && Object.prototype.hasOwnProperty.call(WikiSupport, id);

export function activate(ctx: BackendContext): void {
    const workspaces = ctx.use<WorkspacesService>("workspaces");

    workspaces.registerConfigKey("wikis", value => {
        if (Array.isArray(value) && isEvery(value)) return [EVERY_WIKI];
        if (!Array.isArray(value) || !value.every(isKnown)) throw new HttpError(400, "wiki:errors.unknownWikis");
        return [...new Set(value)];
    });

    const wikis: WikisService = {
        in: (workspace, wikiID) => isKnown(wikiID) && hasWiki(workspace.workspaceConfig.wikis, wikiID) ? WikiSupport[wikiID] : null,
        tokens: new TokenCache(),
    };
    ctx.provide("wikis", wikis);

    ctx.route("get", "rights", "workspaces.use", async r => {
        const wiki = wikis.in(await workspaces.get(r.db, r.query.workspaceID, r.user.userID), r.query.wikiID);
        if (!wiki) throw new HttpError(400, "wiki:errors.wikiNotWorkspace");
        const { data } = await r.wikiClient().get(`${wiki.url}/w/api.php?action=query&meta=userinfo%7Ctokens&type=${TOKEN_TYPES.join("%7C")}&uiprop=rights%7Cblockinfo&format=json&formatversion=2`);
        const user = data.query?.userinfo;
        if (!user || user.anon) throw new HttpError(502, "wiki:errors.rights", { reason: data.error?.info ?? "" });
        for (const type of TOKEN_TYPES) {
            const token = data.query.tokens?.[`${type}token`];
            if (token) wikis.tokens.set(r.user.userID, r.query.wikiID, type, Promise.resolve(token));
        }
        return { rights: user.rights, blocked: user.blockid !== undefined };
    });

    ctx.route("get", "page", "workspaces.use", async r => {
        const wiki = wikis.in(await workspaces.get(r.db, r.query.workspaceID, r.user.userID), r.query.wikiID);
        const revision = Number(r.query.revisionID) || 0;
        const title = String(r.query.pageTitle ?? "").slice(0, 255);
        if (!wiki) throw new HttpError(400, "wiki:errors.wikiNotWorkspace");
        if (!Number.isSafeInteger(revision) || revision < 0 || (!revision && !title)) throw new HttpError(400, "wiki:errors.badPage");

        const client = r.wikiClient();
        const query = async (params: Record<string, string>) => {
            const { data } = await client.get(`${wiki.url}/w/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params })}`);
            if (!data.query) throw new HttpError(502, "wiki:errors.page", { reason: data.error?.info ?? "" });
            return data.query;
        };
        const first = await query({
            prop: "info|revisions", inprop: "protection", intestactions: "edit", rvprop: "ids|user",
            ...(revision ? { revids: String(revision) } : { titles: title }),
        });
        const page = first.pages?.[0];
        if (!page || page.missing) return { exists: false, editable: page?.actions?.edit === true, isProtected: false, isCreation: false, latestUser: null, unpatrolled: false };

        const found = page.revisions?.[0];
        const [latest, unpatrolled] = await Promise.all([
            !revision || page.lastrevid === revision ? found : query({ prop: "revisions", revids: String(page.lastrevid), rvprop: "user" }).then(q => q.pages?.[0]?.revisions?.[0]),

            revision && r.query.patrol === "1" ? query({ list: "recentchanges", rctitle: page.title, rcprop: "ids|patrolled", rctype: "edit|new", rclimit: "100" })
                .then(q => q.recentchanges.some((c: { revid: number, unpatrolled?: boolean }) => c.revid === revision && c.unpatrolled)) : false,
        ]);
        return {
            exists: true,
            editable: page.actions?.edit === true,
            isProtected: (page.protection ?? []).length > 0,
            isCreation: revision > 0 && found?.parentid === 0,
            latestUser: latest?.user ?? null,
            unpatrolled,
        };
    });
}
