import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

function canAccess(user: Awaited<ReturnType<typeof getSession>>) {
  return !!user && (
    user.role === "OWNER" ||
    (user.role === "SBD_STAFF" && user.canDispatchSbdOrders)
  );
}

const PARCEL_STATUSES = [
  "PACKED",
  "DISPATCHED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "DELIVERY_FAILED",
  "RETURNED",
  "CANCELLED",
] as const;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ parcelId: string }> }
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

    const { parcelId } = await params;
    const body = await request.json();

    if (!PARCEL_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { success: false, message: "Invalid parcel status." },
        { status: 400 }
      );
    }

    const existing = await prisma.orderParcel.findFirst({
      where: {
        id: parcelId,
        order: {
          businessUnit: "SBD",
          deliveryRequired: true,
        },
      },
      include: { order: true },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "SBD parcel not found." },
        { status: 404 }
      );
    }

    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const parcel = await tx.orderParcel.update({
        where: { id: parcelId },
        data: {
          status: body.status,
          carrierName:
            typeof body.carrierName === "string"
              ? body.carrierName.trim() || null
              : existing.carrierName,
          trackingNumber:
            typeof body.trackingNumber === "string"
              ? body.trackingNumber.trim() || null
              : existing.trackingNumber,
          deliveryNotes:
            typeof body.deliveryNotes === "string"
              ? body.deliveryNotes
              : existing.deliveryNotes,
          failureReason:
            typeof body.failureReason === "string"
              ? body.failureReason
              : existing.failureReason,
          estimatedDelivery: body.estimatedDelivery
            ? new Date(body.estimatedDelivery)
            : existing.estimatedDelivery,
          dispatchedAt:
            ["DISPATCHED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"].includes(body.status)
              ? existing.dispatchedAt ?? now
              : existing.dispatchedAt,
          dispatchedById:
            ["DISPATCHED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"].includes(body.status)
              ? existing.dispatchedById ?? user.id
              : existing.dispatchedById,
          deliveredAt:
            body.status === "DELIVERED"
              ? existing.deliveredAt ?? now
              : existing.deliveredAt,
          deliveredById:
            body.status === "DELIVERED"
              ? existing.deliveredById ?? user.id
              : existing.deliveredById,
        },
      });

      const allParcels = await tx.orderParcel.findMany({
        where: { orderId: existing.orderId },
        select: { status: true },
      });

      if (
        allParcels.length > 0 &&
        allParcels.every((p) => p.status === "DELIVERED")
      ) {
        await tx.salesOrder.update({
          where: { id: existing.orderId },
          data: { status: "DELIVERED" },
        });
      } else if (
        allParcels.some((p) =>
          ["DISPATCHED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"].includes(p.status)
        )
      ) {
        await tx.salesOrder.update({
          where: { id: existing.orderId },
          data: { status: "PARTIALLY_DISPATCHED" },
        });
      }

      const auditAction =
        body.status === "DELIVERED"
          ? "DELIVER"
          : body.status === "DISPATCHED" ||
              body.status === "IN_TRANSIT" ||
              body.status === "OUT_FOR_DELIVERY"
            ? "DISPATCH"
            : body.status === "CANCELLED"
              ? "CANCEL"
              : "UPDATE";

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
          businessUnit: "SBD",
          action: auditAction,
          entityType: "PARCEL",
          entityId: parcel.id,
          description:
            `SBD parcel ${parcel.parcelNumber} for order ${existing.order.orderNumber} changed from ${existing.status} to ${body.status}.`,
          beforeData: {
            status: existing.status,
            carrierName: existing.carrierName,
            trackingNumber: existing.trackingNumber,
            deliveryNotes: existing.deliveryNotes,
            failureReason: existing.failureReason,
            estimatedDelivery: existing.estimatedDelivery?.toISOString() ?? null,
          },
          afterData: {
            orderId: existing.orderId,
            orderNumber: existing.order.orderNumber,
            parcelNumber: parcel.parcelNumber,
            status: parcel.status,
            carrierName: parcel.carrierName,
            trackingNumber: parcel.trackingNumber,
            deliveryNotes: parcel.deliveryNotes,
            failureReason: parcel.failureReason,
            estimatedDelivery: parcel.estimatedDelivery?.toISOString() ?? null,
            dispatchedAt: parcel.dispatchedAt?.toISOString() ?? null,
            deliveredAt: parcel.deliveredAt?.toISOString() ?? null,
          },
        },
      });

      return parcel;
    });

    return NextResponse.json({ success: true, parcel: updated });
  } catch (error) {
    console.error("SBD parcel status error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to update parcel status.",
      },
      { status: 500 }
    );
  }
}
