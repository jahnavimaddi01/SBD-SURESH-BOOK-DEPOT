import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { message: "Please log in." },
        { status: 401 }
      );
    }

    if (
      user.role === "PARTNER" ||
      (user.role === "SBD_STAFF" &&
        !user.canVerifySbdPayments &&
        !user.canUseSbdPos)
    ) {
      return NextResponse.json(
        { message: "You do not have permission to view SBD payments." },
        { status: 403 }
      );
    }

    const payments = await prisma.payment.findMany({
      where: {
        businessUnit: "SBD",
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 200,
      include: {
        order: {
          select: {
            invoiceNumber: true,
            orderNumber: true,
            customerName: true,
            customerPhone: true,
            totalAmount: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      payments: payments.map((payment) => ({
        id: payment.id,
        method: payment.method,
        amount: Number(payment.amount),
        unallocatedAmount: Number(payment.unallocatedAmount),
        verificationStatus: payment.verificationStatus,
        transactionReference: payment.transactionReference,
        chequeNumber: payment.chequeNumber,
        chequeDate: payment.chequeDate,
        chequeClearedAt: payment.chequeClearedAt,
        chequeBouncedAt: payment.chequeBouncedAt,
        notes: payment.notes,
        createdAt: payment.createdAt,
        order: payment.order
          ? {
              invoiceNumber: payment.order.invoiceNumber,
              orderNumber: payment.order.orderNumber,
              customerName: payment.order.customerName,
              customerPhone: payment.order.customerPhone,
              totalAmount: Number(payment.order.totalAmount),
              status: payment.order.status,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error("SBD payments API error:", error);

    return NextResponse.json(
      { message: "Unable to load SBD payments." },
      { status: 500 }
    );
  }
}
