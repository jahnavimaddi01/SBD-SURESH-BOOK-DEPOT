-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `role` ENUM('OWNER', 'PARTNER', 'SBD_STAFF') NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `canUseSbdPos` BOOLEAN NOT NULL DEFAULT false,
    `canVerifySbdPayments` BOOLEAN NOT NULL DEFAULT false,
    `canManageSbdOrders` BOOLEAN NOT NULL DEFAULT false,
    `canDispatchSbdOrders` BOOLEAN NOT NULL DEFAULT false,
    `canManageSbdInventory` BOOLEAN NOT NULL DEFAULT false,
    `canExecuteApprovedSettlements` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_username_key`(`username`),
    INDEX `User_role_isActive_idx`(`role`, `isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Book` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `author` VARCHAR(191) NULL,
    `publisher` VARCHAR(191) NULL,
    `edition` VARCHAR(191) NULL,
    `isbn` VARCHAR(191) NULL,
    `coverImage` VARCHAR(191) NULL,
    `category` VARCHAR(191) NOT NULL,
    `hsnCode` VARCHAR(191) NULL,
    `gstRate` DECIMAL(5, 2) NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'DISCONTINUED') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Book_isbn_key`(`isbn`),
    INDEX `Book_title_idx`(`title`),
    INDEX `Book_author_idx`(`author`),
    INDEX `Book_category_status_idx`(`category`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BookPrice` (
    `id` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `businessUnit` ENUM('SBD', 'SBL', 'GODOWN') NOT NULL,
    `sellingPrice` DECIMAL(12, 2) NOT NULL,
    `effectiveFrom` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `effectiveTo` DATETIME(3) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `BookPrice_bookId_businessUnit_isActive_idx`(`bookId`, `businessUnit`, `isActive`),
    INDEX `BookPrice_effectiveFrom_effectiveTo_idx`(`effectiveFrom`, `effectiveTo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `WholesalePriceTier` (
    `id` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `minimumQty` INTEGER NOT NULL,
    `maximumQty` INTEGER NULL,
    `unitPrice` DECIMAL(12, 2) NOT NULL,
    `effectiveFrom` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `effectiveTo` DATETIME(3) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `WholesalePriceTier_bookId_isActive_idx`(`bookId`, `isActive`),
    INDEX `WholesalePriceTier_effectiveFrom_effectiveTo_idx`(`effectiveFrom`, `effectiveTo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Stock` (
    `id` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `location` ENUM('GODOWN', 'SBD', 'SBL') NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 0,
    `reservedQty` INTEGER NOT NULL DEFAULT 0,
    `packedPendingDispatchQty` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Stock_location_idx`(`location`),
    UNIQUE INDEX `Stock_bookId_location_key`(`bookId`, `location`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Customer` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `type` ENUM('RETAIL', 'WHOLESALE') NOT NULL DEFAULT 'RETAIL',
    `businessUnit` ENUM('SBD', 'SBL', 'GODOWN') NOT NULL,
    `billingAddress` TEXT NULL,
    `stateCode` VARCHAR(191) NULL,
    `gstin` VARCHAR(191) NULL,
    `creditLimit` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Customer_phone_idx`(`phone`),
    INDEX `Customer_businessUnit_type_idx`(`businessUnit`, `type`),
    INDEX `Customer_gstin_idx`(`gstin`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Supplier` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `address` TEXT NULL,
    `gstin` VARCHAR(191) NULL,
    `stateCode` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Supplier_name_idx`(`name`),
    INDEX `Supplier_gstin_idx`(`gstin`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BusinessTaxProfile` (
    `id` VARCHAR(191) NOT NULL,
    `businessUnit` ENUM('SBD', 'SBL', 'GODOWN') NOT NULL,
    `legalName` VARCHAR(191) NOT NULL,
    `tradeName` VARCHAR(191) NULL,
    `gstin` VARCHAR(191) NULL,
    `stateCode` VARCHAR(191) NOT NULL,
    `stateName` VARCHAR(191) NOT NULL,
    `address` TEXT NOT NULL,
    `isGstRegistered` BOOLEAN NOT NULL DEFAULT false,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BusinessTaxProfile_businessUnit_key`(`businessUnit`),
    INDEX `BusinessTaxProfile_gstin_idx`(`gstin`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockTransfer` (
    `id` VARCHAR(191) NOT NULL,
    `transferNumber` VARCHAR(191) NOT NULL,
    `source` ENUM('GODOWN', 'SBD', 'SBL') NOT NULL,
    `destination` ENUM('GODOWN', 'SBD', 'SBL') NOT NULL,
    `status` ENUM('CREATED', 'IN_TRANSIT', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED') NOT NULL DEFAULT 'CREATED',
    `createdById` VARCHAR(191) NOT NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `StockTransfer_transferNumber_key`(`transferNumber`),
    INDEX `StockTransfer_source_destination_status_idx`(`source`, `destination`, `status`),
    INDEX `StockTransfer_createdById_createdAt_idx`(`createdById`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockTransferItem` (
    `id` VARCHAR(191) NOT NULL,
    `transferId` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `sentQty` INTEGER NOT NULL,
    `receivedQty` INTEGER NOT NULL DEFAULT 0,

    INDEX `StockTransferItem_bookId_idx`(`bookId`),
    UNIQUE INDEX `StockTransferItem_transferId_bookId_key`(`transferId`, `bookId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockTransferReceipt` (
    `id` VARCHAR(191) NOT NULL,
    `transferId` VARCHAR(191) NOT NULL,
    `receivedById` VARCHAR(191) NOT NULL,
    `notes` TEXT NULL,
    `receivedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `StockTransferReceipt_transferId_receivedAt_idx`(`transferId`, `receivedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockTransferReceiptItem` (
    `id` VARCHAR(191) NOT NULL,
    `receiptId` VARCHAR(191) NOT NULL,
    `transferItemId` VARCHAR(191) NOT NULL,
    `receivedQty` INTEGER NOT NULL,
    `discrepancyQty` INTEGER NOT NULL DEFAULT 0,

    INDEX `StockTransferReceiptItem_transferItemId_idx`(`transferItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Purchase` (
    `id` VARCHAR(191) NOT NULL,
    `purchaseNumber` VARCHAR(191) NOT NULL,
    `supplierId` VARCHAR(191) NOT NULL,
    `status` ENUM('DRAFT', 'RECEIVED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `invoiceNumber` VARCHAR(191) NULL,
    `invoiceDate` DATETIME(3) NULL,
    `receivedAt` DATETIME(3) NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Purchase_purchaseNumber_key`(`purchaseNumber`),
    INDEX `Purchase_supplierId_createdAt_idx`(`supplierId`, `createdAt`),
    INDEX `Purchase_status_receivedAt_idx`(`status`, `receivedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PurchaseItem` (
    `id` VARCHAR(191) NOT NULL,
    `purchaseId` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unitCost` DECIMAL(12, 2) NOT NULL,
    `taxRate` DECIMAL(5, 2) NULL,
    `hsnCode` VARCHAR(191) NULL,

    INDEX `PurchaseItem_bookId_idx`(`bookId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockMovement` (
    `id` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `movementType` ENUM('PURCHASE', 'TRANSFER', 'SALE', 'EXCHANGE', 'DAMAGE', 'LOSS', 'ADJUSTMENT') NOT NULL,
    `source` ENUM('GODOWN', 'SBD', 'SBL') NULL,
    `destination` ENUM('GODOWN', 'SBD', 'SBL') NULL,
    `quantity` INTEGER NOT NULL,
    `referenceType` VARCHAR(191) NULL,
    `referenceId` VARCHAR(191) NULL,
    `reason` VARCHAR(191) NULL,
    `performedById` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `StockMovement_bookId_createdAt_idx`(`bookId`, `createdAt`),
    INDEX `StockMovement_source_destination_idx`(`source`, `destination`),
    INDEX `StockMovement_referenceType_referenceId_idx`(`referenceType`, `referenceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SalesOrder` (
    `id` VARCHAR(191) NOT NULL,
    `orderNumber` VARCHAR(191) NOT NULL,
    `invoiceNumber` VARCHAR(191) NULL,
    `financialYear` VARCHAR(191) NOT NULL,
    `businessUnit` ENUM('SBD', 'SBL', 'GODOWN') NOT NULL,
    `channel` ENUM('WALK_IN', 'PHONE', 'WEBSITE') NOT NULL,
    `status` ENUM('DRAFT', 'PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING', 'PARTIALLY_DISPATCHED', 'DISPATCHED', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `paymentArrangement` ENUM('IMMEDIATE_FULL', 'PARTIAL_ADVANCE', 'CREDIT_UDHAAR') NULL,
    `paymentStatus` ENUM('PENDING', 'PARTIALLY_PAID', 'PAID', 'FAILED', 'REJECTED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
    `customerId` VARCHAR(191) NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `customerName` VARCHAR(191) NULL,
    `customerPhone` VARCHAR(191) NULL,
    `customerEmail` VARCHAR(191) NULL,
    `deliveryAddress` TEXT NULL,
    `subtotal` DECIMAL(12, 2) NOT NULL,
    `discountAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `taxableAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `taxAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `totalAmount` DECIMAL(12, 2) NOT NULL,
    `sellerLegalNameSnapshot` VARCHAR(191) NULL,
    `sellerTradeNameSnapshot` VARCHAR(191) NULL,
    `sellerGstinSnapshot` VARCHAR(191) NULL,
    `sellerAddressSnapshot` TEXT NULL,
    `sellerStateCodeSnapshot` VARCHAR(191) NULL,
    `customerGstinSnapshot` VARCHAR(191) NULL,
    `customerStateCodeSnapshot` VARCHAR(191) NULL,
    `placeOfSupplyStateCode` VARCHAR(191) NULL,
    `taxTreatment` ENUM('INTRA_STATE', 'INTER_STATE', 'EXEMPT', 'NOT_APPLICABLE') NULL,
    `cgstTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `sgstTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `igstTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `notes` TEXT NULL,
    `confirmedAt` DATETIME(3) NULL,
    `cancelledAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SalesOrder_orderNumber_key`(`orderNumber`),
    UNIQUE INDEX `SalesOrder_invoiceNumber_key`(`invoiceNumber`),
    INDEX `SalesOrder_businessUnit_status_createdAt_idx`(`businessUnit`, `status`, `createdAt`),
    INDEX `SalesOrder_customerId_createdAt_idx`(`customerId`, `createdAt`),
    INDEX `SalesOrder_financialYear_businessUnit_idx`(`financialYear`, `businessUnit`),
    INDEX `SalesOrder_channel_createdAt_idx`(`channel`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SalesOrderItem` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `bookId` VARCHAR(191) NOT NULL,
    `bookTitle` VARCHAR(191) NOT NULL,
    `author` VARCHAR(191) NULL,
    `publisher` VARCHAR(191) NULL,
    `edition` VARCHAR(191) NULL,
    `isbn` VARCHAR(191) NULL,
    `quantity` INTEGER NOT NULL,
    `unitPrice` DECIMAL(12, 2) NOT NULL,
    `discountAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `taxableAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `hsnCodeSnapshot` VARCHAR(191) NULL,
    `gstRate` DECIMAL(5, 2) NULL,
    `cgstRate` DECIMAL(5, 2) NULL,
    `sgstRate` DECIMAL(5, 2) NULL,
    `igstRate` DECIMAL(5, 2) NULL,
    `cgstAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `sgstAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `igstAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `totalAmount` DECIMAL(12, 2) NOT NULL,

    INDEX `SalesOrderItem_orderId_idx`(`orderId`),
    INDEX `SalesOrderItem_bookId_idx`(`bookId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockReservation` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `status` ENUM('ACTIVE', 'PARTIALLY_CONSUMED', 'CONSUMED', 'RELEASED', 'EXPIRED') NOT NULL DEFAULT 'ACTIVE',
    `reservedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiresAt` DATETIME(3) NULL,
    `consumedAt` DATETIME(3) NULL,
    `releasedAt` DATETIME(3) NULL,
    `releaseReason` TEXT NULL,

    UNIQUE INDEX `StockReservation_orderId_key`(`orderId`),
    INDEX `StockReservation_status_expiresAt_idx`(`status`, `expiresAt`),
    INDEX `StockReservation_createdById_reservedAt_idx`(`createdById`, `reservedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StockReservationItem` (
    `id` VARCHAR(191) NOT NULL,
    `reservationId` VARCHAR(191) NOT NULL,
    `stockId` VARCHAR(191) NOT NULL,
    `orderItemId` VARCHAR(191) NOT NULL,
    `reservedQuantity` INTEGER NOT NULL,
    `packedQuantity` INTEGER NOT NULL DEFAULT 0,
    `dispatchedQuantity` INTEGER NOT NULL DEFAULT 0,
    `fulfilledQuantity` INTEGER NOT NULL DEFAULT 0,
    `releasedQuantity` INTEGER NOT NULL DEFAULT 0,

    INDEX `StockReservationItem_stockId_idx`(`stockId`),
    UNIQUE INDEX `StockReservationItem_reservationId_orderItemId_key`(`reservationId`, `orderItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Payment` (
    `id` VARCHAR(191) NOT NULL,
    `idempotencyKey` VARCHAR(191) NOT NULL,
    `businessUnit` ENUM('SBD', 'SBL', 'GODOWN') NOT NULL,
    `orderId` VARCHAR(191) NULL,
    `customerId` VARCHAR(191) NULL,
    `exchangeId` VARCHAR(191) NULL,
    `method` ENUM('CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'CARD') NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `verificationStatus` ENUM('PENDING', 'VERIFIED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `transactionReference` VARCHAR(191) NULL,
    `chequeNumber` VARCHAR(191) NULL,
    `chequeDate` DATETIME(3) NULL,
    `chequeClearedAt` DATETIME(3) NULL,
    `chequeBouncedAt` DATETIME(3) NULL,
    `verifiedById` VARCHAR(191) NULL,
    `verifiedAt` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Payment_idempotencyKey_key`(`idempotencyKey`),
    INDEX `Payment_businessUnit_verificationStatus_createdAt_idx`(`businessUnit`, `verificationStatus`, `createdAt`),
    INDEX `Payment_orderId_createdAt_idx`(`orderId`, `createdAt`),
    INDEX `Payment_customerId_createdAt_idx`(`customerId`, `createdAt`),
    INDEX `Payment_method_chequeClearedAt_idx`(`method`, `chequeClearedAt`),
    INDEX `Payment_exchangeId_idx`(`exchangeId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VerifiedUpiReference` (
    `id` VARCHAR(191) NOT NULL,
    `paymentId` VARCHAR(191) NOT NULL,
    `utr` VARCHAR(191) NOT NULL,
    `verifiedById` VARCHAR(191) NOT NULL,
    `verifiedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `VerifiedUpiReference_paymentId_key`(`paymentId`),
    UNIQUE INDEX `VerifiedUpiReference_utr_key`(`utr`),
    INDEX `VerifiedUpiReference_verifiedById_verifiedAt_idx`(`verifiedById`, `verifiedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PaymentAllocation` (
    `id` VARCHAR(191) NOT NULL,
    `paymentId` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PaymentAllocation_orderId_createdAt_idx`(`orderId`, `createdAt`),
    UNIQUE INDEX `PaymentAllocation_paymentId_orderId_key`(`paymentId`, `orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CreditLedgerEntry` (
    `id` VARCHAR(191) NOT NULL,
    `customerId` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `entryType` ENUM('CHARGE', 'PAYMENT', 'REVERSAL', 'ADJUSTMENT') NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `description` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CreditLedgerEntry_customerId_createdAt_idx`(`customerId`, `createdAt`),
    INDEX `CreditLedgerEntry_orderId_idx`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CreditLimitApproval` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `requestedById` VARCHAR(191) NOT NULL,
    `approvedById` VARCHAR(191) NULL,
    `requestedAmount` DECIMAL(12, 2) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `requestReason` TEXT NULL,
    `decisionReason` TEXT NULL,
    `requestedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `decidedAt` DATETIME(3) NULL,

    UNIQUE INDEX `CreditLimitApproval_orderId_key`(`orderId`),
    INDEX `CreditLimitApproval_status_requestedAt_idx`(`status`, `requestedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderParcel` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `parcelNumber` INTEGER NOT NULL,
    `deliveryMethod` ENUM('INDIA_POST', 'APSRTC', 'SHOP_PICKUP') NOT NULL,
    `status` ENUM('PACKED', 'DISPATCHED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELIVERY_FAILED', 'RETURNED', 'CANCELLED') NOT NULL DEFAULT 'PACKED',
    `carrierName` VARCHAR(191) NULL,
    `trackingNumber` VARCHAR(191) NULL,
    `trackingCode` VARCHAR(191) NOT NULL,
    `packedById` VARCHAR(191) NOT NULL,
    `dispatchedById` VARCHAR(191) NULL,
    `deliveredById` VARCHAR(191) NULL,
    `packedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `dispatchedAt` DATETIME(3) NULL,
    `estimatedDelivery` DATETIME(3) NULL,
    `deliveredAt` DATETIME(3) NULL,
    `deliveryNotes` TEXT NULL,
    `failureReason` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `OrderParcel_trackingCode_key`(`trackingCode`),
    INDEX `OrderParcel_orderId_status_idx`(`orderId`, `status`),
    INDEX `OrderParcel_trackingNumber_idx`(`trackingNumber`),
    INDEX `OrderParcel_status_dispatchedAt_idx`(`status`, `dispatchedAt`),
    UNIQUE INDEX `OrderParcel_orderId_parcelNumber_key`(`orderId`, `parcelNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderParcelItem` (
    `id` VARCHAR(191) NOT NULL,
    `parcelId` VARCHAR(191) NOT NULL,
    `orderItemId` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,

    INDEX `OrderParcelItem_orderItemId_idx`(`orderItemId`),
    UNIQUE INDEX `OrderParcelItem_parcelId_orderItemId_key`(`parcelId`, `orderItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderCancellation` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `requestedById` VARCHAR(191) NOT NULL,
    `approvedById` VARCHAR(191) NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED') NOT NULL DEFAULT 'PENDING',
    `reason` TEXT NOT NULL,
    `requestedAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `approvedAmount` DECIMAL(12, 2) NULL,
    `requestedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `approvedAt` DATETIME(3) NULL,
    `rejectedAt` DATETIME(3) NULL,
    `completedAt` DATETIME(3) NULL,

    UNIQUE INDEX `OrderCancellation_orderId_key`(`orderId`),
    INDEX `OrderCancellation_status_requestedAt_idx`(`status`, `requestedAt`),
    INDEX `OrderCancellation_requestedById_requestedAt_idx`(`requestedById`, `requestedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RefundSettlement` (
    `id` VARCHAR(191) NOT NULL,
    `cancellationId` VARCHAR(191) NOT NULL,
    `idempotencyKey` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `method` ENUM('CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'CARD') NOT NULL,
    `reference` VARCHAR(191) NULL,
    `status` ENUM('PENDING', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `executedById` VARCHAR(191) NULL,
    `executedAt` DATETIME(3) NULL,
    `failureReason` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `RefundSettlement_idempotencyKey_key`(`idempotencyKey`),
    INDEX `RefundSettlement_cancellationId_status_idx`(`cancellationId`, `status`),
    INDEX `RefundSettlement_executedById_executedAt_idx`(`executedById`, `executedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BookExchange` (
    `id` VARCHAR(191) NOT NULL,
    `idempotencyKey` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `requestedById` VARCHAR(191) NOT NULL,
    `approvedById` VARCHAR(191) NULL,
    `completedById` VARCHAR(191) NULL,
    `businessUnit` ENUM('SBD', 'SBL', 'GODOWN') NOT NULL DEFAULT 'SBD',
    `status` ENUM('REQUESTED', 'APPROVED', 'REJECTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'REQUESTED',
    `reason` ENUM('WRONG_BOOK', 'WRONG_EDITION', 'SHOP_SIDE_ERROR', 'CUSTOMER_REQUEST', 'OTHER') NOT NULL,
    `reasonDetails` TEXT NULL,
    `totalDifference` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `additionalDue` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `requestedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `approvedAt` DATETIME(3) NULL,
    `completedAt` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BookExchange_idempotencyKey_key`(`idempotencyKey`),
    INDEX `BookExchange_orderId_status_idx`(`orderId`, `status`),
    INDEX `BookExchange_businessUnit_status_requestedAt_idx`(`businessUnit`, `status`, `requestedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExchangeItem` (
    `id` VARCHAR(191) NOT NULL,
    `exchangeId` VARCHAR(191) NOT NULL,
    `originalOrderItemId` VARCHAR(191) NOT NULL,
    `replacementBookId` VARCHAR(191) NOT NULL,
    `returnedQty` INTEGER NOT NULL,
    `replacementQty` INTEGER NOT NULL,
    `originalUnitPrice` DECIMAL(12, 2) NOT NULL,
    `replacementPrice` DECIMAL(12, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ExchangeItem_exchangeId_idx`(`exchangeId`),
    INDEX `ExchangeItem_originalOrderItemId_idx`(`originalOrderItemId`),
    INDEX `ExchangeItem_replacementBookId_idx`(`replacementBookId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExchangeInspection` (
    `id` VARCHAR(191) NOT NULL,
    `exchangeItemId` VARCHAR(191) NOT NULL,
    `inspectedById` VARCHAR(191) NOT NULL,
    `acceptedQty` INTEGER NOT NULL DEFAULT 0,
    `rejectedQty` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('ACCEPTED', 'PARTIALLY_ACCEPTED', 'REJECTED') NOT NULL,
    `conditionNotes` TEXT NULL,
    `inspectedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ExchangeInspection_exchangeItemId_inspectedAt_idx`(`exchangeItemId`, `inspectedAt`),
    INDEX `ExchangeInspection_inspectedById_inspectedAt_idx`(`inspectedById`, `inspectedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NULL,
    `actorName` VARCHAR(191) NOT NULL,
    `actorRole` ENUM('OWNER', 'PARTNER', 'SBD_STAFF') NULL,
    `businessUnit` ENUM('SBD', 'SBL', 'GODOWN') NULL,
    `action` ENUM('CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'VERIFY', 'SETTLE', 'CANCEL', 'DISPATCH', 'DELIVER', 'STOCK_ADJUSTMENT', 'LOGIN', 'LOGOUT', 'PERMISSION_CHANGE') NOT NULL,
    `entityType` ENUM('USER', 'BOOK', 'CUSTOMER', 'ORDER', 'PAYMENT', 'STOCK', 'STOCK_TRANSFER', 'PURCHASE', 'PARCEL', 'EXCHANGE', 'CANCELLATION', 'REFUND', 'CREDIT', 'SETTINGS') NOT NULL,
    `entityId` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `beforeData` JSON NULL,
    `afterData` JSON NULL,
    `ipAddress` VARCHAR(191) NULL,
    `userAgent` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_actorId_createdAt_idx`(`actorId`, `createdAt`),
    INDEX `AuditLog_entityType_entityId_createdAt_idx`(`entityType`, `entityId`, `createdAt`),
    INDEX `AuditLog_businessUnit_createdAt_idx`(`businessUnit`, `createdAt`),
    INDEX `AuditLog_action_createdAt_idx`(`action`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BookPrice` ADD CONSTRAINT `BookPrice_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `WholesalePriceTier` ADD CONSTRAINT `WholesalePriceTier_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Stock` ADD CONSTRAINT `Stock_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransferItem` ADD CONSTRAINT `StockTransferItem_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `StockTransfer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransferItem` ADD CONSTRAINT `StockTransferItem_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransferReceipt` ADD CONSTRAINT `StockTransferReceipt_transferId_fkey` FOREIGN KEY (`transferId`) REFERENCES `StockTransfer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransferReceiptItem` ADD CONSTRAINT `StockTransferReceiptItem_receiptId_fkey` FOREIGN KEY (`receiptId`) REFERENCES `StockTransferReceipt`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockTransferReceiptItem` ADD CONSTRAINT `StockTransferReceiptItem_transferItemId_fkey` FOREIGN KEY (`transferItemId`) REFERENCES `StockTransferItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Purchase` ADD CONSTRAINT `Purchase_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `Supplier`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseItem` ADD CONSTRAINT `PurchaseItem_purchaseId_fkey` FOREIGN KEY (`purchaseId`) REFERENCES `Purchase`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseItem` ADD CONSTRAINT `PurchaseItem_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SalesOrder` ADD CONSTRAINT `SalesOrder_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SalesOrder` ADD CONSTRAINT `SalesOrder_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SalesOrderItem` ADD CONSTRAINT `SalesOrderItem_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `SalesOrder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SalesOrderItem` ADD CONSTRAINT `SalesOrderItem_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockReservation` ADD CONSTRAINT `StockReservation_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `SalesOrder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockReservation` ADD CONSTRAINT `StockReservation_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockReservationItem` ADD CONSTRAINT `StockReservationItem_reservationId_fkey` FOREIGN KEY (`reservationId`) REFERENCES `StockReservation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockReservationItem` ADD CONSTRAINT `StockReservationItem_stockId_fkey` FOREIGN KEY (`stockId`) REFERENCES `Stock`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StockReservationItem` ADD CONSTRAINT `StockReservationItem_orderItemId_fkey` FOREIGN KEY (`orderItemId`) REFERENCES `SalesOrderItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `SalesOrder`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_exchangeId_fkey` FOREIGN KEY (`exchangeId`) REFERENCES `BookExchange`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VerifiedUpiReference` ADD CONSTRAINT `VerifiedUpiReference_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `Payment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PaymentAllocation` ADD CONSTRAINT `PaymentAllocation_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `Payment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PaymentAllocation` ADD CONSTRAINT `PaymentAllocation_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `SalesOrder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CreditLedgerEntry` ADD CONSTRAINT `CreditLedgerEntry_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CreditLedgerEntry` ADD CONSTRAINT `CreditLedgerEntry_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `SalesOrder`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CreditLedgerEntry` ADD CONSTRAINT `CreditLedgerEntry_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CreditLimitApproval` ADD CONSTRAINT `CreditLimitApproval_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `SalesOrder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CreditLimitApproval` ADD CONSTRAINT `CreditLimitApproval_requestedById_fkey` FOREIGN KEY (`requestedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CreditLimitApproval` ADD CONSTRAINT `CreditLimitApproval_approvedById_fkey` FOREIGN KEY (`approvedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderParcel` ADD CONSTRAINT `OrderParcel_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `SalesOrder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderParcelItem` ADD CONSTRAINT `OrderParcelItem_parcelId_fkey` FOREIGN KEY (`parcelId`) REFERENCES `OrderParcel`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderParcelItem` ADD CONSTRAINT `OrderParcelItem_orderItemId_fkey` FOREIGN KEY (`orderItemId`) REFERENCES `SalesOrderItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderCancellation` ADD CONSTRAINT `OrderCancellation_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `SalesOrder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderCancellation` ADD CONSTRAINT `OrderCancellation_requestedById_fkey` FOREIGN KEY (`requestedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderCancellation` ADD CONSTRAINT `OrderCancellation_approvedById_fkey` FOREIGN KEY (`approvedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RefundSettlement` ADD CONSTRAINT `RefundSettlement_cancellationId_fkey` FOREIGN KEY (`cancellationId`) REFERENCES `OrderCancellation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RefundSettlement` ADD CONSTRAINT `RefundSettlement_executedById_fkey` FOREIGN KEY (`executedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookExchange` ADD CONSTRAINT `BookExchange_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `SalesOrder`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookExchange` ADD CONSTRAINT `BookExchange_requestedById_fkey` FOREIGN KEY (`requestedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookExchange` ADD CONSTRAINT `BookExchange_approvedById_fkey` FOREIGN KEY (`approvedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookExchange` ADD CONSTRAINT `BookExchange_completedById_fkey` FOREIGN KEY (`completedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExchangeItem` ADD CONSTRAINT `ExchangeItem_exchangeId_fkey` FOREIGN KEY (`exchangeId`) REFERENCES `BookExchange`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExchangeItem` ADD CONSTRAINT `ExchangeItem_originalOrderItemId_fkey` FOREIGN KEY (`originalOrderItemId`) REFERENCES `SalesOrderItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExchangeItem` ADD CONSTRAINT `ExchangeItem_replacementBookId_fkey` FOREIGN KEY (`replacementBookId`) REFERENCES `Book`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExchangeInspection` ADD CONSTRAINT `ExchangeInspection_exchangeItemId_fkey` FOREIGN KEY (`exchangeItemId`) REFERENCES `ExchangeItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExchangeInspection` ADD CONSTRAINT `ExchangeInspection_inspectedById_fkey` FOREIGN KEY (`inspectedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
