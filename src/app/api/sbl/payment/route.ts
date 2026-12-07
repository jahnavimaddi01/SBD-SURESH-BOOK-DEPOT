
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

const PAYMENT_METHODS = [
  "CASH",
  "UPI",
  "BANK_TRANSFER",
  "CHEQUE",
  "CARD",
] as const;

export async function GET() {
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
        { message: "Access denied." },
        { status: 403 }
      );
    }

    const [payments, customers] = await Promise.all([
      prisma.payment.findMany({
        where: {
          businessUnit: "SBL",
        },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
          order: {
            select: {
              id: true,
              orderNumber: true,
              totalAmount: true,
            },
          },
          allocations: {
            include: {
              order: {
                select: {
                  orderNumber: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),

      prisma.customer.findMany({
        where: {
          businessUnit: "SBL",
          type: "WHOLESALE",
        },
        include: {
          orders: {
            where: {
              businessUnit: "SBL",
              status: {
                notIn: ["DRAFT", "CANCELLED"],
              },
            },
            include: {
              paymentAllocations: {
                include: {
                  payment: {
                    select: {
                      verificationStatus: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: {
          name: "asc",
        },
      }),
    ]);

    const customerBalances = customers.map((customer) => {
      let totalOrderAmount = 0;
      let totalPaid = 0;

      for (const order of customer.orders) {
        const orderAmount = Number(order.totalAmount);
        totalOrderAmount += orderAmount;

        for (const allocation of order.paymentAllocations) {
          if (allocation.payment.verificationStatus === "VERIFIED") {
            totalPaid += Number(allocation.amount);
          }
        }
      }

      return {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        creditLimit: Number(customer.creditLimit),
        totalOrderAmount,
        totalPaid,
        outstanding: Math.max(0, totalOrderAmount - totalPaid),
      };
    });

    return NextResponse.json({
      success: true,
      payments,
      customers: customerBalances,
    });
  } catch (error) {
    console.error("SBL payments GET error:", error);

    return NextResponse.json(
      { message: "Unable to load SBL payments." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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
        { message: "You cannot record SBL payments." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const customerId =
      typeof body.customerId === "string"
        ? body.customerId.trim()
        : "";

    const orderId =
      typeof body.orderId === "string" && body.orderId.trim()
        ? body.orderId.trim()
        : null;

    const method =
      typeof body.method === "string"
        ? body.method
        : "";

    const amount = Number(body.amount);

    const transactionReference =
      typeof body.transactionReference === "string"
        ? body.transactionReference.trim() || null
        : null;

    const chequeNumber =
      typeof body.chequeNumber === "string"
        ? body.chequeNumber.trim() || null
        : null;

    const chequeDate =
      typeof body.chequeDate === "string" && body.chequeDate
        ? new Date(body.chequeDate)
        : null;

    const notes =
      typeof body.notes === "string"
        ? body.notes.trim() || null
        : null;

    if (!customerId) {
      return NextResponse.json(
        { message: "Select a wholesale customer." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > 100000000
    ) {
      return NextResponse.json(
        { message: "Enter a valid payment amount." },
        { status: 400 }
      );
    }

    if (
      !PAYMENT_METHODS.includes(
        method as (typeof PAYMENT_METHODS)[number]
      )
    ) {
      return NextResponse.json(
        { message: "Invalid payment method." },
        { status: 400 }
      );
    }

    if (method === "CHEQUE" && !chequeNumber) {
      return NextResponse.json(
        { message: "Enter the cheque number." },
        { status: 400 }
      );
    }

    if (
      chequeDate &&
      (Number.isNaN(chequeDate.getTime()) ||
        chequeDate.getTime() > Date.now() + 86400000)
    ) {
      return NextResponse.json(
        { message: "Enter a valid cheque date." },
        { status: 400 }
      );
    }

    if (
      method === "UPI" &&
      !transactionReference
    ) {
      return NextResponse.json(
        { message: "Enter the UPI transaction reference." },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        businessUnit: "SBL",
        type: "WHOLESALE",
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!customer) {
      return NextResponse.json(
        { message: "SBL wholesale customer not found." },
        { status: 404 }
      );
    }

    if (orderId) {
      const order = await prisma.salesOrder.findFirst({
        where: {
          id: orderId,
          businessUnit: "SBL",
          customerId,
          status: {
            notIn: ["DRAFT", "CANCELLED"],
          },
        },
        select: {
          id: true,
          orderNumber: true,
        },
      });

      if (!order) {
        return NextResponse.json(
          {
            message:
              "The selected order does not belong to this SBL customer.",
          },
          { status: 400 }
        );
      }
    }

    const payment = await prisma.$transaction(async (tx) => {
      const createdPayment = await tx.payment.create({
        data: {
          idempotencyKey: randomUUID(),
          businessUnit: "SBL",
          customerId,
          orderId,
          method: method as (typeof PAYMENT_METHODS)[number],
          amount,
          verificationStatus: "PENDING",
          transactionReference,
          chequeNumber,
          chequeDate,
          notes,
        },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
          order: {
            select: {
              id: true,
              orderNumber: true,
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
          businessUnit: "SBL",
          action: "CREATE",
          entityType: "PAYMENT",
          entityId: createdPayment.id,
          description: `SBL payment recorded for ${customer.name}. Amount: ${amount}. Method: ${method}. Verification pending.`,
          afterData: {
            customerId,
            orderId,
            amount,
            method,
            verificationStatus: "PENDING",
            chequeNumber,
            transactionReference,
          },
        },
      });

      return createdPayment;
    });

    return NextResponse.json(
      {
        success: true,
        message:
          "Payment recorded. It must be verified before it is allocated.",
        payment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("SBL payments POST error:", error);

    return NextResponse.json(
      { message: "Unable to record SBL payment." },
      { status: 500 }
    );
  }
}
