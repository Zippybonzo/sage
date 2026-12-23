import { contributionsTo, preferences, UserProfile, Workspace, WorkspaceCheck } from "@sage/frontend";
import { DateTime } from "luxon";

export const plainName = (username: string): string => username.replace(/^[^:]+:/, "");

export const displayName = (person: { username: string, profile?: UserProfile | null }): string =>
    person.profile?.nickname || plainName(person.username);

export const ago = (date: Date | string, locale: string): string =>
    DateTime.fromJSDate(new Date(date)).setLocale(locale).toRelative();

export function lastOpened(workspace: Workspace): Date | null {
    const value = preferences().getPreference(`workspaceAccess/${workspace.sageWorkspaceID}`, null);
    return value ? new Date(value) : null;
}

export const problems = (workspace: Workspace): WorkspaceCheck[] =>
    contributionsTo("workspace.check", workspace).filter(c => (c.required || c.onlyWhenFailing) && !c.passes(workspace));
