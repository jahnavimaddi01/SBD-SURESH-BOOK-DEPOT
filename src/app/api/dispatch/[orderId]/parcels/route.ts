import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

function canAccess(user: Awaited<ReturnType<typeof getSession>>) {
  return !!user && (
    user.role === "OWNER" ||
    (user.role === "SBD_STAFF" && user.canDispatchSbdOrders)
  );
}

const DELIVERY_METHODS = ["INDIA_POST", "APSRTC", "SHOP_PICKUP"] as const;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please log in." },
        { status: 401 }
      );
    }

    if (!canAccess(user)) {
      return NextResponse.json(
        { success: false, message: "You do not have permission." },
        { status: 403 }
      );
    }

    const { orderId } = await params;
    const body = await request.json();

    const deliveryMethod = body.deliveryMethod;
    const requestedItems = body.items;

    if (!DELIVERY_METHODS.includes(deliveryMethod)) {
      return NextResponse.json(
        { success: false, message: "Select a valid delivery method." },
        { status: 400 }
      );
    }

    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
      return NextResponse.json(
        { success: false, message: "Select at least one book for this parcel." },
        { status: 400 }
      );
    }

    const seen = new Set<string>();

    for (const item of requestedItems) {
      if (
        typeof item.orderItemId !== "string" ||
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0 ||
        seen.has(item.orderItemId)
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid parcel quantities." },
          { status: 400 }
        );
      }

      seen.add(item.orderItemId);
    }

    const parcel = await prisma.$transaction(async (tx) => {
      const order = await tx.salesOrder.findFirst({
        where: {
          id: orderId,
          businessUnit: "SBD",
          deliveryRequired: true,
          status: { not: "CANCELLED" },
        },
        include: {
          items: true,
          parcels: { include: { items: true } },
        },
      });

      if (!order) {
        throw new Error("SBD delivery order not found.");
      }

      const parcelNumber = order.parcels.reduce(
        (highest, existing) => Math.max(highest, existing.parcelNumber),
        0
      ) + 1;

      const parcelItems = requestedItems.map(
        (requested: { orderItemId: string; quantity: number }) => {
          const orderItem = order.items.find(
            (item) => item.id === requested.orderItemId
          );

          if (!orderItem) {
            throw new Error("A selected book does not belong to this order.");
          }

          const alreadyPacked = order.parcels
            .filter(
              (existing) =>
                !["CANCELLED", "DELIVERY_FAILED", "RETURNED"].includes(
                  existing.status
                )
            )
            .flatMap((existing) => existing.items)
            .filter(
              (existing) =>
                existing.orderItemId === requested.orderItemId
            )
            .reduce(
              (total, existing) => total + existing.quantity,
              0
            );

          const remaining = orderItem.quantity - alreadyPacked;

          if (requested.quantity > remaining) {
            throw new Error(
              `Only ${remaining} remaining quantity available for ${orderItem.bookTitle}.`
            );
          }

          return {
            orderItemId: requested.orderItemId,
            quantity: requested.quantity,
            bookTitle: orderItem.bookTitle,
          };
        }
      );

      const created = await tx.orderParcel.create({
        data: {
          orderId: order.id,
          parcelNumber,
          deliveryMethod,
          status: "PACKED",
          trackingCode: randomUUID(),
          packedById: user.id,
          items: {
            create: parcelItems.map((item) => ({
              orderItemId: item.orderItemId,
              quantity: item.quantity,
            })),
          },
        },
        include: {
          items: {
            include: { orderItem: true },
          },
        },
      });

      if (order.status === "CONFIRMED") {
        await tx.salesOrder.update({
          where: { id: order.id },
          data: { status: "PROCESSING" },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
          businessUnit: "SBD",
          action: "CREATE",
          entityType: "PARCEL",
          entityId: created.id,
          description: `Created SBD parcel ${parcelNumber} for order ${order.orderNumber}.`,
          afterData: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            parcelNumber,
            deliveryMethod,
            status: "PACKED",
            items: parcelItems.map((item) => ({
              orderItemId: item.orderItemId,
              bookTitle: item.bookTitle,
              quantity: item.quantity,
            })),
          },
        },
      });

      return created;
    });

    return NextResponse.json({ success: true, parcel });
  } catch (error) {
    console.error("SBD parcel creation error:", error);

    const message =
      error instanceof Error ? error.message : "Unable to create parcel.";

    return NextResponse.json(
      { success: false, message },
      { status: 400 }
    );
  }
}
