
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = {
  params: Promise<{
    orderId: string;
  }>;
};

export async function GET(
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
        { message: "You cannot access SBL wholesale orders." },
        { status: 403 }
      );
    }

    const { orderId } = await context.params;

    const order = await prisma.salesOrder.findFirst({
      where: {
        id: orderId,
        businessUnit: "SBL",
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            billingAddress: true,
            gstin: true,
            creditLimit: true,
          },
        },
        items: {
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                publisher: true,
                edition: true,
                isbn: true,
              },
            },
          },
        },
        paymentAllocations: {
          include: {
            payment: {
              select: {
                id: true,
                method: true,
                amount: true,
                verificationStatus: true,
                transactionReference: true,
                chequeNumber: true,
                chequeClearedAt: true,
                chequeBouncedAt: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { message: "SBL order not found." },
        { status: 404 }
      );
    }

    const totalAmount = Number(order.totalAmount);

    const validAllocations = order.paymentAllocations.filter(
      (allocation) =>
        allocation.payment.verificationStatus === "VERIFIED" &&
        allocation.payment.chequeBouncedAt === null
    );

    const paidAmount = validAllocations.reduce(
      (sum, allocation) => sum + Number(allocation.amount),
      0
    );

    const outstanding = Math.max(
      0,
      totalAmount - paidAmount
    );

    return NextResponse.json({
      success: true,
      data: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        channel: order.channel,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        notes: order.notes,
        subtotal: Number(order.subtotal),
        taxAmount: Number(order.taxAmount),
        totalAmount,
        paidAmount,
        outstanding,

        customer: order.customer
          ? {
              ...order.customer,
              creditLimit: Number(order.customer.creditLimit),
            }
          : null,

        items: order.items.map((item) => ({
          id: item.id,
          bookId: item.bookId,
          title: item.book.title,
          author: item.book.author,
          publisher: item.book.publisher,
          edition: item.book.edition,
          isbn: item.book.isbn,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          lineTotal:
            Number(item.taxableAmount) +
            Number(item.cgstAmount) +
            Number(item.sgstAmount) +
            Number(item.igstAmount),
        })),

        payments: validAllocations.map((allocation) => ({
          paymentId: allocation.payment.id,
          method: allocation.payment.method,
          allocatedAmount: Number(allocation.amount),
          paymentAmount: Number(allocation.payment.amount),
          transactionReference:
            allocation.payment.transactionReference,
          chequeNumber: allocation.payment.chequeNumber,
          chequeClearedAt: allocation.payment.chequeClearedAt,
          paymentDate: allocation.payment.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error("SBL order details error:", error);

    return NextResponse.json(
      { message: "Unable to load order details." },
      { status: 500 }
    );
  }
}
