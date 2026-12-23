CREATE TABLE `messages` (
	`messageID` int AUTO_INCREMENT NOT NULL,
	`channel` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`text` varchar(500) NOT NULL,
	`isImportant` boolean NOT NULL DEFAULT false,
	`date` datetime(3) NOT NULL,
	CONSTRAINT `messages_messageID` PRIMARY KEY(`messageID`)
);
--> statement-breakpoint
CREATE TABLE `workspace_activity` (
	`activityID` int AUTO_INCREMENT NOT NULL,
	`sageWorkspaceID` varchar(24) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`action` varchar(32) NOT NULL,
	`wikiID` varchar(64) NOT NULL,
	`target` varchar(300) NOT NULL,
	`revisionID` int unsigned,
	`date` datetime(3) NOT NULL,
	CONSTRAINT `workspace_activity_activityID` PRIMARY KEY(`activityID`)
);
--> statement-breakpoint
CREATE TABLE `workspace_invites` (
	`inviteID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`sageWorkspaceID` varchar(24) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`username` varchar(255) character set utf8mb4 collate utf8mb4_bin,
	`invitedBy` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`expiryDate` datetime(3) NOT NULL,
	CONSTRAINT `workspace_invites_inviteID` PRIMARY KEY(`inviteID`)
);
--> statement-breakpoint
CREATE TABLE `workspace_user_settings` (
	`sageWorkspaceID` varchar(24) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`settings` json NOT NULL,
	CONSTRAINT `workspace_user_settings_sageWorkspaceID_userID_pk` PRIMARY KEY(`sageWorkspaceID`,`userID`)
);
--> statement-breakpoint
ALTER TABLE `workspace_participants` ADD `role` varchar(16) DEFAULT 'member' NOT NULL;--> statement-breakpoint
ALTER TABLE `messages` ADD CONSTRAINT `messages_user_fk` FOREIGN KEY (`userID`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspace_activity` ADD CONSTRAINT `activity_workspace_fk` FOREIGN KEY (`sageWorkspaceID`) REFERENCES `workspaces`(`sageWorkspaceID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspace_activity` ADD CONSTRAINT `activity_user_fk` FOREIGN KEY (`userID`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspace_invites` ADD CONSTRAINT `invites_workspace_fk` FOREIGN KEY (`sageWorkspaceID`) REFERENCES `workspaces`(`sageWorkspaceID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspace_invites` ADD CONSTRAINT `invites_user_fk` FOREIGN KEY (`invitedBy`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspace_user_settings` ADD CONSTRAINT `user_settings_workspace_fk` FOREIGN KEY (`sageWorkspaceID`) REFERENCES `workspaces`(`sageWorkspaceID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `workspace_user_settings` ADD CONSTRAINT `user_settings_user_fk` FOREIGN KEY (`userID`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `messages_channel` ON `messages` (`channel`,`messageID`);--> statement-breakpoint
CREATE INDEX `workspace_activity_workspace` ON `workspace_activity` (`sageWorkspaceID`,`date`);--> statement-breakpoint
CREATE INDEX `workspace_activity_user` ON `workspace_activity` (`userID`,`date`);--> statement-breakpoint
CREATE INDEX `workspace_invites_username` ON `workspace_invites` (`username`);