
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = {
  params: Promise<{
    orderId: string;
  }>;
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
        { message: "You cannot confirm SBL wholesale orders." },
        { status: 403 }
      );
    }

    const { orderId } = await context.params;

    const result = await prisma.$transaction(
      async (tx) => {
        const order = await tx.salesOrder.findFirst({
          where: {
            id: orderId,
            businessUnit: "SBL",
          },
          include: {
            customer: true,
            items: {
              include: {
                book: {
                  select: {
                    id: true,
                    title: true,
                    status: true,
                  },
                },
              },
            },
          },
        });

        if (!order) {
          throw new Error("SBL order not found.");
        }

        if (order.status !== "DRAFT") {
          throw new Error("Only draft orders can be confirmed.");
        }

        if (!order.customerId || !order.customer) {
          throw new Error("Valid wholesale customer is required.");
        }

        if (
          order.customer.businessUnit !== "SBL" ||
          order.customer.type !== "WHOLESALE"
        ) {
          throw new Error("Invalid SBL wholesale customer.");
        }

        if (order.items.length === 0) {
          throw new Error("Order has no book items.");
        }

        const customerId = order.customerId;
        const totalAmount = Number(order.totalAmount);

        if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
          throw new Error("Invalid order total.");
        }

        // Calculate the customer's existing ledger balance.
        const ledgerEntries = await tx.creditLedgerEntry.findMany({
          where: {
            customerId,
          },
          select: {
            entryType: true,
            amount: true,
          },
        });

        let currentBalance = 0;

        for (const entry of ledgerEntries) {
          const amount = Number(entry.amount);

          if (
            entry.entryType === "CHARGE" ||
            entry.entryType === "REVERSAL"
          ) {
            currentBalance += amount;
          } else if (entry.entryType === "PAYMENT") {
            currentBalance -= amount;
          }
        }

        // Check the credit limit before confirming.
        // Payments already recorded in the ledger are included
        // in currentBalance, so do not subtract them again.
        const creditLimit = Number(order.customer.creditLimit);
        const projectedBalance = currentBalance + totalAmount;

        if (projectedBalance > creditLimit) {
          throw new Error(
            `Credit limit exceeded. Current ledger balance: ₹${currentBalance.toFixed(
              2
            )}. Order total: ₹${totalAmount.toFixed(
              2
            )}. Credit limit: ₹${creditLimit.toFixed(
              2
            )}. Owner approval is required.`
          );
        }

        // Combine duplicate book entries.
        const quantities = new Map<string, number>();

        for (const item of order.items) {
          if (item.book.status !== "ACTIVE") {
            throw new Error(
              `Book "${item.book.title}" is inactive.`
            );
          }

          quantities.set(
            item.bookId,
            (quantities.get(item.bookId) || 0) + item.quantity
          );
        }

        const reservedBooks: {
          bookId: string;
          title: string;
          quantity: number;
        }[] = [];

        // Check and reserve SBL stock.
        for (const [bookId, quantity] of quantities.entries()) {
          const stock = await tx.stock.findUnique({
            where: {
              bookId_location: {
                bookId,
                location: "SBL",
              },
            },
          });

          const available = stock
            ? stock.quantity -
              stock.reservedQty -
              stock.packedPendingDispatchQty
            : 0;

          const book = order.items.find(
            (item) => item.bookId === bookId
          )?.book;

          if (!stock || available < quantity) {
            throw new Error(
              `Insufficient SBL stock for "${book?.title || bookId}". Available: ${Math.max(
                0,
                available
              )}, required: ${quantity}.`
            );
          }

          const updatedStock = await tx.stock.updateMany({
            where: {
              id: stock.id,
              quantity: stock.quantity,
              reservedQty: stock.reservedQty,
              packedPendingDispatchQty:
                stock.packedPendingDispatchQty,
            },
            data: {
              reservedQty: {
                increment: quantity,
              },
            },
          });

          if (updatedStock.count !== 1) {
            throw new Error(
              `Stock changed for "${book?.title || bookId}". Please retry.`
            );
          }

          reservedBooks.push({
            bookId,
            title: book?.title || "",
            quantity,
          });
        }

        // Find verified customer advances, oldest first.
        const advancePayments = await tx.payment.findMany({
          where: {
            businessUnit: "SBL",
            customerId,
            verificationStatus: "VERIFIED",
            chequeBouncedAt: null,
            unallocatedAmount: {
              gt: 0,
            },
          },
          orderBy: [
            { verifiedAt: "asc" },
            { createdAt: "asc" },
          ],
        });

        // Existing order allocations are not needed for a draft
        // order. Apply available advances to this order.
        let remainingAmount = totalAmount;

        const advanceAllocations: {
          paymentId: string;
          amount: number;
        }[] = [];

        for (const payment of advancePayments) {
          if (remainingAmount <= 0) {
            break;
          }

          const availableAdvance = Number(
            payment.unallocatedAmount
          );

          if (availableAdvance <= 0) {
            continue;
          }

          const allocatedAmount = Math.min(
            availableAdvance,
            remainingAmount
          );

          await tx.paymentAllocation.create({
            data: {
              paymentId: payment.id,
              orderId: order.id,
              amount: allocatedAmount,
            },
          });

          await tx.payment.update({
            where: {
              id: payment.id,
            },
            data: {
              unallocatedAmount: {
                decrement: allocatedAmount,
              },
            },
          });

          advanceAllocations.push({
            paymentId: payment.id,
            amount: allocatedAmount,
          });

          remainingAmount = Number(
            (remainingAmount - allocatedAmount).toFixed(2)
          );
        }

        // Record the full order charge. Verified payments have
        // already been recorded separately in the payment ledger.
        const existingCharge =
          await tx.creditLedgerEntry.findFirst({
            where: {
              orderId: order.id,
              entryType: "CHARGE",
            },
          });

        if (existingCharge) {
          throw new Error(
            "A credit charge already exists for this order."
          );
        }

        await tx.creditLedgerEntry.create({
          data: {
            customerId,
            orderId: order.id,
            createdById: user.id,
            entryType: "CHARGE",
            amount: totalAmount,
            description:
              `Full order charge for confirmed SBL order ${order.orderNumber}.`,
          },
        });

        const paymentStatus =
          remainingAmount <= 0
            ? "PAID"
            : remainingAmount < totalAmount
              ? "PARTIALLY_PAID"
              : "PENDING";

        const updatedOrder = await tx.salesOrder.update({
          where: {
            id: order.id,
          },
          data: {
            status: "CONFIRMED",
            paymentStatus,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorName: user.name,
            actorRole: user.role,
            businessUnit: "SBL",
            action: "UPDATE",
            entityType: "ORDER",
            entityId: order.id,
            description:
              `Confirmed SBL wholesale order ${order.orderNumber}`,
            afterData: {
              status: "CONFIRMED",
              totalAmount,
              advanceAllocations,
              advanceApplied: totalAmount - remainingAmount,
              outstanding: remainingAmount,
              creditLimit,
              projectedBalance,
              reservedBooks,
            },
          },
        });

        return {
          orderId: updatedOrder.id,
          orderNumber: updatedOrder.orderNumber,
          status: updatedOrder.status,
          paymentStatus: updatedOrder.paymentStatus,
          totalAmount,
          advanceApplied: totalAmount - remainingAmount,
          outstanding: remainingAmount,
          advanceAllocations,
          reservedBooks,
        };
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json({
      success: true,
      message: "SBL wholesale order confirmed successfully.",
      data: result,
    });
  } catch (error) {
    console.error("SBL order confirmation error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to confirm SBL order.";

    return NextResponse.json(
      { message },
      { status: 400 }
    );
  }
}
