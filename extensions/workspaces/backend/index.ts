import { BackendContext, HttpError, KernelServices, SageDB, schema } from "@sage/backend";
import { DISABLED_EXTENSIONS, switchableExtensions, workspaceExtensions } from "../../../common/src/extensions/manifest";
import * as live from "./live";
import * as store from "./store";

export type ConfigValidator = (value: unknown) => unknown;

export interface WorkspacesService {
    get(db: SageDB, id: unknown, userID: string, extension?: string): Promise<store.Workspace>;
    registerConfigKey(key: string, validator: ConfigValidator): void;
    publish(workspaceID: string | null, type: string, data: unknown): void;
    tell(workspaceID: string, userID: string, type: string, data: unknown): void;
    close(workspaceID: string): void;
    record(db: SageDB, workspaceID: string, user: schema.UserEntry, activity: store.Activity): Promise<void>;
}

export function activate(ctx: BackendContext): void {
    const configKeys = new Map<string, ConfigValidator>();
    const extensions = ctx.use<KernelServices["extensions"]>("extensions");

    const service: WorkspacesService = {
        async get(db, id, userID, extension) {
            const workspace = await store.get(db, id, userID);
            if (extension && !workspaceExtensions(extensions.enabledManifests(), workspace.workspaceConfig).has(extension))
                throw new HttpError(404, "workspaces:errors.extensionOff");
            return workspace;
        },
        registerConfigKey: (key, validator) => { configKeys.set(key, validator); },
        publish: live.publish,
        tell: live.tell,
        close: id => live.disconnect(id),
        async record(db, workspaceID, user, activity) {
            await store.recordActivity(db, workspaceID, user.userID, activity);
            live.publish(workspaceID, "activity", { ...activity, userID: user.userID, username: user.username, date: new Date() });
        },
    };
    ctx.provide("workspaces", service);

    service.registerConfigKey("blurb", value => {
        if (typeof value !== "string" || value.length > 160) throw new HttpError(400, "workspaces:errors.blurbs160Characters");
        return value.trim();
    });
    service.registerConfigKey("icon", (value: any) => {
        const valid = ["project", "symbol"].includes(value?.type) && /^[A-Za-z0-9-]{1,32}$/.test(value.name)
            && (value.colour === undefined || /^#[0-9a-f]{6}$/i.test(value.colour));
        if (!valid) throw new HttpError(400, "workspaces:errors.unknownIcon");
        return { type: value.type, name: value.name, colour: value.colour };
    });

    ctx.route("get", "joined", "workspaces.use", r => store.list(r.db, r.user.userID));

    ctx.route("get", "get", "workspaces.use", async r => {
        const workspace = await store.get(r.db, r.query.workspaceID, r.user.userID);
        await store.touch(r.db, workspace.sageWorkspaceID);
        return { workspace: { ...workspace, userSettings: await store.userSettings(r.db, workspace.sageWorkspaceID, r.user.userID) } };
    });

    ctx.route("put", "create", "workspaces.create", async r => ({
        id: await store.create(r.db, String(r.body.title ?? "").trim(), String(r.body.description ?? "").trim(), r.user.userID),
    }));

    ctx.route("put", "practice", "workspaces.use", async r => {
        const existing = (await store.list(r.db, r.user.userID)).find(w => w.role === "owner" && w.workspaceConfig.practice);
        if (existing) return { id: existing.sageWorkspaceID, created: false };
        const id = await store.create(r.db, "Practice", "Try everything here. Nothing you do is saved to a wiki.", r.user.userID, {
            practice: true,
            wikis: ["enwiki"],
            feeds: [{ id: "practice", title: "Recent changes", source: "recentchanges", wikis: ["enwiki"] }],
            icon: { type: "symbol", name: "School", colour: "#5c6bc0" },
        });
        return { id, created: true };
    });

    ctx.route("delete", "delete", "workspaces.use", async r => {
        const workspace = await store.get(r.db, r.body.workspaceID, r.user.userID);
        await store.remove(r.db, workspace);
        live.disconnect(workspace.sageWorkspaceID);
    });

    ctx.route("put", "details", "workspaces.use", async r => {
        const workspace = await store.getManaged(r.db, r.body.workspaceID, r.user.userID);
        if (workspace.workspaceConfig.practice && r.body.isPublic) throw new HttpError(400, "workspaces:errors.practiceWorkspaceCannotPublic");
        await store.setDetails(r.db, workspace.sageWorkspaceID, {
            name: String(r.body.name ?? "").trim(),
            description: String(r.body.description ?? "").trim(),
            isPublic: r.body.isPublic === true,
            isJoinable: r.body.isJoinable === true,
        });
        live.publish(workspace.sageWorkspaceID, "changed", { by: r.user.userID });
    });

    ctx.route("put", "config", "workspaces.use", async r => {
        const validator = configKeys.get(r.body.key);
        if (!validator) throw new HttpError(400, "workspaces:errors.unknownSetting");
        const workspace = await store.getManaged(r.db, r.body.workspaceID, r.user.userID);
        const config = await store.setConfigKey(r.db, workspace.sageWorkspaceID, r.body.key, validator(r.body.value));
        live.publish(workspace.sageWorkspaceID, "changed", { by: r.user.userID });
        return { workspaceConfig: config };
    });

    ctx.route("put", "extension", "workspaces.use", async r => {
        const workspace = await store.getManaged(r.db, r.body.workspaceID, r.user.userID);
        const id = String(r.body.id);
        if (!switchableExtensions(extensions.enabledManifests()).has(id)) throw new HttpError(400, "workspaces:errors.extensionFixed");
        const config = await store.setConfigKey(r.db, workspace.sageWorkspaceID, DISABLED_EXTENSIONS, (saved: unknown) => {
            const others = (Array.isArray(saved) ? saved : []).filter(other => other !== id);
            return r.body.enabled === true ? others : [...others, id];
        });
        live.publish(workspace.sageWorkspaceID, "changed", { by: r.user.userID });
        return { workspaceConfig: config };
    });

    ctx.route("put", "usersetting", "workspaces.use", async r => {
        const workspace = await store.get(r.db, r.body.workspaceID, r.user.userID);
        return { userSettings: await store.setUserSetting(r.db, workspace.sageWorkspaceID, r.user.userID, r.body.key, r.body.value) };
    });

    ctx.route("get", "discover", "workspaces.use", r => store.discover(r.db, r.user.userID, String(r.query.search ?? "")));

    ctx.route("put", "join", "workspaces.use", r => store.join(r.db, String(r.body.workspaceID), r.user.userID));

    ctx.route("get", "members", "workspaces.use", async r =>
        store.members(r.db, await store.get(r.db, r.query.workspaceID, r.user.userID)));

    ctx.route("put", "member", "workspaces.use", async r => {
        const workspace = await store.get(r.db, r.body.workspaceID, r.user.userID);
        await store.setRole(r.db, workspace, String(r.body.userID), String(r.body.role));
        live.publish(workspace.sageWorkspaceID, "changed", { by: r.user.userID });
    });

    ctx.route("delete", "member", "workspaces.use", async r => {
        const workspace = await store.get(r.db, r.body.workspaceID, r.user.userID);
        await store.removeMember(r.db, workspace, r.user.userID, String(r.body.userID));
        live.disconnect(workspace.sageWorkspaceID, String(r.body.userID));
    });

    ctx.route("get", "invites", "workspaces.use", r => store.invitesFor(r.db, r.user.username));

    ctx.route("get", "openinvites", "workspaces.use", async r => {
        const workspace = await store.getManaged(r.db, r.query.workspaceID, r.user.userID);
        return store.invitesTo(r.db, workspace.sageWorkspaceID);
    });

    ctx.route("put", "invite", "workspaces.use", async r => {
        const workspace = await store.getManaged(r.db, r.body.workspaceID, r.user.userID);
        if (workspace.workspaceConfig.practice) throw new HttpError(400, "workspaces:errors.practiceWorkspaceJust");
        return { inviteID: await store.invite(r.db, workspace, r.user.userID, r.body.username == null ? null : String(r.body.username)) };
    });

    ctx.route("delete", "invite", "workspaces.use", r => store.deleteInvite(r.db, r.body.inviteID, r.user));

    ctx.route("put", "accept", "workspaces.use", async r => ({ id: await store.acceptInvite(r.db, r.body.inviteID, r.user) }));

    ctx.route("get", "profile", "workspaces.use", r => store.profile(r.db, String(r.query.userID), r.user.userID));

    ctx.route("get", "activity", "workspaces.use", async r =>
        store.activity(r.db, (await store.get(r.db, r.query.workspaceID, r.user.userID)).sageWorkspaceID));

    ctx.stream("events", "workspaces.use", async (r, send) => {
        const workspace = await store.get(r.db, r.query.workspaceID, r.user.userID);
        return live.connect({ workspaceID: workspace.sageWorkspaceID, userID: r.user.userID, send });
    });
}
