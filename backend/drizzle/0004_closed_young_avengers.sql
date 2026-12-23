CREATE TABLE `approval_requests` (
	`requestID` int AUTO_INCREMENT NOT NULL,
	`userID` varchar(32) character set utf8mb4 collate utf8mb4_bin NOT NULL,
	`wikiID` varchar(64) NOT NULL,
	`wikiInfo` json NOT NULL,
	`note` varchar(1000) NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'pending',
	`requestDate` datetime(3) NOT NULL,
	`reviewedBy` varchar(255) character set utf8mb4 collate utf8mb4_bin,
	`reviewDate` datetime(3),
	`reviewNote` varchar(300),
	CONSTRAINT `approval_requests_requestID` PRIMARY KEY(`requestID`)
);
--> statement-breakpoint
ALTER TABLE `approval_requests` ADD CONSTRAINT `approval_requests_user_fk` FOREIGN KEY (`userID`) REFERENCES `users`(`userID`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `approval_requests_status` ON `approval_requests` (`status`,`requestID`);--> statement-breakpoint
CREATE INDEX `approval_requests_user` ON `approval_requests` (`userID`);