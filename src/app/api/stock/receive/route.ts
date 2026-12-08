import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type StockLocation = "SBD" | "SBL";

export async function POST(request: Request) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (
      user.role !== "OWNER" &&
      user.role !== "PARTNER" &&
      user.role !== "SBD_STAFF"
    ) {
      return NextResponse.json(
        { message: "Access denied." },
        { status: 403 }
      );
    }

    if (
      user.role === "SBD_STAFF" &&
      !user.canManageSbdInventory
    ) {
      return NextResponse.json(
        { message: "Access denied." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const bookId =
      typeof body.bookId === "string"
        ? body.bookId.trim()
        : "";

    const location =
      typeof body.location === "string"
        ? body.location.trim()
        : "";

    const quantity = Number(body.quantity);

    const reason =
      typeof body.reason === "string"
        ? body.reason.trim()
        : "";

    if (
      !bookId ||
      !["SBD", "SBL"].includes(location)
    ) {
      return NextResponse.json(
        {
          message:
            "Select a valid book and choose SBD or SBL stock.",
        },
        { status: 400 }
      );
    }

    if (
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > 100000
    ) {
      return NextResponse.json(
        { message: "Enter a valid positive quantity." },
        { status: 400 }
      );
    }

    if (
      user.role === "PARTNER" &&
      location !== "SBL"
    ) {
      return NextResponse.json(
        { message: "Partner can only receive SBL stock." },
        { status: 403 }
      );
    }

    if (
      user.role === "SBD_STAFF" &&
      location !== "SBD"
    ) {
      return NextResponse.json(
        { message: "Staff can only receive SBD stock." },
        { status: 403 }
      );
    }

    const stockLocation = location as StockLocation;

    const book = await prisma.book.findUnique({
      where: { id: bookId },
      select: {
        id: true,
        status: true,
        businessUnit: true,
      },
    });

    if (!book || book.status !== "ACTIVE") {
      return NextResponse.json(
        { message: "Active book not found." },
        { status: 404 }
      );
    }

    if (book.businessUnit !== stockLocation) {
      return NextResponse.json(
        {
          message:
            `This book belongs to ${book.businessUnit}. It cannot be received into ${stockLocation} stock.`,
        },
        { status: 403 }
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const stock = await tx.stock.upsert({
          where: {
            bookId_location: {
              bookId,
              location: stockLocation,
            },
          },
          create: {
            bookId,
            location: stockLocation,
            quantity,
          },
          update: {
            quantity: {
              increment: quantity,
            },
          },
        });

        await tx.stockMovement.create({
          data: {
            bookId,
            movementType: "PURCHASE",
            destination: stockLocation,
            quantity,
            referenceType: "MANUAL_STOCK_RECEIPT",
            reason: reason || "Manual stock receipt",
            performedById: user.id,
          },
        });

        return stock;
      }
    );

    return NextResponse.json({
      success: true,
      message: `${stockLocation} stock received successfully.`,
      stock: {
        quantity: result.quantity,
        location: result.location,
      },
    });
  } catch (error) {
    console.error("Stock receipt error:", error);

    return NextResponse.json(
      { message: "Unable to receive stock." },
      { status: 500 }
    );
  }
}
