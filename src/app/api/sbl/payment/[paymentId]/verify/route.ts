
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
        { message: "You cannot verify SBL payments." },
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
          customer: true,
        },
      });

      if (!payment) {
        throw new Error("SBL payment not found.");
      }

      if (payment.verificationStatus !== "PENDING") {
        throw new Error("This payment has already been processed.");
      }

      if (!payment.customerId || !payment.customer) {
        throw new Error("Payment customer information is missing.");
      }

      if (
        payment.method === "CHEQUE" &&
        !payment.chequeClearedAt
      ) {
        throw new Error("Clear the cheque before verifying payment.");
      }

      const paymentAmount = Number(payment.amount);

      if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        throw new Error("Invalid payment amount.");
      }

      const orders = await tx.salesOrder.findMany({
        where: {
          businessUnit: "SBL",
          customerId: payment.customerId,
          status: {
            notIn: ["DRAFT", "CANCELLED"],
          },
          ...(payment.orderId
            ? { id: payment.orderId }
            : {}),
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
        orderBy: {
          createdAt: "asc",
        },
      });

      let remainingAmount = paymentAmount;

      const allocations: {
        orderId: string;
        orderNumber: string;
        amount: number;
      }[] = [];

      for (const order of orders) {
        if (remainingAmount <= 0) {
          break;
        }

        const alreadyPaid = order.paymentAllocations.reduce(
          (total, allocation) =>
            total + Number(allocation.amount),
          0
        );

        const outstanding = Math.max(
          0,
          Number(order.totalAmount) - alreadyPaid
        );

        if (outstanding <= 0) {
          continue;
        }

        const allocatedAmount = Math.min(
          remainingAmount,
          outstanding
        );

        if (allocatedAmount <= 0) {
          continue;
        }

        await tx.paymentAllocation.create({
          data: {
            paymentId: payment.id,
            orderId: order.id,
            amount: allocatedAmount,
          },
        });

        const newPaidAmount = alreadyPaid + allocatedAmount;

        let paymentStatus:
          | "PENDING"
          | "PARTIALLY_PAID"
          | "PAID" = "PARTIALLY_PAID";

        if (newPaidAmount >= Number(order.totalAmount)) {
          paymentStatus = "PAID";
        } else if (newPaidAmount <= 0) {
          paymentStatus = "PENDING";
        }

        await tx.salesOrder.update({
          where: {
            id: order.id,
          },
          data: {
            paymentStatus,
          },
        });

        allocations.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          amount: allocatedAmount,
        });

        remainingAmount -= allocatedAmount;
      }

      await tx.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          verificationStatus: "VERIFIED",
          verifiedById: user.id,
          verifiedAt: new Date(),
          unallocatedAmount: remainingAmount,
        },
      });

      await tx.creditLedgerEntry.create({
        data: {
          customerId: payment.customerId,
          paymentId: payment.id,
          createdById: user.id,
          entryType: "PAYMENT",
          amount: paymentAmount,
          description:
            `Verified ${payment.method} payment. ` +
            `Allocated: ${paymentAmount - remainingAmount}. ` +
            `Advance credit: ${remainingAmount}.`,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorName: user.name,
          action: "VERIFY",
          entityType: "PAYMENT",
          entityId: payment.id,
          afterData: JSON.stringify({
            verificationStatus: "VERIFIED",
            amount: paymentAmount,
            allocations,
            unallocatedAmount: remainingAmount,
          }),
        },
      });

      return {
        paymentId: payment.id,
        verifiedAmount: paymentAmount,
        allocatedAmount: paymentAmount - remainingAmount,
        unallocatedAmount: remainingAmount,
        allocations,
      };
    });

    return NextResponse.json({
      success: true,
      message: "Payment verified and allocated successfully.",
      data: result,
    });
  } catch (error) {
    console.error("SBL payment verification error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to verify payment.";

    return NextResponse.json(
      { message },
      {
        status:
          message === "Unauthorized." ? 401 :
          message.includes("cannot verify") ? 403 :
          message.includes("not found") ? 404 :
          400,
      }
    );
  }
}
