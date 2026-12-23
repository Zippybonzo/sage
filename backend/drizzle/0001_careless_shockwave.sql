CREATE TABLE `extension_states` (
	`extensionID` varchar(64) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`enabled` boolean NOT NULL,
	CONSTRAINT `extension_states_extensionID` PRIMARY KEY(`extensionID`)
);
--> statement-breakpoint
CREATE TABLE `group_permissions` (
	`groupID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`permission` varchar(96) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`granted` boolean NOT NULL,
	CONSTRAINT `group_permissions_groupID_permission_pk` PRIMARY KEY(`groupID`,`permission`)
);
--> statement-breakpoint
CREATE TABLE `permission_groups` (
	`groupID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`name` varchar(64) NOT NULL,
	`description` varchar(255) NOT NULL,
	CONSTRAINT `permission_groups_groupID` PRIMARY KEY(`groupID`)
);
--> statement-breakpoint
CREATE TABLE `user_groups` (
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`groupID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	CONSTRAINT `user_groups_userID_groupID_pk` PRIMARY KEY(`userID`,`groupID`)
);
--> statement-breakpoint
ALTER TABLE `user_groups` ADD CONSTRAINT `user_groups_user_fk` FOREIGN KEY (`userID`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_groups` ADD CONSTRAINT `user_groups_group_fk` FOREIGN KEY (`groupID`) REFERENCES `permission_groups`(`groupID`) ON DELETE cascade ON UPDATE no action;