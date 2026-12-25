import { randomBytes } from "crypto";
import { and, contains, count, desc, eq, getTableColumns, gt, HttpError, inArray, isNull, or, SageDB, schema } from "@sage/backend";

const {
    workspaces, workspaceParticipants, workspaceInvites, workspaceUserSettings, workspaceActivity, users, profiles,
} = schema;

export type Role = "owner" | "manager" | "member";
export type Workspace = schema.WorkspaceEntry & { role: Role };

export const MAX_WORKSPACES = 100;
const MAX_MEMBERS = 200;
const INVITE_LIFETIME = 7 * 24 * 60 * 60 * 1000;

async function find(db: SageDB, userID: string, id?: string): Promise<Workspace[]> {
    const entries = await db.client.select({ ...getTableColumns(workspaces), memberRole: workspaceParticipants.role })
        .from(workspaces)
        .innerJoin(workspaceParticipants, eq(workspaceParticipants.sageWorkspaceID, workspaces.sageWorkspaceID))
        .where(and(eq(workspaceParticipants.userID, userID), eq(workspaces.workspaceIsDeleted, false), id === undefined ? undefined : eq(workspaces.sageWorkspaceID, id)));
    const participants = await participantsOf(db, entries.map(e => e.sageWorkspaceID));
    return entries.map(({ memberRole, ...e }) => ({
        ...e,
        role: e.workspaceOwner === userID ? "owner" : memberRole === "manager" ? "manager" : "member",
        workspaceParticipants: participants[e.sageWorkspaceID] ?? [],
    }));
}

export const list = (db: SageDB, userID: string): Promise<Workspace[]> => find(db, userID);

export async function get(db: SageDB, id: unknown, userID: string): Promise<Workspace> {
    if (typeof id !== "string" || !id || id.length > 24) throw new HttpError(400, "workspaces:errors.noWorkspaceIdProvided");
    const [entry] = await find(db, userID, id);
    if (!entry) throw new HttpError(404, "workspaces:errors.workspaceNotFound");
    if (entry.workspaceIsLocked) throw new HttpError(403, "workspaces:errors.workspaceLocked");
    return entry;
}

export async function getManaged(db: SageDB, id: unknown, userID: string): Promise<Workspace> {
    const workspace = await get(db, id, userID);
    if (workspace.role === "member") throw new HttpError(403, "workspaces:errors.onlyWorkspacesOwnerAnd");
    return workspace;
}

function checkDetails(name: string, description: string): void {
    if (name.length > 50 || name.length < 3)
        throw new HttpError(400, "workspaces:errors.workspaceNamesMust3");
    if (description.length > 1500) throw new HttpError(400, "workspaces:errors.descriptions1500CharactersLong");
}

export async function create(
    db: SageDB, name: string, description: string, owner: string, config: Record<string, unknown> = {},
): Promise<string> {
    checkDetails(name, description);
    await requireRoom(db, owner);

    const id = Math.random().toString(36).substring(2, 15);
    const now = new Date();
    await db.client.transaction(async (tx) => {
        await tx.insert(workspaces).values({
            sageWorkspaceID: id,
            workspaceOwner: owner,
            workspaceName: name,
            workspaceDescription: description,
            workspaceConfig: config,
            workspaceCreationDate: now,
            workspaceLastModified: now,
            workspaceLastActive: now,
        });
        await tx.insert(workspaceParticipants).values({ sageWorkspaceID: id, userID: owner });
    });
    return id;
}

export async function setDetails(
    db: SageDB, id: string, details: { name: string, description: string, isPublic: boolean, isJoinable: boolean },
): Promise<void> {
    checkDetails(details.name, details.description);
    await db.client.update(workspaces).set({
        workspaceName: details.name,
        workspaceDescription: details.description,
        workspaceIsPublic: details.isPublic,
        workspaceIsJoinable: details.isPublic && details.isJoinable,
        workspaceLastModified: new Date(),
    }).where(eq(workspaces.sageWorkspaceID, id));
}

export function setConfigKey(
    db: SageDB, id: string, key: string, value: unknown | ((saved: unknown) => unknown),
): Promise<Record<string, unknown>> {
    return db.client.transaction(async tx => {
        const [now] = await tx.select({ config: workspaces.workspaceConfig }).from(workspaces).where(eq(workspaces.sageWorkspaceID, id)).for("update");
        const config = { ...now.config, [key]: typeof value === "function" ? value(now.config[key]) : value };
        await tx.update(workspaces).set({ workspaceConfig: config, workspaceLastModified: new Date() }).where(eq(workspaces.sageWorkspaceID, id));
        return config;
    });
}

export async function touch(db: SageDB, id: string): Promise<void> {
    await db.client.update(workspaces).set({ workspaceLastActive: new Date() }).where(eq(workspaces.sageWorkspaceID, id));
}

export async function remove(db: SageDB, workspace: Workspace): Promise<void> {
    if (workspace.role !== "owner") throw new HttpError(403, "workspaces:errors.onlyOwnerDeleteWorkspace");
    await db.client.update(workspaces)
        .set({ workspaceIsDeleted: true, workspaceLastModified: new Date() })
        .where(eq(workspaces.sageWorkspaceID, workspace.sageWorkspaceID));
}

export async function discover(db: SageDB, userID: string, search: string) {
    const found = await db.client.select().from(workspaces).where(and(
        eq(workspaces.workspaceIsPublic, true),
        eq(workspaces.workspaceIsDeleted, false),
        eq(workspaces.workspaceIsLocked, false),
        search ? or(contains(workspaces.workspaceName, search), contains(workspaces.workspaceDescription, search)) : undefined,
    )).orderBy(desc(workspaces.workspaceLastActive)).limit(50);
    const participants = await participantsOf(db, found.map(w => w.sageWorkspaceID));
    return found.map(w => ({
        id: w.sageWorkspaceID,
        name: w.workspaceName,
        description: w.workspaceDescription,
        blurb: w.workspaceConfig.blurb ?? "",
        icon: w.workspaceConfig.icon,
        wikis: w.workspaceConfig.wikis ?? [],
        members: participants[w.sageWorkspaceID]?.length ?? 0,
        joinable: w.workspaceIsJoinable,
        joined: participants[w.sageWorkspaceID]?.includes(userID) ?? false,
    }));
}

async function requireRoom(db: SageDB, userID: string): Promise<void> {
    if ((await list(db, userID)).length >= MAX_WORKSPACES)
        throw new HttpError(400, "workspaces:errors.reachedMaximumNumberWorkspaces");
}

async function addMember(db: SageDB, id: string, userID: string): Promise<void> {
    const [workspace] = await db.client.select().from(workspaces)
        .where(and(eq(workspaces.sageWorkspaceID, id), eq(workspaces.workspaceIsDeleted, false), eq(workspaces.workspaceIsLocked, false)));
    if (!workspace) throw new HttpError(404, "workspaces:errors.workspaceNotFound");
    const members = (await participantsOf(db, [id]))[id] ?? [];
    if (members.includes(userID)) return;
    if (members.length >= MAX_MEMBERS) throw new HttpError(400, "workspaces:errors.workspaceFull");
    await requireRoom(db, userID);
    await db.client.insert(workspaceParticipants).values({ sageWorkspaceID: id, userID });
}

export async function join(db: SageDB, id: string, userID: string): Promise<void> {
    const [workspace] = await db.client.select().from(workspaces).where(eq(workspaces.sageWorkspaceID, id));
    if (!workspace?.workspaceIsPublic || !workspace.workspaceIsJoinable)
        throw new HttpError(403, "workspaces:errors.needInviteJoinWorkspace");
    await addMember(db, id, userID);
}

export async function members(db: SageDB, workspace: Workspace) {
    const rows = await db.client.select({
        userID: users.userID, username: users.username, role: workspaceParticipants.role, profile: profiles.profile,
    }).from(workspaceParticipants)
        .innerJoin(users, eq(users.userID, workspaceParticipants.userID))
        .leftJoin(profiles, eq(profiles.userID, users.userID))
        .where(eq(workspaceParticipants.sageWorkspaceID, workspace.sageWorkspaceID));
    return rows.map(r => ({
        ...r,
        profile: r.profile ?? {},
        role: (r.userID === workspace.workspaceOwner ? "owner" : r.role) as Role,
    }));
}

export async function setRole(db: SageDB, workspace: Workspace, userID: string, role: string): Promise<void> {
    if (workspace.role !== "owner") throw new HttpError(403, "workspaces:errors.onlyOwnerChangeRoles");
    if (role !== "member" && role !== "manager") throw new HttpError(400, "workspaces:errors.unknownRole");
    if (userID === workspace.workspaceOwner) throw new HttpError(400, "workspaces:errors.ownersRoleCannotChanged");
    await db.client.update(workspaceParticipants).set({ role })
        .where(and(eq(workspaceParticipants.sageWorkspaceID, workspace.sageWorkspaceID), eq(workspaceParticipants.userID, userID)));
}

export async function removeMember(db: SageDB, workspace: Workspace, actor: string, userID: string): Promise<void> {
    const target = (await members(db, workspace)).find(m => m.userID === userID);
    if (!target) throw new HttpError(404, "workspaces:errors.notWorkspace");
    if (target.role === "owner") throw new HttpError(400, "workspaces:errors.ownerCannotLeaveDelete");
    const outranks = workspace.role === "owner" || (workspace.role === "manager" && target.role === "member");
    if (actor !== userID && !outranks) throw new HttpError(403, "workspaces:errors.cannotRemove");
    await db.client.delete(workspaceParticipants)
        .where(and(eq(workspaceParticipants.sageWorkspaceID, workspace.sageWorkspaceID), eq(workspaceParticipants.userID, userID)));
    // Someone removed must not come back through a link they know or an invite they sent
    if (actor !== userID) await db.client.delete(workspaceInvites).where(and(
        eq(workspaceInvites.sageWorkspaceID, workspace.sageWorkspaceID),
        or(isNull(workspaceInvites.username), eq(workspaceInvites.invitedBy, userID)),
    ));
}

export function normaliseUsername(name: string): string {
    const clean = name.replace(/[_\s]+/g, " ").trim().replace(/^User:/i, "").trim();
    return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export async function invite(db: SageDB, workspace: Workspace, invitedBy: string, name: string | null): Promise<string> {
    const pending = await invitesTo(db, workspace.sageWorkspaceID);
    if (pending.length >= 50) throw new HttpError(400, "workspaces:errors.workspaceTooManyOpen");
    let username: string | null = null;
    if (name !== null) {
        const normalised = normaliseUsername(name);
        if (!normalised || normalised.length > 85) throw new HttpError(400, "workspaces:errors.enterWikimediaUsername");
        username = `WMF:${normalised}`;
        if ((await members(db, workspace)).some(m => m.username === username)) throw new HttpError(400, "workspaces:errors.alreadyMember");
        if (pending.some(i => i.username === username)) throw new HttpError(400, "workspaces:errors.alreadyBeenInvited");
    }
    const inviteID = randomBytes(16).toString("hex");
    await db.client.insert(workspaceInvites).values({
        inviteID, sageWorkspaceID: workspace.sageWorkspaceID, username, invitedBy,
        expiryDate: new Date(Date.now() + INVITE_LIFETIME),
    });
    return inviteID;
}

export function invitesTo(db: SageDB, workspaceID: string) {
    return db.client.select().from(workspaceInvites)
        .where(and(eq(workspaceInvites.sageWorkspaceID, workspaceID), gt(workspaceInvites.expiryDate, new Date())));
}

export async function invitesFor(db: SageDB, username: string) {
    const rows = await db.client.select({
        inviteID: workspaceInvites.inviteID, invitedBy: users.username,
        name: workspaces.workspaceName, config: workspaces.workspaceConfig,
    }).from(workspaceInvites)
        .innerJoin(workspaces, eq(workspaces.sageWorkspaceID, workspaceInvites.sageWorkspaceID))
        .innerJoin(users, eq(users.userID, workspaceInvites.invitedBy))
        .where(and(eq(workspaceInvites.username, username), gt(workspaceInvites.expiryDate, new Date()), eq(workspaces.workspaceIsDeleted, false)));
    return rows.map(({ config, ...r }) => ({ ...r, icon: config.icon, blurb: config.blurb ?? "" }));
}

async function findInvite(db: SageDB, inviteID: unknown) {
    const [found] = typeof inviteID === "string" && inviteID.length === 32
        ? await db.client.select().from(workspaceInvites)
            .where(and(eq(workspaceInvites.inviteID, inviteID), gt(workspaceInvites.expiryDate, new Date())))
        : [];
    if (!found) throw new HttpError(404, "workspaces:errors.inviteExpiredWasWithdrawn");
    return found;
}

export async function acceptInvite(db: SageDB, inviteID: unknown, user: schema.UserEntry): Promise<string> {
    const found = await findInvite(db, inviteID);
    if (found.username !== null && found.username !== user.username) throw new HttpError(403, "workspaces:errors.inviteSomeoneElse");
    await addMember(db, found.sageWorkspaceID, user.userID);
    if (found.username !== null) await db.client.delete(workspaceInvites).where(eq(workspaceInvites.inviteID, found.inviteID));
    return found.sageWorkspaceID;
}

export async function deleteInvite(db: SageDB, inviteID: unknown, user: schema.UserEntry): Promise<void> {
    const found = await findInvite(db, inviteID);
    if (found.username !== user.username) await getManaged(db, found.sageWorkspaceID, user.userID);
    await db.client.delete(workspaceInvites).where(eq(workspaceInvites.inviteID, found.inviteID));
}

export async function userSettings(db: SageDB, id: string, userID: string): Promise<Record<string, unknown>> {
    const [row] = await db.client.select().from(workspaceUserSettings)
        .where(and(eq(workspaceUserSettings.sageWorkspaceID, id), eq(workspaceUserSettings.userID, userID)));
    return row?.settings ?? {};
}

export async function setUserSetting(db: SageDB, id: string, userID: string, key: unknown, value: unknown) {
    if (typeof key !== "string" || !/^[a-zA-Z]{1,32}$/.test(key)) throw new HttpError(400, "workspaces:errors.unknownSetting");
    const mine = and(eq(workspaceUserSettings.sageWorkspaceID, id), eq(workspaceUserSettings.userID, userID));
    await db.client.insert(workspaceUserSettings).ignore().values({ sageWorkspaceID: id, userID, settings: {} });
    return db.client.transaction(async tx => {
        const [now] = await tx.select().from(workspaceUserSettings).where(mine).for("update");
        const settings = { ...now?.settings, [key]: value };
        if (value === null || value === undefined) delete settings[key];
        if (JSON.stringify(settings).length > 20000) throw new HttpError(400, "workspaces:errors.settingsWorkspaceTooLarge");
        await tx.update(workspaceUserSettings).set({ settings }).where(mine);
        return settings;
    });
}

export interface Activity {
    action: string;
    wikiID: string;
    target: string;
    revisionID?: number;
}

export async function recordActivity(db: SageDB, id: string, userID: string, activity: Activity): Promise<void> {
    await db.client.insert(workspaceActivity).values({
        sageWorkspaceID: id, userID, date: new Date(), ...activity, target: activity.target.slice(0, 300),
    });
}

export function activity(db: SageDB, id: string) {
    return db.client.select({ ...getTableColumns(workspaceActivity), username: users.username })
        .from(workspaceActivity).innerJoin(users, eq(users.userID, workspaceActivity.userID))
        .where(eq(workspaceActivity.sageWorkspaceID, id))
        .orderBy(desc(workspaceActivity.activityID)).limit(100);
}

export async function profile(db: SageDB, userID: string, viewer: string) {
    const [user] = await db.client.select().from(users).where(eq(users.userID, userID));
    if (!user || user.isLocked) throw new HttpError(404, "workspaces:errors.userNotFound");
    const [entry] = await db.client.select().from(profiles).where(eq(profiles.userID, userID));

    const theirs = await list(db, userID);
    const shared = theirs.filter(w => w.workspaceParticipants.includes(viewer))
        .map(w => ({ id: w.sageWorkspaceID, name: w.workspaceName, icon: w.workspaceConfig.icon }));

    const counts = shared.length === 0 ? [] : await db.client
        .select({ action: workspaceActivity.action, total: count() }).from(workspaceActivity)
        .where(and(
            eq(workspaceActivity.userID, userID),
            inArray(workspaceActivity.sageWorkspaceID, shared.map(w => w.id)),
            gt(workspaceActivity.date, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)),
        )).groupBy(workspaceActivity.action);

    const { username, isAdmin, isVerified, isApproved, isLocked, isOverlord, creationDate } = user;
    return {
        user: { userID, username, isAdmin, isVerified, isApproved, isLocked, isOverlord, creationDate },
        profile: entry?.profile ?? {},
        shared,
        activity: Object.fromEntries(counts.map(c => [c.action, c.total])),
    };
}

async function participantsOf(db: SageDB, ids: string[]): Promise<Record<string, string[]>> {
    const result: Record<string, string[]> = {};
    if (ids.length === 0) return result;
    const rows = await db.client.select().from(workspaceParticipants)
        .where(inArray(workspaceParticipants.sageWorkspaceID, ids));
    for (const row of rows) (result[row.sageWorkspaceID] ??= []).push(row.userID);
    return result;
}
