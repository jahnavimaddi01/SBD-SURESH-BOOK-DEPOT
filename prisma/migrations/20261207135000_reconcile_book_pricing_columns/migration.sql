-- Reconciliation migration.
-- These two columns already exist in the live database.
-- This SQL records the original schema change for migration history.

ALTER TABLE `Book`
ADD COLUMN `mrp` DECIMAL(12, 2) NULL,
ADD COLUMN `discountPercentage` DECIMAL(5, 2) NULL;