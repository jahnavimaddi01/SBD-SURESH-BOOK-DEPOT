
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function GET(request: Request) {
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
        { message: "You cannot access SBL customers." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";

    const customers = await prisma.customer.findMany({
      where: {
        businessUnit: "SBL",
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { phone: { contains: search } },
                { email: { contains: search } },
              ],
            }
          : {}),
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      customers: customers.map((customer) => ({
        id: customer.id,
        name: customer.name,
        phone: customer.phone || "",
        email: customer.email,
        address: customer.billingAddress,
        customerType: customer.type,
        creditLimit: Number(customer.creditLimit),
        outstanding: null,
        isActive: true,
      })),
    });
  } catch (error) {
    console.error("SBL customers GET error:", error);

    return NextResponse.json(
      { message: "Unable to load wholesale customers." },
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
        { message: "You cannot create SBL customers." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";

    const email =
      typeof body.email === "string" && body.email.trim()
        ? body.email.trim().toLowerCase()
        : null;

    const billingAddress =
      typeof body.address === "string" && body.address.trim()
        ? body.address.trim()
        : null;

    if (!name || !phone) {
      return NextResponse.json(
        { message: "Customer name and phone are required." },
        { status: 400 }
      );
    }

    if (name.length > 150 || phone.length > 20) {
      return NextResponse.json(
        { message: "Customer name or phone is too long." },
        { status: 400 }
      );
    }

    if (email && email.length > 191) {
      return NextResponse.json(
        { message: "Email address is too long." },
        { status: 400 }
      );
    }

    const existingCustomer = await prisma.customer.findFirst({
      where: {
        businessUnit: "SBL",
        phone,
      },
      select: {
        id: true,
      },
    });

    if (existingCustomer) {
      return NextResponse.json(
        {
          message:
            "A wholesale customer with this phone number already exists.",
        },
        { status: 409 }
      );
    }

    const customer = await prisma.customer.create({
      data: {
        businessUnit: "SBL",
        name,
        phone,
        email,
        billingAddress,
        type: "WHOLESALE",
        creditLimit: 0,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        actorName: user.name,
        actorRole: user.role,
        businessUnit: "SBL",
        action: "CREATE",
        entityType: "CUSTOMER",
        entityId: customer.id,
        description: `Created SBL wholesale customer: ${customer.name}`,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Wholesale customer created successfully.",
        customer: {
          id: customer.id,
          name: customer.name,
          phone: customer.phone,
          email: customer.email,
          address: customer.billingAddress,
          customerType: customer.type,
          creditLimit: Number(customer.creditLimit),
          outstanding: null,
          isActive: true,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("SBL customers POST error:", error);

    return NextResponse.json(
      { message: "Unable to create wholesale customer." },
      { status: 500 }
    );
  }
}
