CREATE TABLE `admin_log` (
	`sageActionID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`username` varchar(255) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`action` varchar(255) NOT NULL,
	`actionSource` varchar(255) NOT NULL,
	`actionDate` datetime(3) NOT NULL,
	`actionTarget` varchar(255) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`actionDetails` json,
	`isPublic` boolean NOT NULL DEFAULT false,
	CONSTRAINT `admin_log_sageActionID` PRIMARY KEY(`sageActionID`)
);
--> statement-breakpoint
CREATE TABLE `configs` (
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`config` json NOT NULL,
	`previousConfig` json NOT NULL,
	`lastModified` datetime(3) NOT NULL,
	CONSTRAINT `configs_userID` PRIMARY KEY(`userID`)
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`username` varchar(255) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`profile` json NOT NULL,
	CONSTRAINT `profiles_userID` PRIMARY KEY(`userID`)
);
--> statement-breakpoint
CREATE TABLE `revisions` (
	`sageRevisionID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`informationPublic` boolean NOT NULL DEFAULT false,
	`wikiID` varchar(64) NOT NULL,
	`revisionID` varchar(32) NOT NULL,
	`reviewedBy` json NOT NULL,
	`reviewStatus` int NOT NULL DEFAULT 0,
	`reviewInfo` json,
	`reviewDate` datetime(3),
	`reviewSource` varchar(255),
	`lastReviewed` datetime(3),
	CONSTRAINT `revisions_sageRevisionID` PRIMARY KEY(`sageRevisionID`),
	CONSTRAINT `revisions_wiki_revision_unique` UNIQUE(`wikiID`,`revisionID`)
);
--> statement-breakpoint
CREATE TABLE `shared_watchlists` (
	`sageSharedWatchlistID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`sharedWatchlistOwner` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`sharedWatchlistName` varchar(255) NOT NULL,
	`sharedWatchlistDescription` varchar(1500) NOT NULL,
	`sharedWatchlistParticipants` json NOT NULL,
	`sharedWatchlistIcon` varchar(255) NOT NULL,
	`sharedWatchlistConfig` json NOT NULL,
	`sharedWatchlistCreationDate` datetime(3) NOT NULL,
	`sharedWatchlistLastModified` datetime(3) NOT NULL,
	`sharedWatchlistLastActive` datetime(3) NOT NULL,
	`sharedWatchlistIsLocked` boolean NOT NULL DEFAULT false,
	`sharedWatchlistIsPublic` boolean NOT NULL DEFAULT false,
	`sharedWatchlistIsDeleted` boolean NOT NULL DEFAULT false,
	`sharedWatchlistIsJoinable` boolean NOT NULL DEFAULT false,
	CONSTRAINT `shared_watchlists_sageSharedWatchlistID` PRIMARY KEY(`sageSharedWatchlistID`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`username` varchar(255) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`userSource` varchar(32) NOT NULL,
	`preferredLocale` varchar(35),
	`lastOnline` datetime(3) NOT NULL,
	`isAdmin` boolean NOT NULL DEFAULT false,
	`isSuspended` boolean NOT NULL DEFAULT false,
	`isVerified` boolean NOT NULL DEFAULT false,
	`isApproved` boolean NOT NULL DEFAULT false,
	`isLocked` boolean NOT NULL DEFAULT true,
	`isOverlord` boolean NOT NULL DEFAULT false,
	`creationDate` datetime(3) NOT NULL,
	`creationSource` varchar(255) NOT NULL,
	CONSTRAINT `users_userID` PRIMARY KEY(`userID`),
	CONSTRAINT `users_username_unique` UNIQUE(`username`)
);
--> statement-breakpoint
CREATE TABLE `warning_log` (
	`sageWarningID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`warningType` varchar(64) NOT NULL,
	`warningActor` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`associatedRevisions` json NOT NULL,
	`warningInfo` json,
	`warningDate` datetime(3) NOT NULL,
	`undone` boolean NOT NULL DEFAULT false,
	`undoDate` datetime(3),
	`undoInfo` json,
	CONSTRAINT `warning_log_sageWarningID` PRIMARY KEY(`sageWarningID`)
);
--> statement-breakpoint
CREATE TABLE `workspace_participants` (
	`sageWorkspaceID` varchar(24) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	CONSTRAINT `workspace_participants_sageWorkspaceID_userID_pk` PRIMARY KEY(`sageWorkspaceID`,`userID`)
);
--> statement-breakpoint
CREATE TABLE `workspaces` (
	`sageWorkspaceID` varchar(24) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`workspaceOwner` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`workspaceName` varchar(50) NOT NULL,
	`workspaceDescription` varchar(1500) NOT NULL,
	`workspaceConfig` json NOT NULL,
	`workspaceCreationDate` datetime(3) NOT NULL,
	`workspaceLastModified` datetime(3) NOT NULL,
	`workspaceLastActive` datetime(3) NOT NULL,
	`workspaceIsLocked` boolean NOT NULL DEFAULT false,
	`workspaceIsPublic` boolean NOT NULL DEFAULT false,
	`workspaceIsDeleted` boolean NOT NULL DEFAULT false,
	`workspaceIsJoinable` boolean NOT NULL DEFAULT false,
	CONSTRAINT `workspaces_sageWorkspaceID` PRIMARY KEY(`sageWorkspaceID`)
);
--> statement-breakpoint
ALTER TABLE `configs` ADD CONSTRAINT `configs_user_fk` FOREIGN KEY (`userID`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profiles` ADD CONSTRAINT `profiles_user_fk` FOREIGN KEY (`userID`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `shared_watchlists` ADD CONSTRAINT `watchlists_owner_fk` FOREIGN KEY (`sharedWatchlistOwner`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspace_participants` ADD CONSTRAINT `participants_workspace_fk` FOREIGN KEY (`sageWorkspaceID`) REFERENCES `workspaces`(`sageWorkspaceID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspace_participants` ADD CONSTRAINT `participants_user_fk` FOREIGN KEY (`userID`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspaces` ADD CONSTRAINT `workspaces_owner_fk` FOREIGN KEY (`workspaceOwner`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `admin_log_date` ON `admin_log` (`actionDate`);--> statement-breakpoint
CREATE INDEX `warning_log_actor` ON `warning_log` (`warningActor`);--> statement-breakpoint
CREATE INDEX `workspace_participants_user` ON `workspace_participants` (`userID`);--> statement-breakpoint
CREATE INDEX `workspaces_owner` ON `workspaces` (`workspaceOwner`);