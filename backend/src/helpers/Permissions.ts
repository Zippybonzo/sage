import { randomBytes } from "crypto";
import { and, eq } from "drizzle-orm";
import { PermissionDeclaration } from "../../../common/src/extensions/manifest";
import {
    BUILTIN_GROUPS, effectivePermissions, groupPermissions, hasPermission,
    mayChangeAccess, PermissionOverrides, SUPER_OVERLORD,
} from "../../../common/src/permissions";
import SageDB from "../db/SageDB";
import { groupPermissionOverrides, groups, UserEntry, userGroups, users } from "../db/schema";
import HttpError from "./HttpError";

export type UserFlags = Partial<Pick<UserEntry, "isApproved" | "isVerified" | "isAdmin" | "isOverlord" | "isSuspended" | "isLocked">>;

export default class Permissions {
    constructor(private db: SageDB, public readonly declared: PermissionDeclaration[]) {}

    async overrides(): Promise<PermissionOverrides> {
        const result: PermissionOverrides = {};
        for (const row of await this.db.client.select().from(groupPermissionOverrides))
            (result[row.groupID] ??= {})[row.permission] = row.granted;
        return result;
    }

    async customGroupsOf(userID: string): Promise<string[]> {
        const rows = await this.db.client.select().from(userGroups).where(eq(userGroups.userID, userID));
        return rows.map(r => r.groupID);
    }

    async of(user: UserEntry): Promise<string[]> {
        return effectivePermissions(user, await this.customGroupsOf(user.userID), this.declared, await this.overrides());
    }

    async listGroups() {
        const overrides = await this.overrides();
        const custom = await this.db.client.select().from(groups);
        return [
            ...BUILTIN_GROUPS.map(g => ({ id: g.id as string, name: "", description: "", builtin: true })),
            ...custom.map(g => ({ id: g.groupID, name: g.name, description: g.description, builtin: false })),
        ].map(g => ({ ...g, permissions: groupPermissions(g.id, this.declared, overrides) }));
    }

    private async requireHeld(actor: UserEntry, needed: string[]): Promise<void> {
        const held = await this.of(actor);
        const missing = needed.find(p => !hasPermission(held, p));
        if (missing) throw new HttpError(403, "errors:server.cannotGrant", { permission: missing });
    }

    private async potential(user: UserEntry): Promise<string[]> {
        return this.of({ ...user, isLocked: false, isSuspended: false });
    }

    private async requireCanActOn(actor: UserEntry, target: UserEntry): Promise<void> {
        if (target.userID === SUPER_OVERLORD) throw new HttpError(403, "errors:server.superoverlordFixed");
        if (!mayChangeAccess(actor, target))
            throw new HttpError(403, target.isOverlord ? "errors:server.onlySuperoverlordOverlords" : "errors:server.onlyOverlordsAdministrators");
        if (actor.userID !== SUPER_OVERLORD) await this.requireHeld(actor, await this.potential(target));
    }

    private requireOverlord(actor: UserEntry): void {
        if (!actor.isOverlord && actor.userID !== SUPER_OVERLORD) throw new HttpError(403, "errors:server.onlyOverlordsAdministrators");
    }

    async manageable(actor: UserEntry, targets: UserEntry[]): Promise<Set<string>> {
        const [held, overrides, memberships] = await Promise.all([this.of(actor), this.overrides(), this.db.client.select().from(userGroups)]);
        const holds = (target: UserEntry) => effectivePermissions(
            { ...target, isLocked: false, isSuspended: false },
            memberships.filter(m => m.userID === target.userID).map(m => m.groupID), this.declared, overrides,
        ).every(p => hasPermission(held, p));
        return new Set(targets.filter(t => actor.userID === SUPER_OVERLORD || (mayChangeAccess(actor, t) && holds(t))).map(t => t.userID));
    }

    async setUser(actor: UserEntry, targetID: string, flags: UserFlags, customGroups?: string[]): Promise<void> {
        const [target] = await this.db.client.select().from(users).where(eq(users.userID, targetID)).limit(1);
        if (!target) throw new HttpError(404, "errors:server.userNotFound");
        await this.requireCanActOn(actor, target);

        const allowed: (keyof UserFlags)[] = ["isApproved", "isVerified", "isAdmin", "isOverlord", "isSuspended", "isLocked"];
        const changes: UserFlags = {};
        for (const key of allowed) if (typeof flags[key] === "boolean") changes[key] = flags[key];

        if (changes.isAdmin !== undefined && changes.isAdmin !== target.isAdmin) this.requireOverlord(actor);
        if (changes.isOverlord !== undefined && changes.isOverlord !== target.isOverlord && actor.userID !== SUPER_OVERLORD)
            throw new HttpError(403, "errors:server.onlySuperoverlordOverlords");

        const nextGroups = customGroups ?? await this.customGroupsOf(targetID);
        const known = (await this.db.client.select().from(groups)).map(g => g.groupID);
        if (nextGroups.some(g => !known.includes(g))) throw new HttpError(400, "errors:server.unknownGroup");

        await this.requireHeld(actor, effectivePermissions(
            { ...target, ...changes, isLocked: false, isSuspended: false },
            nextGroups, this.declared, await this.overrides(),
        ).filter(p => p !== "*"));

        await this.db.client.transaction(async (tx) => {
            if (Object.keys(changes).length > 0)
                await tx.update(users).set({
                    ...changes,
                    ...((changes.isLocked || changes.isApproved === false) ? { accessSetByAdmin: true }
                        : (changes.isLocked === false || changes.isApproved) ? { accessSetByAdmin: false } : {}),
                }).where(eq(users.userID, targetID));
            if (customGroups) {
                await tx.delete(userGroups).where(eq(userGroups.userID, targetID));
                if (customGroups.length > 0)
                    await tx.insert(userGroups).values([...new Set(customGroups)].map(groupID => ({ userID: targetID, groupID })));
            }
        });
    }

    async setGroupPermission(actor: UserEntry, groupID: string, permission: string, granted: boolean): Promise<void> {
        if (!this.declared.some(p => p.id === permission)) throw new HttpError(400, "errors:server.unknownPermission");
        if (!(await this.listGroups()).some(g => g.id === groupID)) throw new HttpError(404, "errors:server.unknownGroup");
        await this.requireHeld(actor, [permission]);

        await this.db.client.insert(groupPermissionOverrides)
            .values({ groupID, permission, granted })
            .onDuplicateKeyUpdate({ set: { granted } });
    }

    async createGroup(name: string, description: string): Promise<string> {
        const groupID = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || `group-${randomBytes(4).toString("hex")}`; // Names may have no Latin letters
        if (!name || name.length > 64 || description.length > 255)
            throw new HttpError(400, "errors:server.giveGroupShortName");
        if ((await this.listGroups()).some(g => g.id === groupID)) throw new HttpError(409, "errors:server.groupAlreadyExists");
        await this.db.client.insert(groups).values({ groupID, name, description });
        return groupID;
    }

    async deleteGroup(actor: UserEntry, groupID: string): Promise<void> {
        const group = (await this.listGroups()).find(g => g.id === groupID);
        if (!group) throw new HttpError(404, "errors:server.unknownGroup");
        if (group.builtin) throw new HttpError(400, "errors:server.builtGroupsCannotDeleted");
        await this.requireHeld(actor, group.permissions);

        await this.db.client.delete(groupPermissionOverrides).where(and(eq(groupPermissionOverrides.groupID, groupID)));
        await this.db.client.delete(groups).where(eq(groups.groupID, groupID));
    }
}
