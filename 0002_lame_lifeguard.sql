CREATE TABLE `documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`transactionId` int NOT NULL,
	`documentType` enum('national_id_front','national_id_back','driving_license','financing_contract','vehicle_invoice','customs_card','approval_letter','bank_statement','salary_certificate','other') NOT NULL,
	`documentName` varchar(255) NOT NULL,
	`fileUrl` text NOT NULL,
	`fileKey` varchar(500) NOT NULL,
	`fileSize` int,
	`mimeType` varchar(100),
	`uploadedBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `documents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `transactions` ADD `showroomName` varchar(255);--> statement-breakpoint
ALTER TABLE `transactions` ADD `showroomLocation` varchar(255);--> statement-breakpoint
ALTER TABLE `transactions` ADD `priceBeforeTax` decimal(12,2);--> statement-breakpoint
ALTER TABLE `transactions` ADD `taxRate` decimal(5,2) DEFAULT '15.00';--> statement-breakpoint
ALTER TABLE `transactions` ADD `taxAmount` decimal(12,2);--> statement-breakpoint
ALTER TABLE `transactions` ADD `finalPrice` decimal(12,2);--> statement-breakpoint
ALTER TABLE `transactions` ADD `financedAmount` decimal(12,2);--> statement-breakpoint
ALTER TABLE `transactions` ADD `downPayment` decimal(12,2);