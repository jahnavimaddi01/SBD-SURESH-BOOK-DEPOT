
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json({ message: "Please log in." }, { status: 401 });
    }

    if (user.role === "SBD_STAFF") {
      return NextResponse.json(
        { message: "You cannot access SBL wholesale pricing." },
        { status: 403 }
      );
    }

    const tiers = await prisma.wholesalePriceTier.findMany({
      where: {
        isActive: true,
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: [
        { book: { title: "asc" } },
        { minimumQty: "asc" },
      ],
    });

    return NextResponse.json({
      success: true,
      tiers: tiers.map((tier) => ({
        id: tier.id,
        bookId: tier.bookId,
        bookTitle: tier.book.title,
        minQuantity: tier.minimumQty,
        maxQuantity: tier.maximumQty,
        price: Number(tier.unitPrice),
      })),
    });
  } catch (error) {
    console.error("SBL pricing GET error:", error);

    return NextResponse.json(
      { message: "Unable to load wholesale pricing." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json({ message: "Please log in." }, { status: 401 });
    }

    if (user.role === "SBD_STAFF") {
      return NextResponse.json(
        { message: "You cannot manage SBL wholesale pricing." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const bookId =
      typeof body.bookId === "string" ? body.bookId.trim() : "";

    const minQuantity = Number(body.minQuantity);

    const maxQuantity =
      body.maxQuantity === null || body.maxQuantity === ""
        ? null
        : Number(body.maxQuantity);

    const price = Number(body.price);

    if (
      !bookId ||
      !Number.isSafeInteger(minQuantity) ||
      minQuantity < 1 ||
      (maxQuantity !== null &&
        (!Number.isSafeInteger(maxQuantity) ||
          maxQuantity < minQuantity)) ||
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 999999999
    ) {
      return NextResponse.json(
        { message: "Enter a valid book, quantity range and price." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const book = await tx.book.findUnique({
          where: { id: bookId },
          select: {
            id: true,
            title: true,
            status: true,
          },
        });

        if (!book || book.status !== "ACTIVE") {
          throw new Error("Selected book is unavailable.");
        }

        const existingTiers = await tx.wholesalePriceTier.findMany({
          where: {
            bookId,
            isActive: true,
          },
          select: {
            minimumQty: true,
            maximumQty: true,
          },
        });

        const overlaps = existingTiers.some((tier) => {
          const existingMax =
            tier.maximumQty ?? Number.MAX_SAFE_INTEGER;

          const newMax =
            maxQuantity ?? Number.MAX_SAFE_INTEGER;

          return (
            tier.minimumQty <= newMax &&
            existingMax >= minQuantity
          );
        });

        if (overlaps) {
          throw new Error(
            "This quantity range overlaps an existing active price tier."
          );
        }

        return tx.wholesalePriceTier.create({
          data: {
            bookId,
            minimumQty: minQuantity,
            maximumQty: maxQuantity,
            unitPrice: price,
          },
        });
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Wholesale price tier saved successfully.",
        tier: {
          id: result.id,
          bookId: result.bookId,
          minQuantity: result.minimumQty,
          maxQuantity: result.maximumQty,
          price: Number(result.unitPrice),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("SBL pricing POST error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to save wholesale pricing.";

    return NextResponse.json({ message }, { status: 400 });
  }
}
