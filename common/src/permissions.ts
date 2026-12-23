import { PermissionDeclaration } from "./extensions/manifest";

export const SUPER_OVERLORD = "SuperOverlord";

export const BUILTIN_GROUPS = [
    { id: "user", flag: "" },
    { id: "approved", flag: "isApproved" },
    { id: "verified", flag: "isVerified" },
    { id: "admin", flag: "isAdmin" },
    { id: "overlord", flag: "isOverlord" },
] as const;

export interface PermissionSubject {
    userID: string;
    isLocked: boolean;
    isSuspended: boolean;
    isApproved: boolean;
    isVerified: boolean;
    isAdmin: boolean;
    isOverlord: boolean;
}

export type PermissionOverrides = Record<string, Record<string, boolean>>;

export function groupPermissions(
    groupID: string,
    declared: PermissionDeclaration[],
    overrides: PermissionOverrides,
): string[] {
    return declared
        .filter(p => overrides[groupID]?.[p.id] ?? p.groups.includes(groupID))
        .map(p => p.id);
}

export function effectivePermissions(
    user: PermissionSubject,
    customGroups: string[],
    declared: PermissionDeclaration[],
    overrides: PermissionOverrides,
): string[] {
    if (user.userID === SUPER_OVERLORD) return ["*"];
    if (user.isLocked || user.isSuspended) return [];

    const groups = [
        ...BUILTIN_GROUPS.filter(g => g.flag === "" || user[g.flag]).map(g => g.id as string),
        ...customGroups,
    ];
    return [...new Set(groups.flatMap(g => groupPermissions(g, declared, overrides)))];
}

export function mayChangeAccess(actor: PermissionSubject, target: PermissionSubject): boolean {
    if (target.userID === SUPER_OVERLORD) return false;
    if (actor.userID === SUPER_OVERLORD || actor.userID === target.userID) return true;
    if (target.isOverlord) return false;
    return !target.isAdmin || actor.isOverlord;
}

export const hasPermission = (held: string[], needed: string): boolean =>
    held.includes("*") || held.includes(needed);
