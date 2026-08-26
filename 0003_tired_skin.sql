CREATE TABLE `salesReps` (
	`id` int AUTO_INCREMENT NOT NULL,
	`username` varchar(50) NOT NULL,
	`passwordHash` varchar(255) NOT NULL,
	`employeeId` varchar(50) NOT NULL,
	`fullName` varchar(255) NOT NULL,
	`role` enum('admin','sales_rep') NOT NULL DEFAULT 'sales_rep',
	`isActive` enum('yes','no') NOT NULL DEFAULT 'yes',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastLogin` timestamp,
	CONSTRAINT `salesReps_id` PRIMARY KEY(`id`),
	CONSTRAINT `salesReps_username_unique` UNIQUE(`username`),
	CONSTRAINT `salesReps_employeeId_unique` UNIQUE(`employeeId`)
);
--> statement-breakpoint
ALTER TABLE `transactions` ADD `customerPhone` varchar(20);--> statement-breakpoint
ALTER TABLE `transactions` ADD `vehicleVIN` varchar(50);--> statement-breakpoint
ALTER TABLE `transactions` ADD `salesRepId` int;