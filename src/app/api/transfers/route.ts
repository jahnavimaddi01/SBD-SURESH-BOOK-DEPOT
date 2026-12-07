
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
        ? {
            OR: [
              { source: "GODOWN" as const, destination: "SBL" as const },
              { source: "SBL" as const, destination: "GODOWN" as const },
            ],
          }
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

// POST: Create a stock transfer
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
          message: "Only the owner or partner can create stock transfers.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();

    const source = body.source;
    const destination = body.destination;
    const notes =
      typeof body.notes === "string" ? body.notes.trim() : "";

    const items = body.items;

    if (
      !["GODOWN", "SBD", "SBL"].includes(source) ||
      !["GODOWN", "SBD", "SBL"].includes(destination)
    ) {
      return NextResponse.json(
        { message: "Select valid source and destination locations." },
        { status: 400 }
      );
    }

    if (source === destination) {
      return NextResponse.json(
        { message: "Source and destination cannot be the same." },
        { status: 400 }
      );
    }

    // All transfers must pass through the common godown.
    if (source !== "GODOWN" && destination !== "GODOWN") {
      return NextResponse.json(
        {
          message:
            "SBD and SBL transfers must go through the common godown.",
        },
        { status: 400 }
      );
    }

    // Partner can manage only GODOWN and SBL.
    if (
      user.role === "PARTNER" &&
      ![source, destination].every(
        (location) => location === "GODOWN" || location === "SBL"
      )
    ) {
      return NextResponse.json(
        { message: "Partner cannot access SBD stock transfers." },
        { status: 403 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: "Add at least one book to the transfer." },
        { status: 400 }
      );
    }

    if (items.length > 100) {
      return NextResponse.json(
        {
          message: "A transfer can contain at most 100 book entries.",
        },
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
          {
            message:
              "Every book must have a valid ID and positive quantity.",
          },
          { status: 400 }
        );
      }

      quantities.set(
        bookId,
        (quantities.get(bookId) || 0) + quantity
      );
    }

    if (quantities.size > 100) {
      return NextResponse.json(
        { message: "Too many different books in this transfer." },
        { status: 400 }
      );
    }

    const transfer = await prisma.$transaction(
      async (tx) => {
        const transferItems = [];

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
                location: source,
              },
            },
          });

          if (!stock) {
            throw new Error(
              "A selected book has no stock at the source."
            );
          }

          const available =
            stock.quantity -
            stock.reservedQty -
            stock.packedPendingDispatchQty;

          if (available < quantity) {
            throw new Error(
              `Insufficient available stock. Available: ${Math.max(
                available,
                0
              )}. Requested: ${quantity}.`
            );
          }

          await tx.stock.update({
            where: {
              bookId_location: {
                bookId,
                location: source,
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
            source,
            destination,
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
              source,
              destination,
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
      message: "Stock transfer created successfully.",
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
