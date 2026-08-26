CREATE TABLE `transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`transactionDate` timestamp NOT NULL,
	`customerName` varchar(255) NOT NULL,
	`vehicleType` varchar(255) NOT NULL,
	`financingEntity` varchar(255) NOT NULL,
	`financingRepresentative` varchar(255),
	`requestStatus` enum('delivered','in_progress','approved','rejected') NOT NULL DEFAULT 'in_progress',
	`campaign` varchar(100),
	`notes` text,
	`financialAmount` decimal(10,2),
	`hasFinancialImpact` enum('yes','no') DEFAULT 'no',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `transactions_id` PRIMARY KEY(`id`)
);
