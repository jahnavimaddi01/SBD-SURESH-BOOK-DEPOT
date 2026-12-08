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

    if (!user.canUseSbdPos) {
      return NextResponse.json(
        { message: "You do not have permission to view SBD invoices." },
        { status: 403 }
      );
    }

    const orders = await prisma.salesOrder.findMany({
      where: {
        businessUnit: "SBD",
        status: "CONFIRMED",
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
      include: {
        items: {
          orderBy: { bookTitle: "asc" },
        },
        payments: {
          orderBy: { createdAt: "asc" },
          select: {
            method: true,
            amount: true,
            verificationStatus: true,
            transactionReference: true,
            createdAt: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      invoices: orders.map((order) => ({
        id: order.id,
        invoiceNumber: order.invoiceNumber || order.orderNumber,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        createdAt: order.createdAt,
        subtotal: Number(order.subtotal),
        discountAmount: Number(order.discountAmount),
        totalAmount: Number(order.totalAmount),
        items: order.items.map((item) => ({
          id: item.id,
          bookTitle: item.bookTitle,
          author: item.author,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          totalAmount: Number(item.totalAmount),
        })),
        payments: order.payments.map((payment) => ({
          method: payment.method,
          amount: Number(payment.amount),
          verificationStatus: payment.verificationStatus,
          transactionReference: payment.transactionReference,
          createdAt: payment.createdAt,
        })),
      })),
    });
  } catch (error) {
    console.error("SBD invoice history error:", error);

    return NextResponse.json(
      { message: "Unable to load SBD invoice history." },
      { status: 500 }
    );
  }
}
