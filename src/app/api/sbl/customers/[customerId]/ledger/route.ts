
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = {
  params: Promise<{
    customerId: string;
  }>;
};

export async function GET(
  request: Request,
  { params }: RouteContext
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
        { message: "You cannot access SBL customer ledgers." },
        { status: 403 }
      );
    }

    const { customerId } = await params;

    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        businessUnit: "SBL",
        type: "WHOLESALE",
      },
      select: {
        id: true,
        name: true,
        phone: true,
        creditLimit: true,
      },
    });

    if (!customer) {
      return NextResponse.json(
        { message: "SBL wholesale customer not found." },
        { status: 404 }
      );
    }

    const entries = await prisma.creditLedgerEntry.findMany({
      where: {
        customerId,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            totalAmount: true,
            paymentStatus: true,
          },
        },
      },
    });

    const orders = await prisma.salesOrder.findMany({
      where: {
        customerId,
        businessUnit: "SBL",
        status: {
          notIn: ["DRAFT", "CANCELLED"],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        orderNumber: true,
        totalAmount: true,
        paymentStatus: true,
        createdAt: true,
        paymentAllocations: {
          where: {
            payment: {
              verificationStatus: "VERIFIED",
            },
          },
          select: {
            amount: true,
          },
        },
      },
    });

    const ledger = entries.map((entry) => ({
      id: entry.id,
      entryType: entry.entryType,
      amount: Number(entry.amount),
      description: entry.description,
      createdAt: entry.createdAt,
      order: entry.order
        ? {
            id: entry.order.id,
            orderNumber: entry.order.orderNumber,
            totalAmount: Number(entry.order.totalAmount),
            paymentStatus: entry.order.paymentStatus,
          }
        : null,
    }));

    const orderSummary = orders.map((order) => {
      const totalPaid = order.paymentAllocations.reduce(
        (sum, allocation) => sum + Number(allocation.amount),
        0
      );

      const totalAmount = Number(order.totalAmount);

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        orderAmount: totalAmount,
        paidAmount: totalPaid,
        outstanding: Math.max(0, totalAmount - totalPaid),
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
      };
    });

    const orderOutstanding = orderSummary.reduce(
      (sum, order) => sum + order.outstanding,
      0
    );

    const ledgerDebit = ledger
      .filter(
        (entry) =>
          entry.entryType === "CHARGE" ||
          entry.entryType === "REVERSAL"
      )
      .reduce((sum, entry) => sum + entry.amount, 0);

    const ledgerCredit = ledger
      .filter((entry) => entry.entryType === "PAYMENT")
      .reduce((sum, entry) => sum + entry.amount, 0);

    return NextResponse.json({
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        creditLimit: Number(customer.creditLimit),
      },
      ledger,
      orders: orderSummary,
      summary: {
        ledgerDebit,
        ledgerCredit,
        ledgerBalance: ledgerDebit - ledgerCredit,
        orderOutstanding,
        ledgerNeedsReconciliation:
          Math.abs(ledgerDebit - ledgerCredit - orderOutstanding) > 0.01,
      },
    });
  } catch (error) {
    console.error("SBL customer ledger error:", error);

    return NextResponse.json(
      { message: "Unable to load customer ledger." },
      { status: 500 }
    );
  }
}
