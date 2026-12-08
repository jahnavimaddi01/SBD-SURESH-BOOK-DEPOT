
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

    // Receiving SBL → SBD stock affects both businesses.
    // Only the owner can confirm physical receipt.
    if (user.role !== "OWNER") {
      return NextResponse.json(
        {
          message: "Only the owner can receive SBL to SBD transfers.",
        },
        { status: 403 }
      );
    }

    const { transferId } = await context.params;
    const body = await request.json();

    const notes =
      typeof body.notes === "string"
        ? body.notes.trim()
        : "";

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
        receivedQty < 0 ||
        receivedQty > 100000 ||
        !Number.isSafeInteger(discrepancyQty) ||
        discrepancyQty < 0 ||
        discrepancyQty > 100000 ||
        receivedQty + discrepancyQty <= 0
      ) {
        return NextResponse.json(
          {
            message:
              "Enter valid received and discrepancy quantities. At least one must be greater than zero.",
          },
          { status: 400 }
        );
      }

      if (quantities.has(transferItemId)) {
        return NextResponse.json(
          {
            message: "Do not add the same transfer item twice.",
          },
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

        // Only this business flow is permitted.
        if (
          transfer.source !== "SBL" ||
          transfer.destination !== "SBD"
        ) {
          throw new Error(
            "Only SBL to SBD stock transfers can be received here."
          );
        }

        if (transfer.status === "CANCELLED") {
          throw new Error("This transfer has been cancelled.");
        }

        if (transfer.status === "RECEIVED") {
          throw new Error(
            "This transfer is already fully received."
          );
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

          if (
            quantitiesForItem.receivedQty +
              quantitiesForItem.discrepancyQty >
            remaining
          ) {
            throw new Error(
              `Received and discrepancy quantities exceed the remaining quantity. Remaining: ${remaining}.`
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
          const {
            transferItem,
            receivedQty,
            discrepancyQty,
          } = item;

          // Add only books physically received.
          // Never add discrepancy quantities to SBD stock.
          if (receivedQty > 0) {
            await tx.stock.upsert({
              where: {
                bookId_location: {
                  bookId: transferItem.bookId,
                  location: "SBD",
                },
              },
              create: {
                bookId: transferItem.bookId,
                location: "SBD",
                quantity: receivedQty,
              },
              update: {
                quantity: {
                  increment: receivedQty,
                },
              },
            });

            await tx.stockMovement.create({
              data: {
                bookId: transferItem.bookId,
                movementType: "TRANSFER",
                destination: "SBD",
                quantity: receivedQty,
                referenceType: "STOCK_TRANSFER_RECEIPT",
                referenceId: receipt.id,
                reason: `Physical receipt for ${transfer.transferNumber}`,
                performedById: user.id,
              },
            });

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
          }

          // Record both physical quantity and discrepancy.
          await tx.stockTransferReceiptItem.create({
            data: {
              receiptId: receipt.id,
              transferItemId: transferItem.id,
              receivedQty,
              discrepancyQty,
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
            businessUnit: "SBD",
            action: "UPDATE",
            entityType: "STOCK_TRANSFER",
            entityId: transfer.id,
            description:
              `Transfer ${transfer.transferNumber}: SBL to SBD physical receipt recorded.`,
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
