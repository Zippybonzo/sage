import { AdminLog, and, asc, BackendContext, contains, count, desc, eq, ExtensionRequest, gt, HttpError, inArray, KernelServices, or, schema, sql } from "@sage/backend";
import type { WorkspacesService } from "../../workspaces/backend";
import { addRequests, settle } from "./requests";

const { users, profiles, userGroups, adminLog, workspaces, workspaceParticipants, workspaceActivity, approvalRequests } = schema;

const PAGE = 25;
const DAY = 24 * 60 * 60 * 1000;

const offsetOf = (value: unknown) => {
    const page = Number(value ?? 0);
    if (!Number.isSafeInteger(page) || page < 0 || page > 100000) throw new HttpError(400, "admin:errors.badPageNumber");
    return page * PAGE;
};
const reasonOf = (value: unknown) => String(value ?? "").trim().slice(0, 300);

const USER_FILTERS: Record<string, () => ReturnType<typeof and>> = {
    all: () => undefined,
    waiting: () => and(eq(users.isApproved, false), eq(users.isAdmin, false), eq(users.isOverlord, false), eq(users.isSuspended, false)),
    staff: () => or(eq(users.isAdmin, true), eq(users.isOverlord, true)),
    suspended: () => eq(users.isSuspended, true),
    locked: () => eq(users.isLocked, true),
};
const WORKSPACE_FILTERS: Record<string, () => ReturnType<typeof and>> = {
    active: () => eq(workspaces.workspaceIsDeleted, false),
    public: () => and(eq(workspaces.workspaceIsDeleted, false), eq(workspaces.workspaceIsPublic, true)),
    locked: () => and(eq(workspaces.workspaceIsDeleted, false), eq(workspaces.workspaceIsLocked, true)),
    deleted: () => eq(workspaces.workspaceIsDeleted, true),
};
function filterOf(filters: typeof USER_FILTERS, name: unknown, fallback: string) {
    const key = String(name ?? fallback);
    if (!Object.prototype.hasOwnProperty.call(filters, key)) throw new HttpError(400, "admin:errors.unknownFilter");
    return filters[key]();
}

export function activate(ctx: BackendContext): void {
    const permissions = ctx.use<KernelServices["permissions"]>("permissions");
    const extensions = ctx.use<KernelServices["extensions"]>("extensions");

    const record = (r: ExtensionRequest, action: string, target: string, details: string) =>
        AdminLog.createLogEvent(r.db, r.user, { username: target } as schema.UserEntry, false, "admin", action, details);

    addRequests(ctx, record);

    ctx.route("get", "overview", "admin.access", async r => {
        const { client } = r.db;
        const total = async (query: PromiseLike<{ total: number }[]>) => (await query)[0].total;
        const countUsers = (where: ReturnType<typeof and>) => total(client.select({ total: count() }).from(users).where(where));
        const countWorkspaces = (where: ReturnType<typeof and>) => total(client.select({ total: count() }).from(workspaces).where(where));
        const week = new Date(Date.now() - 7 * DAY);
        const day = sql<string>`date_format(${workspaceActivity.date}, '%Y-%m-%d')`;
        const installed = await extensions.list();
        const [everyone, online, waiting, suspended, open, active, daily, actions] = await Promise.all([
            countUsers(undefined),
            countUsers(gt(users.lastOnline, new Date(Date.now() - DAY))),
            total(client.select({ total: count() }).from(approvalRequests).innerJoin(users, eq(users.userID, approvalRequests.userID))
                .where(and(eq(approvalRequests.status, "pending"), eq(users.isApproved, false)))),
            countUsers(USER_FILTERS.suspended()),
            countWorkspaces(WORKSPACE_FILTERS.active()),
            countWorkspaces(and(WORKSPACE_FILTERS.active(), gt(workspaces.workspaceLastActive, week))),
            client.select({ day, total: count() }).from(workspaceActivity).where(gt(workspaceActivity.date, week)).groupBy(day),
            client.select({ action: workspaceActivity.action, total: count() }).from(workspaceActivity)
                .where(gt(workspaceActivity.date, week)).groupBy(workspaceActivity.action),
        ]);
        return {
            users: { total: everyone, online, waiting, suspended },
            workspaces: { total: open, active },
            extensions: { total: installed.length, enabled: installed.filter(e => e.enabled).length },
            daily, actions, uptime: Math.round(process.uptime()),
        };
    });

    ctx.route("get", "users", "users.view", async r => {
        const search = r.query.search ? contains(users.username, r.query.search) : undefined;
        const where = and(search, filterOf(USER_FILTERS, r.query.filter, "all"));
        const [rows, [{ total }]] = await Promise.all([
            r.db.client.select().from(users).where(where).orderBy(asc(users.username)).limit(PAGE).offset(offsetOf(r.query.page)),
            r.db.client.select({ total: count() }).from(users).where(where),
        ]);
        return { rows, total, pageSize: PAGE };
    });

    ctx.route("get", "user", "users.view", async r => {
        const userID = String(r.query.userID);
        const [user] = await r.db.client.select().from(users).where(eq(users.userID, userID)).limit(1);
        if (!user) throw new HttpError(404, "admin:errors.userNotFound");
        const [memberships, [profile], joined, log, activity] = await Promise.all([
            r.db.client.select().from(userGroups).where(eq(userGroups.userID, userID)),
            r.db.client.select().from(profiles).where(eq(profiles.userID, userID)).limit(1),
            r.can("workspaces.manage") ? r.db.client.select({ id: workspaces.sageWorkspaceID, name: workspaces.workspaceName, config: workspaces.workspaceConfig, owner: workspaces.workspaceOwner })
                .from(workspaceParticipants).innerJoin(workspaces, eq(workspaces.sageWorkspaceID, workspaceParticipants.sageWorkspaceID))
                .where(and(eq(workspaceParticipants.userID, userID), eq(workspaces.workspaceIsDeleted, false))) : null,
            r.can("log.view") ? r.db.client.select().from(adminLog)
                .where(or(eq(adminLog.actionTarget, userID), eq(adminLog.actionTarget, user.username), eq(adminLog.userID, userID)))
                .orderBy(desc(adminLog.actionDate)).limit(20) : null,
            r.db.client.select({ action: workspaceActivity.action, total: count() }).from(workspaceActivity)
                .where(and(eq(workspaceActivity.userID, userID), gt(workspaceActivity.date, new Date(Date.now() - 30 * DAY)))).groupBy(workspaceActivity.action),
        ]);
        return {
            user, profile: profile?.profile ?? {}, groups: memberships.map(m => m.groupID), activity,
            workspaces: joined?.map(({ owner, config, ...w }) => ({ ...w, icon: config.icon, isOwner: owner === userID })) ?? null,
            log: log && await withNames(r, log),
            editable: r.can("users.manage") && (await permissions.manageable(r.user, [user])).has(userID),
        };
    });

    ctx.route("put", "user", "users.manage", async r => {
        const { userID, flags = {}, groups } = r.body;
        if (typeof userID !== "string" || typeof flags !== "object" || flags === null || (groups !== undefined && !Array.isArray(groups)))
            throw new HttpError(400, "admin:errors.badRequest");
        if (userID === r.user.userID && (flags.isSuspended || flags.isLocked)) throw new HttpError(400, "admin:errors.cannotSuspendLockYourself");
        const reason = reasonOf(r.body.reason);
        if ((flags.isSuspended || flags.isLocked) && !reason) throw new HttpError(400, "admin:errors.giveReason");
        await permissions.setUser(r.user, userID, flags, groups);
        if (flags.isApproved === true) await settle(r, userID);
        await record(r, "ModifyUser", userID, JSON.stringify({ flags, groups, reason: reason || undefined }));
    });

    ctx.route("delete", "profile", "users.manage", async r => {
        const userID = String(r.body.userID);
        const [user] = await r.db.client.select().from(users).where(eq(users.userID, userID)).limit(1);
        if (!user) throw new HttpError(404, "admin:errors.userNotFound");
        if (!(await permissions.manageable(r.user, [user])).has(userID)) throw new HttpError(403, "admin:errors.cannotChangeUser");
        await r.db.client.update(profiles).set({ profile: { nickname: "", bio: "", profilePicture: "" } }).where(eq(profiles.userID, userID));
        await record(r, "ClearProfile", userID, "");
    });

    ctx.route("get", "workspaces", "workspaces.manage", async r => {
        const search = r.query.search ? or(contains(workspaces.workspaceName, r.query.search), contains(users.username, r.query.search)) : undefined;
        const where = and(search, filterOf(WORKSPACE_FILTERS, r.query.filter, "active"));
        const [rows, [{ total }]] = await Promise.all([
            r.db.client.select({
                id: workspaces.sageWorkspaceID, name: workspaces.workspaceName, config: workspaces.workspaceConfig, owner: users.username, ownerID: users.userID,
                lastActive: workspaces.workspaceLastActive, isLocked: workspaces.workspaceIsLocked, isPublic: workspaces.workspaceIsPublic, isDeleted: workspaces.workspaceIsDeleted,
            }).from(workspaces).innerJoin(users, eq(users.userID, workspaces.workspaceOwner)).where(where)
                .orderBy(desc(workspaces.workspaceLastActive)).limit(PAGE).offset(offsetOf(r.query.page)),
            r.db.client.select({ total: count() }).from(workspaces).innerJoin(users, eq(users.userID, workspaces.workspaceOwner)).where(where),
        ]);
        const members = rows.length === 0 ? [] : await r.db.client.select({ id: workspaceParticipants.sageWorkspaceID, total: count() }).from(workspaceParticipants)
            .where(inArray(workspaceParticipants.sageWorkspaceID, rows.map(w => w.id))).groupBy(workspaceParticipants.sageWorkspaceID);
        return {
            rows: rows.map(({ config, ...w }) => ({ ...w, icon: config.icon, wikis: config.wikis ?? [], members: members.find(m => m.id === w.id)?.total ?? 0 })),
            total, pageSize: PAGE,
        };
    });

    ctx.route("put", "workspace", "workspaces.manage", async r => {
        const { workspaceID, changes } = r.body;
        const columns = { isLocked: "workspaceIsLocked", isDeleted: "workspaceIsDeleted", isPublic: "workspaceIsPublic" } as const;
        const wanted = Object.entries(columns).filter(([key]) => typeof changes?.[key] === "boolean");
        if (typeof workspaceID !== "string" || wanted.length === 0) throw new HttpError(400, "admin:errors.badRequest");
        if (changes.isPublic) throw new HttpError(400, "admin:errors.onlyWorkspacesOwnManagers");
        const reason = reasonOf(r.body.reason);
        if ((changes.isLocked || changes.isDeleted) && !reason) throw new HttpError(400, "admin:errors.giveReason");

        const [workspace] = await r.db.client.select().from(workspaces).where(eq(workspaces.sageWorkspaceID, workspaceID)).limit(1);
        if (!workspace) throw new HttpError(404, "admin:errors.workspaceNotFound");
        await r.db.client.update(workspaces).set({
            ...Object.fromEntries(wanted.map(([key, column]) => [column, changes[key]])),
            ...(changes.isPublic === false && { workspaceIsJoinable: false }),
        }).where(eq(workspaces.sageWorkspaceID, workspaceID));
        if (changes.isLocked || changes.isDeleted) ctx.use<WorkspacesService>("workspaces").close(workspaceID);
        await record(r, "ModifyWorkspace", workspace.workspaceName,
            JSON.stringify({ workspaceID, flags: Object.fromEntries(wanted.map(([key]) => [key, changes[key]])), reason: reason || undefined }));
    });

    ctx.route("get", "groups", "admin.access", async () => ({
        groups: await permissions.listGroups(),
        permissions: extensions.declaredPermissions,
    }));

    ctx.route("put", "group", "groups.manage", async r => {
        const id = await permissions.createGroup(String(r.body.name ?? "").trim(), String(r.body.description ?? "").trim());
        await record(r, "CreateGroup", id, "");
        return { id };
    });

    ctx.route("delete", "group", "groups.manage", async r => {
        await permissions.deleteGroup(r.user, String(r.body.groupID));
        await record(r, "DeleteGroup", String(r.body.groupID), "");
    });

    ctx.route("put", "permission", "groups.manage", async r => {
        const { groupID, permission, granted } = r.body;
        if (typeof granted !== "boolean") throw new HttpError(400, "admin:errors.badRequest");
        await permissions.setGroupPermission(r.user, String(groupID), String(permission), granted);
        await record(r, granted ? "GrantPermission" : "RevokePermission", String(groupID), String(permission));
    });

    ctx.route("get", "extensions", "admin.access", () => extensions.list());

    ctx.route("put", "extension", "extensions.manage", async r => {
        const { id, enabled } = r.body;
        if (typeof enabled !== "boolean") throw new HttpError(400, "admin:errors.badRequest");
        await extensions.setEnabled(String(id), enabled);
        await record(r, enabled ? "EnableExtension" : "DisableExtension", String(id), "");
    });

    ctx.route("get", "log", "log.view", async r => {
        const text = r.query.search;
        const matching = text ? await r.db.client.select({ userID: users.userID }).from(users).where(contains(users.username, text)).limit(50) : [];
        const where = and(
            text ? or(contains(adminLog.username, text), contains(adminLog.actionTarget, text),
                matching.length > 0 ? inArray(adminLog.actionTarget, matching.map(m => m.userID)) : undefined) : undefined,
            r.query.action ? eq(adminLog.action, String(r.query.action)) : undefined,
        );
        const [rows, [{ total }], actions] = await Promise.all([
            r.db.client.select().from(adminLog).where(where).orderBy(desc(adminLog.actionDate)).limit(PAGE).offset(offsetOf(r.query.page)),
            r.db.client.select({ total: count() }).from(adminLog).where(where),
            r.db.client.selectDistinct({ action: adminLog.action }).from(adminLog),
        ]);
        return { rows: await withNames(r, rows), total, pageSize: PAGE, actions: actions.map(a => a.action) };
    });
}

async function withNames(r: ExtensionRequest, entries: (typeof adminLog.$inferSelect)[]) {
    const ids = [...new Set(entries.map(e => e.actionTarget))];
    const named = ids.length === 0 ? [] : await r.db.client.select({ userID: users.userID, username: users.username }).from(users).where(inArray(users.userID, ids));
    return entries.map(e => {
        let details: unknown = e.actionDetails;
        try {
            details = JSON.parse(String(e.actionDetails));
        } catch { /* Plain text */ }
        return {
            id: e.sageActionID, by: e.username, byID: e.userID, action: e.action, date: e.actionDate,
            target: named.find(n => n.userID === e.actionTarget)?.username ?? e.actionTarget,
            details: details && typeof details === "object" ? details : null,
            permission: e.action.endsWith("Permission") ? e.actionDetails : undefined,
        };
    });
}
