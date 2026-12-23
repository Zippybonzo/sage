// Drizzle schema for MariaDB.
// After changing this file run `npm run db:generate` and commit the new migration.

import {
    AnyMySqlColumn,
    boolean,
    customType,
    datetime,
    foreignKey,
    index,
    int,
    mysqlTable,
    primaryKey,
    uniqueIndex,
    varchar,
} from "drizzle-orm/mysql-core";
import type { RequestStatus, WikiStanding } from "../../../common/src/approval";

const exactString = (name: string, length: number) => customType<{ data: string }>({
    dataType: () => `varchar(${length}) character set utf8mb4 collate utf8mb4_bin`,
})(name);

const json = <T>(name: string) => customType<{ data: T, driverData: unknown }>({
    dataType: () => "json",
    toDriver: (value) => JSON.stringify(value),
    fromDriver: (value) => JSON.parse(String(value)) as T, // See jsonStrings in SageDB
})(name);

const timestamp = (name: string) => datetime(name, { fsp: 3 });

const cascade = (name: string, column: AnyMySqlColumn, target: AnyMySqlColumn) =>
    foreignKey({ name, columns: [column], foreignColumns: [target] }).onDelete("cascade");

const userID = (name = "userID") => exactString(name, 32);

export interface UserProfile { // This is only observed if the editor is approved
    nickname?: string,
    bio?: string,
    profilePicture?: string,
}

export const users = mysqlTable("users", {
    userID: userID().primaryKey(), // A random ID, or "SuperOverlord" - the primary key means there is only ever one
    username: exactString("username", 255).notNull(), // e.g. WMF:Ed6767
    userSource: varchar("userSource", { length: 32 }).notNull(), // e.g. WMF, Fandom, etc.
    // Don't put any profile or config info here, it has its own table
    preferredLocale: varchar("preferredLocale", { length: 35 }),
    lastOnline: timestamp("lastOnline").notNull(),
    isAdmin: boolean("isAdmin").notNull().default(false), // Grants super access so be careful!
    isSuspended: boolean("isSuspended").notNull().default(false), // Can log in but not edit
    isVerified: boolean("isVerified").notNull().default(false), // Verified as a real person
    isApproved: boolean("isApproved").notNull().default(false), // Full access following approval
    isLocked: boolean("isLocked").notNull().default(true), // Not yet verified as eligible for sage
    accessSetByAdmin: boolean("accessSetByAdmin").notNull().default(false), // Locked or unapproved by hand, so rights on a wiki do not undo it
    isOverlord: boolean("isOverlord").notNull().default(false), // Super access to all users, can add/remove admins
    creationDate: timestamp("creationDate").notNull(),
    creationSource: varchar("creationSource", { length: 255 }).notNull(),
}, (t) => [
    uniqueIndex("users_username_unique").on(t.username),
]);

export const profiles = mysqlTable("profiles", {
    userID: userID().primaryKey(),
    username: exactString("username", 255).notNull(),
    profile: json<UserProfile>("profile").notNull(),
}, (t) => [
    cascade("profiles_user_fk", t.userID, users.userID),
]);

export const configs = mysqlTable("configs", {
    userID: userID().primaryKey(),
    config: json<Record<string, any>>("config").notNull(),
    previousConfig: json<Record<string, any>>("previousConfig").notNull(), // For undoing
    lastModified: timestamp("lastModified").notNull(),
}, (t) => [
    cascade("configs_user_fk", t.userID, users.userID),
]);

export const workspaces = mysqlTable("workspaces", {
    sageWorkspaceID: exactString("sageWorkspaceID", 24).primaryKey(),
    workspaceOwner: userID("workspaceOwner").notNull(),
    workspaceName: varchar("workspaceName", { length: 50 }).notNull(),
    workspaceDescription: varchar("workspaceDescription", { length: 1500 }).notNull(),
    workspaceConfig: json<Record<string, any>>("workspaceConfig").notNull(),
    workspaceCreationDate: timestamp("workspaceCreationDate").notNull(),
    workspaceLastModified: timestamp("workspaceLastModified").notNull(),
    workspaceLastActive: timestamp("workspaceLastActive").notNull(),
    workspaceIsLocked: boolean("workspaceIsLocked").notNull().default(false),
    workspaceIsPublic: boolean("workspaceIsPublic").notNull().default(false),
    workspaceIsDeleted: boolean("workspaceIsDeleted").notNull().default(false),
    workspaceIsJoinable: boolean("workspaceIsJoinable").notNull().default(false), // Otherwise invite only
}, (t) => [
    index("workspaces_owner").on(t.workspaceOwner),
    cascade("workspaces_owner_fk", t.workspaceOwner, users.userID),
]);

export const workspaceParticipants = mysqlTable("workspace_participants", {
    sageWorkspaceID: exactString("sageWorkspaceID", 24).notNull(),
    userID: userID().notNull(),
    role: varchar("role", { length: 16 }).notNull().default("member"),
}, (t) => [
    primaryKey({ columns: [t.sageWorkspaceID, t.userID] }),
    index("workspace_participants_user").on(t.userID),
    cascade("participants_workspace_fk", t.sageWorkspaceID, workspaces.sageWorkspaceID),
    cascade("participants_user_fk", t.userID, users.userID),
]);

export const workspaceInvites = mysqlTable("workspace_invites", {
    inviteID: exactString("inviteID", 32).primaryKey(),
    sageWorkspaceID: exactString("sageWorkspaceID", 24).notNull(),
    username: exactString("username", 255),
    invitedBy: userID("invitedBy").notNull(),
    expiryDate: timestamp("expiryDate").notNull(),
}, (t) => [
    index("workspace_invites_username").on(t.username),
    cascade("invites_workspace_fk", t.sageWorkspaceID, workspaces.sageWorkspaceID),
    cascade("invites_user_fk", t.invitedBy, users.userID),
]);

export const workspaceUserSettings = mysqlTable("workspace_user_settings", {
    sageWorkspaceID: exactString("sageWorkspaceID", 24).notNull(),
    userID: userID().notNull(),
    settings: json<Record<string, unknown>>("settings").notNull(),
}, (t) => [
    primaryKey({ columns: [t.sageWorkspaceID, t.userID] }),
    cascade("user_settings_workspace_fk", t.sageWorkspaceID, workspaces.sageWorkspaceID),
    cascade("user_settings_user_fk", t.userID, users.userID),
]);

export const workspaceActivity = mysqlTable("workspace_activity", {
    activityID: int("activityID").autoincrement().primaryKey(),
    sageWorkspaceID: exactString("sageWorkspaceID", 24).notNull(),
    userID: userID().notNull(),
    action: varchar("action", { length: 32 }).notNull(),
    wikiID: varchar("wikiID", { length: 64 }).notNull(),
    target: varchar("target", { length: 300 }).notNull(),
    revisionID: int("revisionID", { unsigned: true }),
    date: timestamp("date").notNull(),
}, (t) => [
    index("workspace_activity_workspace").on(t.sageWorkspaceID, t.date),
    index("workspace_activity_user").on(t.userID, t.date),
    cascade("activity_workspace_fk", t.sageWorkspaceID, workspaces.sageWorkspaceID),
    cascade("activity_user_fk", t.userID, users.userID),
]);

export const messages = mysqlTable("messages", {
    messageID: int("messageID").autoincrement().primaryKey(),
    channel: exactString("channel", 32).notNull(),
    userID: userID().notNull(),
    text: varchar("text", { length: 500 }).notNull(),
    isImportant: boolean("isImportant").notNull().default(false),
    date: timestamp("date").notNull(),
}, (t) => [
    index("messages_channel").on(t.channel, t.messageID),
    cascade("messages_user_fk", t.userID, users.userID),
]);

export const adminLog = mysqlTable("admin_log", {
    sageActionID: exactString("sageActionID", 32).primaryKey(),
    username: exactString("username", 255).notNull(), // Of the actor
    userID: userID().notNull(), // Of the actor
    action: varchar("action", { length: 255 }).notNull(),
    actionSource: varchar("actionSource", { length: 255 }).notNull(),
    actionDate: timestamp("actionDate").notNull(),
    actionTarget: exactString("actionTarget", 255).notNull(),
    actionDetails: json<unknown>("actionDetails"),
    isPublic: boolean("isPublic").notNull().default(false),
}, (t) => [
    index("admin_log_date").on(t.actionDate),
]);

export const revisions = mysqlTable("revisions", {
    sageRevisionID: exactString("sageRevisionID", 32).primaryKey(),
    informationPublic: boolean("informationPublic").notNull().default(false),
    wikiID: varchar("wikiID", { length: 64 }).notNull(), // e.g. enwiki
    revisionID: varchar("revisionID", { length: 32 }).notNull(), // On that wiki
    reviewedBy: json<unknown[]>("reviewedBy").notNull(),
    reviewStatus: int("reviewStatus").notNull().default(0), // 0 = not reviewed, 1 = approved, 2 = reverted, 3 = concerned, 4 = reported
    reviewInfo: json<unknown>("reviewInfo"),
    reviewDate: timestamp("reviewDate"),
    reviewSource: varchar("reviewSource", { length: 255 }),
    lastReviewed: timestamp("lastReviewed"),
}, (t) => [
    uniqueIndex("revisions_wiki_revision_unique").on(t.wikiID, t.revisionID),
]);

export const warningLog = mysqlTable("warning_log", {
    sageWarningID: exactString("sageWarningID", 32).primaryKey(),
    warningType: varchar("warningType", { length: 64 }).notNull(),
    warningActor: userID("warningActor").notNull(),
    associatedRevisions: json<string[]>("associatedRevisions").notNull(), // sageRevisionIDs
    warningInfo: json<unknown>("warningInfo"),
    warningDate: timestamp("warningDate").notNull(),
    undone: boolean("undone").notNull().default(false),
    undoDate: timestamp("undoDate"),
    undoInfo: json<unknown>("undoInfo"),
}, (t) => [
    index("warning_log_actor").on(t.warningActor),
]);

export const sharedWatchlists = mysqlTable("shared_watchlists", {
    sageSharedWatchlistID: exactString("sageSharedWatchlistID", 32).primaryKey(),
    sharedWatchlistOwner: userID("sharedWatchlistOwner").notNull(),
    sharedWatchlistName: varchar("sharedWatchlistName", { length: 255 }).notNull(),
    sharedWatchlistDescription: varchar("sharedWatchlistDescription", { length: 1500 }).notNull(),
    sharedWatchlistParticipants: json<string[]>("sharedWatchlistParticipants").notNull(),
    sharedWatchlistIcon: varchar("sharedWatchlistIcon", { length: 255 }).notNull(),
    sharedWatchlistConfig: json<Record<string, any>>("sharedWatchlistConfig").notNull(),
    sharedWatchlistCreationDate: timestamp("sharedWatchlistCreationDate").notNull(),
    sharedWatchlistLastModified: timestamp("sharedWatchlistLastModified").notNull(),
    sharedWatchlistLastActive: timestamp("sharedWatchlistLastActive").notNull(),
    sharedWatchlistIsLocked: boolean("sharedWatchlistIsLocked").notNull().default(false),
    sharedWatchlistIsPublic: boolean("sharedWatchlistIsPublic").notNull().default(false),
    sharedWatchlistIsDeleted: boolean("sharedWatchlistIsDeleted").notNull().default(false),
    sharedWatchlistIsJoinable: boolean("sharedWatchlistIsJoinable").notNull().default(false),
}, (t) => [
    cascade("watchlists_owner_fk", t.sharedWatchlistOwner, users.userID),
]);

export const groups = mysqlTable("permission_groups", {
    groupID: exactString("groupID", 32).primaryKey(),
    name: varchar("name", { length: 64 }).notNull(),
    description: varchar("description", { length: 255 }).notNull(),
});

export const groupPermissionOverrides = mysqlTable("group_permissions", {
    groupID: exactString("groupID", 32).notNull(),
    permission: exactString("permission", 96).notNull(),
    granted: boolean("granted").notNull(),
}, (t) => [
    primaryKey({ columns: [t.groupID, t.permission] }),
]);

export const userGroups = mysqlTable("user_groups", {
    userID: userID().notNull(),
    groupID: exactString("groupID", 32).notNull(),
}, (t) => [
    primaryKey({ columns: [t.userID, t.groupID] }),
    cascade("user_groups_user_fk", t.userID, users.userID),
    cascade("user_groups_group_fk", t.groupID, groups.groupID),
]);

export const approvalRequests = mysqlTable("approval_requests", {
    requestID: int("requestID").autoincrement().primaryKey(),
    userID: userID().notNull(),
    wikiID: varchar("wikiID", { length: 64 }).notNull(),
    wikiInfo: json<WikiStanding>("wikiInfo").notNull(),
    note: varchar("note", { length: 1000 }).notNull(),
    status: varchar("status", { length: 16 }).$type<RequestStatus>().notNull().default("pending"),
    requestDate: timestamp("requestDate").notNull(),
    reviewedBy: exactString("reviewedBy", 255),
    reviewDate: timestamp("reviewDate"),
    reviewNote: varchar("reviewNote", { length: 300 }),
}, (t) => [
    index("approval_requests_status").on(t.status, t.requestID),
    index("approval_requests_user").on(t.userID),
    cascade("approval_requests_user_fk", t.userID, users.userID),
]);

export const extensionStates = mysqlTable("extension_states", {
    extensionID: exactString("extensionID", 64).primaryKey(),
    enabled: boolean("enabled").notNull(),
});

export type UserEntry = typeof users.$inferSelect;
export type ProfileEntry = typeof profiles.$inferSelect;
export type ConfigEntry = typeof configs.$inferSelect;
export type WorkspaceEntry = typeof workspaces.$inferSelect & { workspaceParticipants: string[] };
