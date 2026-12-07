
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
        { message: "You cannot clear SBL cheques." },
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
      });

      if (!payment) {
        throw new Error("SBL payment not found.");
      }

      if (payment.method !== "CHEQUE") {
        throw new Error("This payment is not a cheque.");
      }

      if (payment.verificationStatus !== "PENDING") {
        throw new Error(
          "Only pending cheque payments can be cleared."
        );
      }

      if (payment.chequeBouncedAt) {
        throw new Error("A bounced cheque cannot be cleared.");
      }

      if (payment.chequeClearedAt) {
        throw new Error("This cheque has already been cleared.");
      }

      const clearedAt = new Date();

      const updatedPayment = await tx.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          chequeClearedAt: clearedAt,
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
            chequeClearedAt: clearedAt.toISOString(),
            verificationStatus: payment.verificationStatus,
            verified: false,
            message:
              "Cheque cleared. Payment still requires separate verification.",
          }),
        },
      });

      return {
        paymentId: updatedPayment.id,
        chequeClearedAt: clearedAt,
        verificationStatus: updatedPayment.verificationStatus,
      };
    });

    return NextResponse.json({
      success: true,
      message:
        "Cheque marked as cleared. Verify the payment separately to allocate it.",
      data: result,
    });
  } catch (error) {
    console.error("SBL cheque clearing error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to clear cheque.";

    return NextResponse.json(
      { message },
      {
        status:
          message === "Unauthorized." ? 401 :
          message.includes("cannot clear") ? 403 :
          message.includes("not found") ? 404 :
          400,
      }
    );
  }
}
