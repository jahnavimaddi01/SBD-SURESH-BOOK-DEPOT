
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = {
  params: Promise<{ tierId: string }>;
};

export async function DELETE(
  _request: Request,
  context: RouteContext
) {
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
        { message: "You cannot manage SBL wholesale pricing." },
        { status: 403 }
      );
    }

    const { tierId } = await context.params;

    if (!tierId) {
      return NextResponse.json(
        { message: "Invalid pricing tier." },
        { status: 400 }
      );
    }

    const tier = await prisma.wholesalePriceTier.findUnique({
      where: { id: tierId },
    });

    if (!tier || !tier.isActive) {
      return NextResponse.json(
        { message: "Pricing tier not found or already disabled." },
        { status: 404 }
      );
    }

    await prisma.wholesalePriceTier.update({
      where: { id: tierId },
      data: {
        isActive: false,
        effectiveTo: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Wholesale price tier disabled successfully.",
    });
  } catch (error) {
    console.error("SBL pricing DELETE error:", error);

    return NextResponse.json(
      { message: "Unable to disable pricing tier." },
      { status: 500 }
    );
  }
}
