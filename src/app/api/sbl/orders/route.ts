
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type OrderItemInput = {
  bookId: string;
  quantity: number;
};

function getFinancialYear(date: Date) {
  const year =
    date.getMonth() >= 3
      ? date.getFullYear()
      : date.getFullYear() - 1;

  return `${year}-${String(year + 1).slice(-2)}`;
}

export async function GET() {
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
        { message: "Access denied." },
        { status: 403 }
      );
    }

    const orders = await prisma.salesOrder.findMany({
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
        items: {
          select: {
            id: true,
            bookTitle: true,
            quantity: true,
            unitPrice: true,
            totalAmount: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      orders: orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        customer: order.customer,
        totalAmount: Number(order.totalAmount),
        createdAt: order.createdAt,
        items: order.items.map((item) => ({
          ...item,
          unitPrice: Number(item.unitPrice),
          totalAmount: Number(item.totalAmount),
        })),
      })),
    });
  } catch (error) {
    console.error("SBL orders GET error:", error);

    return NextResponse.json(
      { message: "Unable to load wholesale orders." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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
        { message: "You cannot create SBL wholesale orders." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const customerId =
      typeof body.customerId === "string"
        ? body.customerId.trim()
        : "";

    const items = body.items as OrderItemInput[];

    if (!customerId) {
      return NextResponse.json(
        { message: "Select a wholesale customer." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return NextResponse.json(
        { message: "Add between 1 and 100 book entries." },
        { status: 400 }
      );
    }

    const quantities = new Map<string, number>();

    for (const item of items) {
      const bookId =
        typeof item.bookId === "string" ? item.bookId.trim() : "";

      const quantity = Number(item.quantity);

      if (
        !bookId ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > 100000
      ) {
        return NextResponse.json(
          { message: "Every book must have a valid ID and quantity." },
          { status: 400 }
        );
      }

      quantities.set(
        bookId,
        (quantities.get(bookId) || 0) + quantity
      );
    }

    const order = await prisma.$transaction(
      async (tx) => {
        const customer = await tx.customer.findFirst({
          where: {
            id: customerId,
            businessUnit: "SBL",
            type: "WHOLESALE",
          },
        });

        if (!customer) {
          throw new Error("SBL wholesale customer not found.");
        }

        const orderItems = [];
        let subtotal = 0;

        for (const [bookId, quantity] of quantities.entries()) {
          const book = await tx.book.findUnique({
            where: { id: bookId },
            select: {
              id: true,
              title: true,
              author: true,
              publisher: true,
              edition: true,
              isbn: true,
              hsnCode: true,
              gstRate: true,
              status: true,
            },
          });

          if (!book || book.status !== "ACTIVE") {
            throw new Error("One of the selected books is unavailable.");
          }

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

          if (available < quantity) {
            throw new Error(
              `Insufficient SBL stock for "${book.title}". Available: ${Math.max(
                available,
                0
              )}, requested: ${quantity}.`
            );
          }

          const tiers = await tx.wholesalePriceTier.findMany({
            where: {
              bookId,
              isActive: true,
              effectiveFrom: { lte: new Date() },
              OR: [
                { effectiveTo: null },
                { effectiveTo: { gt: new Date() } },
              ],
              minimumQty: { lte: quantity },
            },
            orderBy: {
              minimumQty: "desc",
            },
          });

          const tier = tiers.find(
            (candidate) =>
              candidate.maximumQty === null ||
              candidate.maximumQty >= quantity
          );

          if (!tier) {
            throw new Error(
              `No applicable wholesale price tier exists for "${book.title}" at quantity ${quantity}.`
            );
          }

          const unitPrice = Number(tier.unitPrice);
          const lineTotal = Number(
            (unitPrice * quantity).toFixed(2)
          );

          subtotal += lineTotal;

          orderItems.push({
            bookId: book.id,
            bookTitle: book.title,
            author: book.author,
            publisher: book.publisher,
            edition: book.edition,
            isbn: book.isbn,
            quantity,
            unitPrice,
            discountAmount: 0,
            taxableAmount: lineTotal,
            hsnCodeSnapshot: book.hsnCode,
            gstRate: book.gstRate,
            totalAmount: lineTotal,
          });
        }

        const now = new Date();

        const orderNumber =
          `SBL-${now.toISOString().slice(0, 10).replace(/-/g, "")}-${randomUUID().slice(0, 8).toUpperCase()}`;

        const createdOrder = await tx.salesOrder.create({
          data: {
            orderNumber,
            financialYear: getFinancialYear(now),
            businessUnit: "SBL",
            channel: "PHONE",
            status: "DRAFT",
            paymentStatus: "PENDING",
            customerId: customer.id,
            createdById: user.id,
            customerName: customer.name,
            customerPhone: customer.phone,
            customerEmail: customer.email,
            subtotal,
            discountAmount: 0,
            taxableAmount: subtotal,
            taxAmount: 0,
            totalAmount: subtotal,
            notes: "Draft wholesale order. GST and payment confirmation pending.",
            items: {
              create: orderItems,
            },
          },
          include: {
            customer: {
              select: {
                id: true,
                name: true,
                phone: true,
              },
            },
            items: true,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorName: user.name,
            actorRole: user.role,
            businessUnit: "SBL",
            action: "CREATE",
            entityType: "ORDER",
            entityId: createdOrder.id,
            description: `Created SBL wholesale draft order ${orderNumber}`,
            afterData: {
              orderNumber,
              customerId: customer.id,
              subtotal,
              itemCount: orderItems.length,
            },
          },
        });

        return createdOrder;
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Wholesale draft order created successfully.",
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          totalAmount: Number(order.totalAmount),
          customer: order.customer,
          items: order.items,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("SBL order creation error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to create wholesale order.";

    return NextResponse.json(
      { message },
      { status: 400 }
    );
  }
}
