
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type PosItemInput = {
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

function money(value: number) {
  return Number(value.toFixed(2));
}

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ message }, { status });
}

export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return errorResponse("Please log in.", 401);
    }

    if (!user.canUseSbdPos) {
      return errorResponse(
        "You do not have permission to use SBD billing.",
        403
      );
    }

    const now = new Date();

    const books = await prisma.book.findMany({
      where: {
        businessUnit: "SBD",
        status: "ACTIVE",
      },
      include: {
        stock: {
          where: {
            location: "SBD",
          },
        },
        prices: {
          where: {
            businessUnit: "SBD",
            isActive: true,
            effectiveFrom: { lte: now },
            OR: [
              { effectiveTo: null },
              { effectiveTo: { gt: now } },
            ],
          },
          orderBy: {
            effectiveFrom: "desc",
          },
          take: 1,
        },
      },
      orderBy: {
        title: "asc",
      },
    });

    return NextResponse.json({
      success: true,
      books: books.map((book) => {
        const stock = book.stock[0];
        const price = book.prices[0];

        const quantity = stock?.quantity ?? 0;
        const reservedQty = stock?.reservedQty ?? 0;
        const packedQty = stock?.packedPendingDispatchQty ?? 0;

        return {
          id: book.id,
          title: book.title,
          author: book.author,
          publisher: book.publisher,
          edition: book.edition,
          isbn: book.isbn,
          category: book.category,
          sellingPrice: price
            ? Number(price.sellingPrice)
            : null,
          stockQuantity: quantity,
          availableQuantity: Math.max(
            quantity - reservedQty - packedQty,
            0
          ),
        };
      }),
    });
  } catch (error) {
    console.error("SBD POS GET error:", error);

    return errorResponse(
      "Unable to load SBD billing books.",
      500
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSession();

    if (!user) {
      return errorResponse("Please log in.", 401);
    }

    if (!user.canUseSbdPos) {
      return errorResponse(
        "You do not have permission to create SBD bills.",
        403
      );
    }

    const body = await request.json();

    const paymentMethod = body?.paymentMethod;

    const transactionReference =
      typeof body?.transactionReference === "string"
        ? body.transactionReference.trim()
        : "";

    if (
      body?.deliveryRequired !== undefined &&
      typeof body.deliveryRequired !== "boolean"
    ) {
      return errorResponse("Invalid delivery selection.");
    }

    const deliveryRequired = body?.deliveryRequired === true;

    const customerName =
      typeof body?.customerName === "string"
        ? body.customerName.trim()
        : "";

    const customerPhone =
      typeof body?.customerPhone === "string"
        ? body.customerPhone.trim()
        : "";

    const deliveryAddress =
      typeof body?.deliveryAddress === "string"
        ? body.deliveryAddress.trim()
        : "";

    if (deliveryRequired) {
      if (!customerName || !customerPhone || !deliveryAddress) {
        return errorResponse(
          "Enter the delivery customer's name, phone number, and address."
        );
      }

      if (
        customerName.length > 150 ||
        customerPhone.length > 30 ||
        deliveryAddress.length > 3000
      ) {
        return errorResponse("Delivery details are too long.");
      }
    }
    if (!["CASH", "UPI"].includes(paymentMethod)) {
      return errorResponse(
        "Choose Cash or UPI payment."
      );
    }

    if (
      paymentMethod === "UPI" &&
      !user.canVerifySbdPayments
    ) {
      return errorResponse(
        "You are not authorized to verify UPI payments. Ask the owner to complete this bill.",
        403
      );
    }

    if (
      paymentMethod === "UPI" &&
      !transactionReference
    ) {
      return errorResponse(
        "Enter the UPI transaction reference before completing the bill."
      );
    }

    const items = body?.items as PosItemInput[];

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return errorResponse(
        "Add between 1 and 100 books."
      );
    }

    const quantities = new Map<string, number>();

    for (const item of items) {
      const bookId =
        typeof item?.bookId === "string"
          ? item.bookId.trim()
          : "";

      const quantity = Number(item?.quantity);

      if (
        !bookId ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > 100000
      ) {
        return errorResponse(
          "Every book must have a valid ID and quantity."
        );
      }

      const combined =
        (quantities.get(bookId) || 0) + quantity;

      if (!Number.isSafeInteger(combined)) {
        return errorResponse(
          "Book quantity is too large."
        );
      }

      quantities.set(bookId, combined);
    }

    const now = new Date();

    const result = await prisma.$transaction(
      async (tx) => {
        const orderItems = [];

        let subtotal = 0;

        for (const [bookId, quantity] of quantities.entries()) {
          // A book must explicitly belong to SBD.
          // SBL and unassigned legacy books are rejected.
          const book = await tx.book.findFirst({
            where: {
              id: bookId,
              businessUnit: "SBD",
              status: "ACTIVE",
            },
            select: {
              id: true,
              title: true,
              author: true,
              publisher: true,
              edition: true,
              isbn: true,
            },
          });

          if (!book) {
            throw new Error(
              "One of the selected books is not available in the SBD catalogue."
            );
          }

          const price = await tx.bookPrice.findFirst({
            where: {
              bookId,
              businessUnit: "SBD",
              isActive: true,
              effectiveFrom: { lte: now },
              OR: [
                { effectiveTo: null },
                { effectiveTo: { gt: now } },
              ],
            },
            orderBy: {
              effectiveFrom: "desc",
            },
          });

          if (!price) {
            throw new Error(
              `No active SBD selling price found for "${book.title}".`
            );
          }

          const stock = await tx.stock.findUnique({
            where: {
              bookId_location: {
                bookId,
                location: "SBD",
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
              `Insufficient SBD stock for "${book.title}". Available: ${Math.max(
                available,
                0
              )}, requested: ${quantity}.`
            );
          }

          const unitPrice = Number(price.sellingPrice);

          if (
            !Number.isFinite(unitPrice) ||
            unitPrice <= 0
          ) {
            throw new Error(
              `Invalid SBD selling price for "${book.title}".`
            );
          }

          const lineTotal = money(unitPrice * quantity);

          subtotal = money(subtotal + lineTotal);

          // No GST calculation. The final SBD selling
          // price is the amount charged to the customer.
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
            hsnCodeSnapshot: null,
            gstRate: null,
            cgstRate: null,
            sgstRate: null,
            igstRate: null,
            cgstAmount: 0,
            sgstAmount: 0,
            igstAmount: 0,
            totalAmount: lineTotal,
          });
        }

        const totalAmount = subtotal;
        const financialYear = getFinancialYear(now);

        const uniquePart = randomUUID()
          .slice(0, 8)
          .toUpperCase();

        const invoiceNumber =
          `SBD-${financialYear}-${uniquePart}`;

        const order = await tx.salesOrder.create({
          data: {
            orderNumber: invoiceNumber,
            invoiceNumber,
            financialYear,
            businessUnit: "SBD",
            channel: "WALK_IN",
            status: "CONFIRMED",
            paymentStatus: "PAID",
            paymentArrangement: "IMMEDIATE_FULL",
            createdById: user.id,
            deliveryRequired,
            customerName: deliveryRequired ? customerName : null,
            customerPhone: deliveryRequired ? customerPhone : null,
            deliveryAddress: deliveryRequired ? deliveryAddress : null,

            subtotal,
            discountAmount: 0,
            taxableAmount: totalAmount,
            taxAmount: 0,
            totalAmount,

            // Retain the database fields for compatibility,
            // but do not create GST snapshots or tax treatment.
            taxTreatment: null,
            cgstTotal: 0,
            sgstTotal: 0,
            igstTotal: 0,

            notes: deliveryRequired ? "SBD retail sale - customer requested delivery." : "SBD walk-in retail counter sale.",
            confirmedAt: now,

            items: {
              create: orderItems,
            },
          },
          include: {
            items: true,
          },
        });

        // Deduct only SBD stock.
        for (const [bookId, quantity] of quantities.entries()) {
          const stock = await tx.stock.findUnique({
            where: {
              bookId_location: {
                bookId,
                location: "SBD",
              },
            },
          });

          if (!stock) {
            throw new Error(
              "SBD stock record not found."
            );
          }

          const updated = await tx.stock.updateMany({
            where: {
              id: stock.id,
              quantity: {
                gte:
                  quantity +
                  stock.reservedQty +
                  stock.packedPendingDispatchQty,
              },
              reservedQty: stock.reservedQty,
              packedPendingDispatchQty:
                stock.packedPendingDispatchQty,
            },
            data: {
              quantity: {
                decrement: quantity,
              },
            },
          });

          if (updated.count !== 1) {
            throw new Error(
              "Stock changed during billing. Please refresh and try again."
            );
          }

          await tx.stockMovement.create({
            data: {
              bookId,
              movementType: "SALE",
              source: "SBD",
              destination: null,
              quantity,
              referenceType: "SBD_POS_SALE",
              referenceId: order.id,
              reason: `Retail sale ${invoiceNumber}`,
              performedById: user.id,
            },
          });
        }

        await tx.payment.create({
          data: {
            idempotencyKey: randomUUID(),
            businessUnit: "SBD",
            orderId: order.id,
            method: paymentMethod,
            amount: totalAmount,
            unallocatedAmount: 0,
            verificationStatus: "VERIFIED",
            transactionReference:
              paymentMethod === "UPI"
                ? transactionReference
                : null,
            verifiedById: user.id,
            verifiedAt: now,
            notes:
              paymentMethod === "CASH"
                ? "Cash received at SBD retail counter."
                : "UPI payment verified at SBD retail counter.",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorName: user.name,
            actorRole: user.role,
            businessUnit: "SBD",
            action: "CREATE",
            entityType: "ORDER",
            entityId: order.id,
            description: `Created SBD retail invoice ${invoiceNumber}`,
            afterData: {
              invoiceNumber,
              paymentMethod,
              subtotal,
              taxAmount: 0,
              totalAmount,
              itemCount: orderItems.length,
              deliveryRequired,
              customerName: deliveryRequired ? customerName : null,
              customerPhone: deliveryRequired ? customerPhone : null,
              deliveryAddress: deliveryRequired ? deliveryAddress : null,
            },
          },
        });

        return {
          id: order.id,
          invoiceNumber: order.invoiceNumber,
          orderNumber: order.orderNumber,
          status: order.status,
          paymentStatus: order.paymentStatus,
          paymentMethod,
          deliveryRequired,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          deliveryAddress: order.deliveryAddress,
          subtotal,
          taxAmount: 0,
          totalAmount,
          items: order.items,
          createdAt: order.createdAt,
        };
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json(
      {
        success: true,
        message: "SBD retail bill created successfully.",
        invoice: result,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("SBD POS POST error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to complete SBD billing.";

    return errorResponse(message, 400);
  }
}

