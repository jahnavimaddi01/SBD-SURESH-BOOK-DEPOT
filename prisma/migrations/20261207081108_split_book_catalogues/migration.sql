/*
  Warnings:

  - A unique constraint covering the columns `[isbn,businessUnit]` on the table `Book` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX `Book_isbn_key` ON `book`;

-- AlterTable
ALTER TABLE `book` ADD COLUMN `businessUnit` ENUM('SBD', 'SBL', 'GODOWN') NULL;

-- CreateIndex
CREATE INDEX `Book_businessUnit_status_idx` ON `Book`(`businessUnit`, `status`);

-- CreateIndex
CREATE UNIQUE INDEX `Book_isbn_businessUnit_key` ON `Book`(`isbn`, `businessUnit`);
