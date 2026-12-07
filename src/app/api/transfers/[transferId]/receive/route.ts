
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = {
  params: Promise<{ transferId: string }>;
};

export async function POST(
  request: Request,
  context: RouteContext
) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { message: "Please log in." },
        { status: 401 }
      );
    }

    if (user.role === "SBD_STAFF") {
      return NextResponse.json(
        { message: "You cannot receive stock transfers." },
        { status: 403 }
      );
    }

    const { transferId } = await context.params;
    const body = await request.json();

    const notes =
      typeof body.notes === "string" ? body.notes.trim() : "";

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { message: "Add at least one received book." },
        { status: 400 }
      );
    }

    if (body.items.length > 100) {
      return NextResponse.json(
        { message: "Too many receipt entries." },
        { status: 400 }
      );
    }

    const quantities = new Map<
      string,
      { receivedQty: number; discrepancyQty: number }
    >();

    for (const item of body.items) {
      const transferItemId =
        typeof item.transferItemId === "string"
          ? item.transferItemId.trim()
          : "";

      const receivedQty = Number(item.receivedQty);
      const discrepancyQty = Number(item.discrepancyQty ?? 0);

      if (
        !transferItemId ||
        !Number.isSafeInteger(receivedQty) ||
        receivedQty <= 0 ||
        receivedQty > 100000 ||
        !Number.isSafeInteger(discrepancyQty) ||
        discrepancyQty < 0 ||
        discrepancyQty > 100000
      ) {
        return NextResponse.json(
          { message: "Enter valid received and discrepancy quantities." },
          { status: 400 }
        );
      }

      if (quantities.has(transferItemId)) {
        return NextResponse.json(
          { message: "Do not add the same transfer item twice." },
          { status: 400 }
        );
      }

      quantities.set(transferItemId, {
        receivedQty,
        discrepancyQty,
      });
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const transfer = await tx.stockTransfer.findUnique({
          where: { id: transferId },
          include: {
            items: true,
          },
        });

        if (!transfer) {
          throw new Error("Stock transfer not found.");
        }

        if (transfer.status === "CANCELLED") {
          throw new Error("This transfer has been cancelled.");
        }

        if (transfer.status === "RECEIVED") {
          throw new Error("This transfer is already fully received.");
        }

        // A partner can receive only transfers that do not involve SBD.
        if (
          user.role === "PARTNER" &&
          (transfer.source === "SBD" ||
            transfer.destination === "SBD")
        ) {
          throw new Error("Partner cannot access SBD transfers.");
        }

        const transferItems = [];

        for (const [transferItemId, quantitiesForItem] of quantities) {
          const transferItem = transfer.items.find(
            (item) => item.id === transferItemId
          );

          if (!transferItem) {
            throw new Error(
              "A selected book does not belong to this transfer."
            );
          }

          const remaining =
            transferItem.sentQty - transferItem.receivedQty;

          if (quantitiesForItem.receivedQty > remaining) {
            throw new Error(
              `Received quantity exceeds the remaining quantity for a book. Remaining: ${remaining}.`
            );
          }

          if (
            quantitiesForItem.discrepancyQty >
            remaining - quantitiesForItem.receivedQty
          ) {
            throw new Error(
              "Discrepancy quantity cannot exceed the outstanding quantity."
            );
          }

          transferItems.push({
            transferItem,
            ...quantitiesForItem,
          });
        }

        const receipt = await tx.stockTransferReceipt.create({
          data: {
            transferId: transfer.id,
            receivedById: user.id,
            notes: notes || null,
          },
        });

        for (const item of transferItems) {
          const { transferItem, receivedQty, discrepancyQty } = item;

          // Add only the physically received quantity.
          await tx.stock.upsert({
            where: {
              bookId_location: {
                bookId: transferItem.bookId,
                location: transfer.destination,
              },
            },
            create: {
              bookId: transferItem.bookId,
              location: transfer.destination,
              quantity: receivedQty,
            },
            update: {
              quantity: {
                increment: receivedQty,
              },
            },
          });

          // Update cumulative received quantity.
          await tx.stockTransferItem.update({
            where: {
              id: transferItem.id,
            },
            data: {
              receivedQty: {
                increment: receivedQty,
              },
            },
          });

          await tx.stockTransferReceiptItem.create({
            data: {
              receiptId: receipt.id,
              transferItemId: transferItem.id,
              receivedQty,
              discrepancyQty,
            },
          });

          // Record the physical receipt in the stock ledger.
          await tx.stockMovement.create({
            data: {
              bookId: transferItem.bookId,
              movementType: "TRANSFER",
              destination: transfer.destination,
              quantity: receivedQty,
              referenceType: "STOCK_TRANSFER_RECEIPT",
              referenceId: receipt.id,
              reason: `Physical receipt for ${transfer.transferNumber}`,
              performedById: user.id,
            },
          });
        }

        const updatedItems = await tx.stockTransferItem.findMany({
          where: {
            transferId: transfer.id,
          },
        });

        const fullyReceived = updatedItems.every(
          (item) => item.receivedQty === item.sentQty
        );

        const partiallyReceived = updatedItems.some(
          (item) => item.receivedQty > 0
        );

        const newStatus = fullyReceived
          ? "RECEIVED"
          : partiallyReceived
            ? "PARTIALLY_RECEIVED"
            : "IN_TRANSIT";

        const updatedTransfer = await tx.stockTransfer.update({
          where: {
            id: transfer.id,
          },
          data: {
            status: newStatus,
          },
          include: {
            items: {
              include: {
                book: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
              },
            },
            receipts: {
              include: {
                items: true,
              },
            },
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorName: user.name,
            actorRole: user.role,
            businessUnit: transfer.destination,
            action: "UPDATE",
            entityType: "STOCK_TRANSFER",
            entityId: transfer.id,
            description:
              `Transfer ${transfer.transferNumber}: physical stock receipt recorded.`,
            afterData: {
              receiptId: receipt.id,
              status: newStatus,
              items: transferItems.map((item) => ({
                transferItemId: item.transferItem.id,
                receivedQty: item.receivedQty,
                discrepancyQty: item.discrepancyQty,
              })),
            },
          },
        });

        return {
          receipt,
          transfer: updatedTransfer,
        };
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json({
      success: true,
      message: "Physical stock receipt recorded successfully.",
      ...result,
    });
  } catch (error) {
    console.error("Transfer receiving error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to receive stock.",
      },
      { status: 400 }
    );
  }
}
