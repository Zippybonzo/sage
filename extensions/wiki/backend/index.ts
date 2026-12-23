import { axios, BackendContext, HttpError, SageDB, WikiSupport } from "@sage/backend";
import type { WorkspacesService } from "../../workspaces/backend";
import type { WikiSupportInfo } from "../../../common/src/objects/WikiSupportMap";

export interface WikisService {
    forWorkspace(db: SageDB, workspaceID: unknown, userID: string): Promise<Record<string, WikiSupportInfo>>;
}

const MAX_WIKIS = 15;

export function activate(ctx: BackendContext): void {
    const workspaces = ctx.use<WorkspacesService>("workspaces");

    workspaces.registerConfigKey("wikis", value => {
        if (!Array.isArray(value) || value.length > MAX_WIKIS || !value.every(w => typeof w === "string" && Object.prototype.hasOwnProperty.call(WikiSupport, w)))
            throw new HttpError(400, "wiki:errors.tooManyWikis", { count: MAX_WIKIS });
        return [...new Set(value)];
    });

    const wikis: WikisService = {
        async forWorkspace(db, workspaceID, userID) {
            const workspace = await workspaces.get(db, workspaceID, userID);
            const ids: string[] = workspace.workspaceConfig.wikis ?? [];
            return Object.assign(Object.create(null), Object.fromEntries(ids.filter(id => Object.prototype.hasOwnProperty.call(WikiSupport, id)).slice(0, MAX_WIKIS).map(id => [id, WikiSupport[id]])));
        },
    };
    ctx.provide("wikis", wikis);

    ctx.route("get", "rights", "workspaces.use", async r => {
        const wiki = (await wikis.forWorkspace(r.db, r.query.workspaceID, r.user.userID))[String(r.query.wikiID)];
        if (!wiki) throw new HttpError(400, "wiki:errors.wikiNotWorkspace");
        const { data } = await r.wikiClient().get(`${wiki.url}/w/api.php?action=query&meta=userinfo&uiprop=rights%7Cblockinfo&format=json&formatversion=2`);
        const user = data.query?.userinfo;
        if (!user || user.anon) throw new HttpError(502, "wiki:errors.rights", { reason: data.error?.info ?? "" });
        return { rights: user.rights, blocked: user.blockid !== undefined };
    });

    ctx.route("get", "page", "workspaces.use", async r => {
        const wiki = (await wikis.forWorkspace(r.db, r.query.workspaceID, r.user.userID))[String(r.query.wikiID)];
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

    ctx.route("get", "namespaces", "workspaces.use", async r => {
        const found = await wikis.forWorkspace(r.db, r.query.workspaceID, r.user.userID);
        const results = await Promise.all(Object.entries(found).map(async ([id, wiki]) => {
            const data = await axios.get(`${wiki.url}/w/api.php?action=query&meta=siteinfo&siprop=namespaces&format=json&formatversion=2`)
                .then(answer => answer.data, (e: Error): null => { r.log.warn(`No namespaces from ${id}: ${e.message}`); return null; });
            const namespaces = Object.values<{ id: number, name: string, canonical?: string }>(data?.query?.namespaces ?? {})
                .map(ns => [ns.id, { title: ns.name, prefix: ns.canonical ?? "" }]);
            return [id, Object.fromEntries(namespaces)];
        }));
        return Object.fromEntries(results);
    });
}
