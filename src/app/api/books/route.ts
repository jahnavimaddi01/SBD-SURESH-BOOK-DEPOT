
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type BusinessUnit = "SBD" | "SBL";

function isBlank(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  );
}

function validPrice(value: unknown): boolean {
  if (isBlank(value)) return false;

  const price = Number(value);

  return (
    Number.isFinite(price) &&
    price > 0 &&
    price <= 100000000
  );
}

export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (
      user.role === "SBD_STAFF" &&
      !user.canManageSbdInventory
    ) {
      return NextResponse.json(
        { message: "Access denied" },
        { status: 403 }
      );
    }

    const businessUnits: BusinessUnit[] =
      user.role === "OWNER"
        ? ["SBD", "SBL"]
        : user.role === "PARTNER"
          ? ["SBL"]
          : ["SBD"];

    const books = await prisma.book.findMany({
      where: {
        status: "ACTIVE",
        businessUnit: {
          in: businessUnits,
        },
      },
      orderBy: {
        title: "asc",
      },
      select: {
        id: true,
        title: true,
        author: true,
        publisher: true,
        edition: true,
        isbn: true,
        coverImage: true,
        category: true,
        businessUnit: true,
        mrp: true,
        discountPercentage: true,
        hsnCode: true,
        gstRate: true,
        status: true,
        stock: {
          where: {
            location: {
              in: businessUnits,
            },
          },
          select: {
            location: true,
            quantity: true,
            reservedQty: true,
            packedPendingDispatchQty: true,
          },
        },
        prices: {
          where: {
            businessUnit: {
              in: businessUnits,
            },
            isActive: true,
          },
          select: {
            businessUnit: true,
            sellingPrice: true,
            effectiveFrom: true,
          },
          orderBy: {
            effectiveFrom: "desc",
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      books: books.map((book) => ({
        ...book,
        mrp:
          book.mrp === null
            ? null
            : Number(book.mrp),
        discountPercentage:
          book.discountPercentage === null
            ? null
            : Number(book.discountPercentage),
        gstRate:
          book.gstRate === null
            ? null
            : Number(book.gstRate),
        prices: book.prices.map((price) => ({
          ...price,
          sellingPrice: Number(price.sellingPrice),
        })),
      })),
    });
  } catch (error) {
    console.error("Books fetch error:", error);

    return NextResponse.json(
      { message: "Unable to load books." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role === "SBD_STAFF") {
      return NextResponse.json(
        { message: "You do not have permission to add books." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const businessUnit = body.businessUnit as BusinessUnit;

    if (
      businessUnit !== "SBD" &&
      businessUnit !== "SBL"
    ) {
      return NextResponse.json(
        { message: "Select a valid business catalogue." },
        { status: 400 }
      );
    }

    if (
      user.role === "PARTNER" &&
      businessUnit !== "SBL"
    ) {
      return NextResponse.json(
        { message: "You can only add SBL books." },
        { status: 403 }
      );
    }

    const title =
      typeof body.title === "string"
        ? body.title.trim()
        : "";

    const author =
      typeof body.author === "string"
        ? body.author.trim()
        : "";

    const publisher =
      typeof body.publisher === "string"
        ? body.publisher.trim()
        : "";

    const edition =
      typeof body.edition === "string"
        ? body.edition.trim()
        : "";

    const isbn =
      typeof body.isbn === "string"
        ? body.isbn.trim()
        : "";

    const category =
      typeof body.category === "string"
        ? body.category.trim()
        : "";

    const coverImage =
      typeof body.coverImage === "string" &&
      body.coverImage.trim()
        ? body.coverImage.trim()
        : null;

    if (!title || !category) {
      return NextResponse.json(
        { message: "Book title and category are required." },
        { status: 400 }
      );
    }

    if (title.length > 300 || category.length > 100) {
      return NextResponse.json(
        { message: "Book title or category is too long." },
        { status: 400 }
      );
    }

    if (isbn.length > 50) {
      return NextResponse.json(
        { message: "ISBN is too long." },
        { status: 400 }
      );
    }

    if (coverImage && coverImage.length > 10000000) {
      return NextResponse.json(
        { message: "Cover image is too large." },
        { status: 400 }
      );
    }

    let mrp: string | null = null;
    let discountPercentage: string | null = null;
    let sellingPrice: string;

    if (businessUnit === "SBD") {
      if (!validPrice(body.mrp)) {
        return NextResponse.json(
          { message: "Enter a valid printed MRP." },
          { status: 400 }
        );
      }

      if (isBlank(body.discountPercentage)) {
        return NextResponse.json(
          { message: "Enter the discount percentage." },
          { status: 400 }
        );
      }

      const mrpValue = Number(body.mrp);
      const discountValue = Number(body.discountPercentage);

      if (
        !Number.isFinite(discountValue) ||
        discountValue < 0 ||
        discountValue > 100
      ) {
        return NextResponse.json(
          { message: "Discount must be between 0 and 100." },
          { status: 400 }
        );
      }

      const calculatedPrice =
        Math.round(
          (mrpValue * (1 - discountValue / 100) + Number.EPSILON) *
            100
        ) / 100;

      if (calculatedPrice <= 0) {
        return NextResponse.json(
          { message: "Calculated selling price must be greater than zero." },
          { status: 400 }
        );
      }

      mrp = mrpValue.toFixed(2);
      discountPercentage = discountValue.toFixed(2);
      sellingPrice = calculatedPrice.toFixed(2);
    } else {
      if (!validPrice(body.sblWholesalePrice)) {
        return NextResponse.json(
          { message: "Enter a valid SBL wholesale price." },
          { status: 400 }
        );
      }

      sellingPrice = Number(body.sblWholesalePrice).toFixed(2);
    }

    const result = await prisma.$transaction(async (tx) => {
      const book = await tx.book.create({
        data: {
          title,
          author: author || null,
          publisher: publisher || null,
          edition: edition || null,
          isbn: isbn || null,
          coverImage,
          category,
          businessUnit,
          mrp: mrp === null ? null : mrp,
          discountPercentage:
            discountPercentage === null
              ? null
              : discountPercentage,
        },
      });

      await tx.bookPrice.create({
        data: {
          bookId: book.id,
          businessUnit,
          sellingPrice,
        },
      });

      await tx.stock.create({
        data: {
          bookId: book.id,
          location: businessUnit,
          quantity: 0,
        },
      });

      return book;
    });

    return NextResponse.json(
      {
        success: true,
        message: `${businessUnit} book added successfully.`,
        book: {
          ...result,
          mrp:
            result.mrp === null
              ? null
              : Number(result.mrp),
          discountPercentage:
            result.discountPercentage === null
              ? null
              : Number(result.discountPercentage),
          sellingPrice: Number(sellingPrice),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Book creation error:", error);

    return NextResponse.json(
      {
        message:
          "Unable to add book. Check the details and whether the ISBN already exists in this business catalogue.",
      },
      { status: 500 }
    );
  }
}
