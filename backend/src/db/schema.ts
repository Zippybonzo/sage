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

const exactString = (name: string, length: number) => customType<{ data: string }>({
    dataType: () => `varchar(${length}) character set utf8mb4 collate utf8mb4_bin`,
})(name);

const json = <T>(name: string) => customType<{ data: T, driverData: unknown }>({
    dataType: () => "json",
    toDriver: (value) => JSON.stringify(value),
    fromDriver: (value) => (typeof value === "string" ? JSON.parse(value) : value) as T,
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
}, (t) => [
    primaryKey({ columns: [t.sageWorkspaceID, t.userID] }),
    index("workspace_participants_user").on(t.userID),
    cascade("participants_workspace_fk", t.sageWorkspaceID, workspaces.sageWorkspaceID),
    cascade("participants_user_fk", t.userID, users.userID),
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

export type UserEntry = typeof users.$inferSelect;
export type ProfileEntry = typeof profiles.$inferSelect;
export type ConfigEntry = typeof configs.$inferSelect;
export type WorkspaceEntry = typeof workspaces.$inferSelect & { workspaceParticipants: string[] };
