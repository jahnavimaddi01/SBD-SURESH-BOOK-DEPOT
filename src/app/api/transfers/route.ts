import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

// OWNER and PARTNER can view SBL -> SBD transfer activity.
// Receipt records and SBD inventory are not included.
export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { message: "Please log in." },
        { status: 401 }
      );
    }

    if (user.role !== "OWNER" && user.role !== "PARTNER") {
      return NextResponse.json(
        { message: "You do not have permission to view these transfers." },
        { status: 403 }
      );
    }

    const transfers = await prisma.stockTransfer.findMany({
      where: {
        source: "SBL",
        destination: "SBD",
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        transferNumber: true,
        source: true,
        destination: true,
        status: true,
        createdAt: true,
        items: {
          select: {
            id: true,
            sentQty: true,
            receivedQty: true,
            book: {
              select: {
                id: true,
                title: true,
              },
            },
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

// OWNER and PARTNER can dispatch SBL stock to SBD.
// Only OWNER can receive the physical stock into SBD.
export async function POST(request: Request) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { message: "Please log in." },
        { status: 401 }
      );
    }

    if (user.role !== "OWNER" && user.role !== "PARTNER") {
      return NextResponse.json(
        { message: "You do not have permission to create this transfer." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const notes =
      typeof body.notes === "string" ? body.notes.trim() : "";

    const items = body.items;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: "Add at least one book to the transfer." },
        { status: 400 }
      );
    }

    if (items.length > 100) {
      return NextResponse.json(
        { message: "A transfer can contain at most 100 book entries." },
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
              businessUnit: true,
            },
          });

          if (
            !book ||
            book.status !== "ACTIVE" ||
            book.businessUnit !== "SBL"
          ) {
            throw new Error(
              "Only active SBL catalogue books can be transferred."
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
              "A selected book has no stock in SBL."
            );
          }

          const available =
            stock.quantity -
            stock.reservedQty -
            stock.packedPendingDispatchQty;

          if (available < quantity) {
            throw new Error(
              `Insufficient SBL stock. Available: ${Math.max(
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
      message: "SBL to SBD transfer created successfully.",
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
