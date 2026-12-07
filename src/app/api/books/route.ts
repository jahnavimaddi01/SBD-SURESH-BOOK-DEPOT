
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

// GET: View stock transfer history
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
        { message: "You cannot access stock transfers." },
        { status: 403 }
      );
    }

    const where =
      user.role === "PARTNER"
        ? { source: "SBL" as const }
        : {};

    const transfers = await prisma.stockTransfer.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        items: {
          include: {
            book: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
        receipts: {
          include: {
            items: true,
          },
          orderBy: {
            receivedAt: "desc",
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      transfers,
    });
  } catch (error) {
    console.error("Transfer history error:", error);

    return NextResponse.json(
      { message: "Unable to load transfer history." },
      { status: 500 }
    );
  }
}

// POST: Create an occasional SBL to SBD stock transfer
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
        {
          message:
            "Only the owner or SBL partner can create stock transfers.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();

    const source = body.source;
    const destination = body.destination;

    const notes =
      typeof body.notes === "string"
        ? body.notes.trim()
        : "";

    if (source !== "SBL" || destination !== "SBD") {
      return NextResponse.json(
        {
          message:
            "Stock transfers are allowed only from SBL to SBD.",
        },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { message: "Add at least one book to the transfer." },
        { status: 400 }
      );
    }

    if (body.items.length > 100) {
      return NextResponse.json(
        { message: "A transfer can contain at most 100 book entries." },
        { status: 400 }
      );
    }

    const quantities = new Map<string, number>();

    for (const item of body.items) {
      const bookId =
        typeof item.bookId === "string"
          ? item.bookId.trim()
          : "";

      const quantity = Number(item.quantity);

      if (
        !bookId ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > 100000
      ) {
        return NextResponse.json(
          {
            message:
              "Every book must have a valid ID and positive quantity.",
          },
          { status: 400 }
        );
      }

      const total = (quantities.get(bookId) || 0) + quantity;

      if (!Number.isSafeInteger(total) || total > 100000) {
        return NextResponse.json(
          { message: "Invalid total quantity for a book." },
          { status: 400 }
        );
      }

      quantities.set(bookId, total);
    }

    const transfer = await prisma.$transaction(
      async (tx) => {
        const transferItems: Array<{
          bookId: string;
          sentQty: number;
        }> = [];

        for (const [bookId, quantity] of quantities.entries()) {
          const book = await tx.book.findUnique({
            where: { id: bookId },
            select: {
              id: true,
              status: true,
            },
          });

          if (!book || book.status !== "ACTIVE") {
            throw new Error(
              "One or more selected books are unavailable."
            );
          }

          const stock = await tx.stock.findUnique({
            where: {
              bookId_location: {
                bookId,
                location: "SBL",
              },
            },
          });

          if (!stock) {
            throw new Error(
              "This book has no stock recorded in SBL."
            );
          }

          const available =
            stock.quantity -
            stock.reservedQty -
            stock.packedPendingDispatchQty;

          if (available < quantity) {
            throw new Error(
              `Insufficient SBL stock for this book. Available: ${Math.max(
                available,
                0
              )}. Requested: ${quantity}.`
            );
          }

          await tx.stock.update({
            where: {
              bookId_location: {
                bookId,
                location: "SBL",
              },
            },
            data: {
              quantity: {
                decrement: quantity,
              },
            },
          });

          transferItems.push({
            bookId,
            sentQty: quantity,
          });
        }

        const transferNumber =
          `TRF-${new Date()
            .toISOString()
            .slice(0, 10)
            .replace(/-/g, "")}-${randomUUID()
            .slice(0, 8)
            .toUpperCase()}`;

        const createdTransfer = await tx.stockTransfer.create({
          data: {
            transferNumber,
            source: "SBL",
            destination: "SBD",
            status: "IN_TRANSIT",
            createdById: user.id,
            notes,
            items: {
              create: transferItems,
            },
          },
          include: {
            items: true,
          },
        });

        for (const item of transferItems) {
          await tx.stockMovement.create({
            data: {
              bookId: item.bookId,
              movementType: "TRANSFER",
              source: "SBL",
              destination: "SBD",
              quantity: item.sentQty,
              referenceType: "STOCK_TRANSFER",
              referenceId: createdTransfer.id,
              reason: `Transfer ${transferNumber}`,
              performedById: user.id,
            },
          });
        }

        return createdTransfer;
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json({
      success: true,
      message: "SBL to SBD stock transfer created successfully.",
      transfer,
    });
  } catch (error) {
    console.error("Stock transfer error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to create stock transfer.";

    return NextResponse.json(
      { message },
      { status: 400 }
    );
  }
}
