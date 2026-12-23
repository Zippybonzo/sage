import { AxiosInstance } from "axios";
import { BackendContext, HttpError } from "@sage/backend";
import type { WikisService } from "../../wiki/backend";
import type { WorkspacesService } from "../../workspaces/backend";
import { ActionID, ACTIONS, targetsUser, WikiActionInfo } from "../shared";
import { OPERATIONS, WikiAPI } from "./operations";

function wikiAPI(client: AxiosInstance, url: string): WikiAPI {
    const request = async (params: Record<string, string>, method: "get" | "post") => {
        const body = new URLSearchParams({ ...params, format: "json", formatversion: "2" }).toString();
        const { data } = method === "get"
            ? await client.get(`${url}/w/api.php?${body}`)
            : await client.post(`${url}/w/api.php`, body, { headers: { "content-type": "application/x-www-form-urlencoded" } }).catch(e => {
                if (e.response) throw e;
                throw new HttpError(504, "actions:errors.mayBeSaved");
            });
        return data;
    };
    const failIfError = (data: any) => {
        if (data.error) throw new HttpError(502, "actions:errors.refused", { reason: data.error.info ?? data.error.code });
        return data;
    };
    return {
        get: async params => {
            const data = await request(params, "get");
            return data.error?.code === "missingtitle" ? data : failIfError(data);
        },
        post: async (params, token = "csrf") => {
            const tokens = failIfError(await request({ action: "query", meta: "tokens", type: token, assert: "user" }, "get"));
            const data = failIfError(await request({ ...params, assert: "user", token: tokens.query.tokens[`${token}token`] }, "post"));
            if (data.edit && data.edit.result !== "Success")
                throw new HttpError(502, "actions:errors.notSaved", { reason: data.edit.info ?? data.edit.code ?? data.edit.result });
            if (data.edit?.nochange !== undefined && data.edit.nochange !== false)
                throw new HttpError(409, "actions:errors.nothingChangedSomeoneMay");
            return data;
        },
    };
}

export function activate(ctx: BackendContext): void {
    const wikis = ctx.use<WikisService>("wikis");
    const workspaces = ctx.use<WorkspacesService>("workspaces");

    ctx.route("put", "run", "actions.use", async r => {
        const { workspaceID, wikiID, options = {} } = r.body;
        const action = r.body.action as ActionID;
        const info: WikiActionInfo = Object.prototype.hasOwnProperty.call(ACTIONS, action) && ACTIONS[action];
        if (!info || typeof options !== "object" || options === null) throw new HttpError(400, "actions:errors.unknownAction");

        const input = {
            wikiID: String(wikiID),
            pageTitle: typeof r.body.pageTitle === "string" && r.body.pageTitle.length <= 255 ? r.body.pageTitle : undefined,
            user: typeof r.body.user === "string" && r.body.user.length <= 85 ? r.body.user : undefined,
            revisionID: Number.isSafeInteger(r.body.revisionID) && r.body.revisionID > 0 ? r.body.revisionID : undefined,
            options,
        };
        const missing = info.needs.find(n => !input[n]);
        if (missing) throw new HttpError(400, `actions:errors.needs.${missing}`);

        const workspace = await workspaces.get(r.db, workspaceID, r.user.userID);
        const wiki = (await wikis.forWorkspace(r.db, workspaceID, r.user.userID))[String(wikiID)];
        if (!wiki) throw new HttpError(400, "actions:errors.wikiNotWorkspace");
        if (info.wikis && !info.wikis.includes(wikiID)) throw new HttpError(400, "actions:errors.actionNotSetWiki");

        let note: string | undefined;
        const simulated = workspace.workspaceConfig.practice === true;
        if (simulated) {
            // Same checks but do not send to external services
            await OPERATIONS[action]({ get: async () => ({}), post: async () => ({}) }, { ...input, practice: true });
            await new Promise(resolve => setTimeout(resolve, 800));
        } else {
            if (!r.can("actions.edit")) throw new HttpError(403, "actions:errors.needFullAccessSage");
            const result = await OPERATIONS[action](wikiAPI(r.wikiClient(), wiki.url), input) as { note?: string } | undefined;
            note = result?.note;
        }

        await workspaces.record(r.db, workspace.sageWorkspaceID, r.user, {
            action, wikiID,
            // Mark the edit as handled for everyone if the action touches a revision
            revisionID: info.needs.includes("revisionID") ? input.revisionID : undefined,
            target: targetsUser(action) || !input.pageTitle ? `User:${input.user ?? ""}` : input.pageTitle,
        }).catch((e: Error) => r.log.error(e));
        return { simulated, note };
    });
}
