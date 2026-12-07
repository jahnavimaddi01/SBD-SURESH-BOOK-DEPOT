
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
        { message: "You cannot cancel SBL orders." },
        { status: 403 }
      );
    }

    const { orderId } = await context.params;
    const body = await request.json().catch(() => ({}));

    const reason =
      typeof body.reason === "string"
        ? body.reason.trim()
        : "";

    if (!reason) {
      return NextResponse.json(
        { message: "Cancellation reason is required." },
        { status: 400 }
      );
    }

    if (reason.length > 500) {
      return NextResponse.json(
        { message: "Reason cannot exceed 500 characters." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.salesOrder.findFirst({
        where: {
          id: orderId,
          businessUnit: "SBL",
        },
        include: {
          paymentAllocations: {
            include: {
              payment: true,
            },
          },
        },
      });

      if (!order) {
        throw new Error("SBL order not found.");
      }

      if (order.status !== "DRAFT") {
        throw new Error(
          "Only draft orders can be cancelled through this endpoint."
        );
      }

      const verifiedAllocations =
        order.paymentAllocations.filter(
          (allocation) =>
            allocation.payment.verificationStatus === "VERIFIED" &&
            allocation.payment.chequeBouncedAt === null
        );

      if (verifiedAllocations.length > 0) {
        throw new Error(
          "This draft has verified payment allocations. Payment settlement must be reviewed before cancellation."
        );
      }

      const existingCharge =
        await tx.creditLedgerEntry.findFirst({
          where: {
            orderId: order.id,
            entryType: "CHARGE",
          },
        });

      if (existingCharge) {
        throw new Error(
          "A ledger charge exists for this order. It requires an audited cancellation adjustment."
        );
      }

      const updatedOrder = await tx.salesOrder.update({
        where: {
          id: order.id,
        },
        data: {
          status: "CANCELLED",
          notes: [
            order.notes,
            `Cancellation reason: ${reason}`,
          ]
            .filter(Boolean)
            .join("\n"),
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
          description: `Cancelled draft SBL order ${order.orderNumber}. Reason: ${reason}`,
          afterData: {
            previousStatus: order.status,
            status: "CANCELLED",
            reason,
          },
        },
      });

      return {
        id: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        status: updatedOrder.status,
      };
    });

    return NextResponse.json({
      success: true,
      message: "Draft order cancelled successfully.",
      data: result,
    });
  } catch (error) {
    console.error("SBL order cancellation error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to cancel order.",
      },
      { status: 400 }
    );
  }
}
