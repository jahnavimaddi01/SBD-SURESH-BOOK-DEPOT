-- AlterTable
ALTER TABLE `creditledgerentry` ADD COLUMN `paymentId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `payment` ADD COLUMN `unallocatedAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX `CreditLedgerEntry_paymentId_idx` ON `CreditLedgerEntry`(`paymentId`);

-- AddForeignKey
ALTER TABLE `CreditLedgerEntry` ADD CONSTRAINT `CreditLedgerEntry_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `Payment`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
