
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = {
  params: Promise<{
    paymentId: string;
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
        { message: "Unauthorized." },
        { status: 401 }
      );
    }

    if (user.role === "SBD_STAFF") {
      return NextResponse.json(
        { message: "You cannot manage SBL cheque payments." },
        { status: 403 }
      );
    }

    const { paymentId } = await context.params;

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: {
          id: paymentId,
          businessUnit: "SBL",
        },
        include: {
          allocations: {
            select: {
              orderId: true,
            },
          },
        },
      });

      if (!payment) {
        throw new Error("SBL payment not found.");
      }

      if (payment.method !== "CHEQUE") {
        throw new Error("Only cheque payments can be bounced.");
      }

      if (payment.verificationStatus !== "VERIFIED") {
        throw new Error(
          "Only verified cheques can be marked as bounced."
        );
      }

      if (payment.chequeBouncedAt) {
        throw new Error(
          "This cheque has already been marked as bounced."
        );
      }

      if (!payment.customerId) {
        throw new Error("Payment customer information is missing.");
      }

      const paymentAmount = Number(payment.amount);

      if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        throw new Error("Invalid payment amount.");
      }

      const existingReversal = await tx.creditLedgerEntry.findFirst({
        where: {
          paymentId: payment.id,
          entryType: "REVERSAL",
        },
      });

      if (existingReversal) {
        throw new Error(
          "A reversal already exists for this cheque."
        );
      }

      const bouncedAt = new Date();

      await tx.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          chequeBouncedAt: bouncedAt,
          unallocatedAmount: 0,
        },
      });

      const affectedOrderIds = [
        ...new Set(payment.allocations.map((item) => item.orderId)),
      ];

      const updatedOrders: {
        orderId: string;
        paymentStatus: string;
        outstanding: number;
      }[] = [];

      for (const orderId of affectedOrderIds) {
        const order = await tx.salesOrder.findFirst({
          where: {
            id: orderId,
            businessUnit: "SBL",
          },
          include: {
            paymentAllocations: {
              where: {
                payment: {
                  verificationStatus: "VERIFIED",
                  chequeBouncedAt: null,
                },
              },
            },
          },
        });

        if (!order) {
          continue;
        }

        const validPaidAmount = order.paymentAllocations.reduce(
          (total, allocation) =>
            total + Number(allocation.amount),
          0
        );

        const outstanding = Math.max(
          0,
          Number(order.totalAmount) - validPaidAmount
        );

        let paymentStatus:
          | "PENDING"
          | "PARTIALLY_PAID"
          | "PAID" = "PENDING";

        if (validPaidAmount >= Number(order.totalAmount)) {
          paymentStatus = "PAID";
        } else if (validPaidAmount > 0) {
          paymentStatus = "PARTIALLY_PAID";
        }

        await tx.salesOrder.update({
          where: {
            id: order.id,
          },
          data: {
            paymentStatus,
          },
        });

        updatedOrders.push({
          orderId: order.id,
          paymentStatus,
          outstanding,
        });
      }

      await tx.creditLedgerEntry.create({
        data: {
          customerId: payment.customerId,
          paymentId: payment.id,
          createdById: user.id,
          entryType: "REVERSAL",
          amount: paymentAmount,
          description:
            `Cheque bounced. Payment ${payment.id} reversed. ` +
            `Original payment and allocations retained for audit.`,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorName: user.name,
          action: "UPDATE",
          entityType: "PAYMENT",
          entityId: payment.id,
          afterData: JSON.stringify({
            method: "CHEQUE",
            chequeBouncedAt: bouncedAt.toISOString(),
            reversedAmount: paymentAmount,
            originalAllocationsPreserved: true,
            affectedOrders: updatedOrders,
          }),
        },
      });

      return {
        paymentId: payment.id,
        bouncedAmount: paymentAmount,
        bouncedAt,
        originalAllocationsPreserved: true,
        affectedOrders: updatedOrders,
      };
    });

    return NextResponse.json({
      success: true,
      message:
        "Cheque marked as bounced. Payment reversal recorded and order balances recalculated.",
      data: result,
    });
  } catch (error) {
    console.error("SBL cheque bounce error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to process bounced cheque.";

    return NextResponse.json(
      { message },
      {
        status:
          message === "Unauthorized." ? 401 :
          message.includes("cannot manage") ? 403 :
          message.includes("not found") ? 404 :
          400,
      }
    );
  }
}
