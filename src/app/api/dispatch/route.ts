import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

function canAccess(user: Awaited<ReturnType<typeof getSession>>) {
  return !!user && (
    user.role === "OWNER" ||
    (user.role === "SBD_STAFF" && user.canDispatchSbdOrders)
  );
}

export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json({ success: false, message: "Please log in." }, { status: 401 });
    }

    if (!canAccess(user)) {
      return NextResponse.json({ success: false, message: "You do not have permission to access SBD Dispatch." }, { status: 403 });
    }

    const orders = await prisma.salesOrder.findMany({
      where: {
        businessUnit: "SBD",
        deliveryRequired: true,
        status: { not: "CANCELLED" },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNumber: true,
        invoiceNumber: true,
        customerName: true,
        customerPhone: true,
        deliveryAddress: true,
        createdAt: true,
        status: true,
        items: {
          select: {
            id: true,
            bookTitle: true,
            quantity: true,
          },
        },
        parcels: {
          orderBy: { parcelNumber: "asc" },
          select: {
            id: true,
            parcelNumber: true,
            deliveryMethod: true,
            status: true,
            carrierName: true,
            trackingNumber: true,
            trackingCode: true,
            estimatedDelivery: true,
            packedAt: true,
            dispatchedAt: true,
            deliveredAt: true,
            items: {
              select: {
                orderItemId: true,
                quantity: true,
                orderItem: {
                  select: { bookTitle: true },
                },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ success: true, orders });
  } catch (error) {
    console.error("SBD dispatch GET error:", error);
    return NextResponse.json({ success: false, message: "Unable to load dispatch orders." }, { status: 500 });
  }
}
