import { BackendContext, HttpError } from "@sage/backend";
import type { WikisService } from "../../wiki/backend";
import type { WorkspacesService } from "../../workspaces/backend";
import { ActionID, ACTIONS, targetsUser, WikiActionInfo } from "../shared";
import { Step, wikiAPI } from "./api";
import { OPERATIONS } from "./operations";

const pause = (time: number) => new Promise(resolve => setTimeout(resolve, time));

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
        const wiki = wikis.in(workspace, wikiID);
        if (!wiki) throw new HttpError(400, "actions:errors.wikiNotWorkspace");
        if (info.wikis && !info.wikis.includes(wikiID)) throw new HttpError(400, "actions:errors.actionNotSetWiki");

        const { progressID } = r.body;
        const onStep = (step: Step) => {
            if (typeof progressID === "string" && progressID.length <= 64) workspaces.tell(workspace.sageWorkspaceID, r.user.userID, "progress", { id: progressID, step });
        };

        let note: string | undefined;
        const simulated = workspace.workspaceConfig.practice === true;
        if (simulated) {
            // Same checks but do not send to external services
            await OPERATIONS[action]({ get: async () => ({}), post: async () => ({}) }, { ...input, practice: true });
            onStep("checking");
            await pause(300);
            onStep("saving");
            await pause(500);
        } else {
            if (!r.can("actions.edit")) throw new HttpError(403, "actions:errors.needFullAccessSage");
            const access = wikiAPI({ client: r.wikiClient(), url: wiki.url, userID: r.user.userID, wikiID, tokens: wikis.tokens, onStep });
            access.warm(action === "rollback" || action === "patrol" ? action : "csrf");
            const result = await OPERATIONS[action](access, input) as { note?: string } | undefined;
            note = result?.note;
        }

        workspaces.record(r.db, workspace.sageWorkspaceID, r.user, {
            action, wikiID,
            // Mark the edit as handled for everyone if the action touches a revision
            revisionID: info.needs.includes("revisionID") ? input.revisionID : undefined,
            target: targetsUser(action) || !input.pageTitle ? `User:${input.user ?? ""}` : input.pageTitle,
        }).catch((e: Error) => r.log.error(e));
        return { simulated, note };
    });
}
