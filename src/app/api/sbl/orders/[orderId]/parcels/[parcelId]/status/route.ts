
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = {
  params: Promise<{
    parcelId: string;
  }>;
};

const allowedStatuses = [
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "DELIVERY_FAILED",
];

export async function POST(
  request: Request,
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
        { message: "You cannot update SBL parcel delivery." },
        { status: 403 }
      );
    }

    const { parcelId } = await context.params;
    const body = await request.json();
    const newStatus = body.status;

    if (!allowedStatuses.includes(newStatus)) {
      return NextResponse.json(
        { message: "Invalid parcel status." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const parcel = await tx.orderParcel.findFirst({
          where: {
            id: parcelId,
            order: {
              businessUnit: "SBL",
            },
          },
          include: {
            order: {
              include: {
                items: true,
                parcels: {
                  include: {
                    items: true,
                  },
                },
              },
            },
            items: true,
          },
        });

        if (!parcel) {
          throw new Error("SBL parcel not found.");
        }

        if (parcel.status === "DELIVERED") {
          throw new Error("This parcel is already delivered.");
        }

        if (
          !["DISPATCHED", "IN_TRANSIT", "OUT_FOR_DELIVERY"].includes(
            parcel.status
          )
        ) {
          throw new Error(
            "Only dispatched parcels can have delivery updates."
          );
        }

        const allowedTransitions: Record<string, string[]> = {
          DISPATCHED: [
            "IN_TRANSIT",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "DELIVERY_FAILED",
          ],
          IN_TRANSIT: [
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "DELIVERY_FAILED",
          ],
          OUT_FOR_DELIVERY: [
            "IN_TRANSIT",
            "DELIVERED",
            "DELIVERY_FAILED",
          ],
        };

        if (
          !allowedTransitions[parcel.status]?.includes(newStatus)
        ) {
          throw new Error(
            `Cannot change parcel status from ${parcel.status} to ${newStatus}.`
          );
        }

        const updatedParcel = await tx.orderParcel.update({
          where: {
            id: parcel.id,
          },
          data: {
            status: newStatus,
            deliveryNotes:
              typeof body.deliveryNotes === "string"
                ? body.deliveryNotes.trim() || null
                : parcel.deliveryNotes,
            failureReason:
              newStatus === "DELIVERY_FAILED"
                ? typeof body.failureReason === "string"
                  ? body.failureReason.trim() || null
                  : null
                : parcel.failureReason,
            deliveredById:
              newStatus === "DELIVERED" ? user.id : undefined,
            deliveredAt:
              newStatus === "DELIVERED" ? new Date() : undefined,
          },
        });

        let orderDelivered = false;

        if (newStatus === "DELIVERED") {
          orderDelivered = parcel.order.items.every(
            (orderItem) => {
              const deliveredQuantity =
                parcel.order.parcels.reduce(
                  (total, existingParcel) => {
                    if (
                      existingParcel.id !== parcel.id &&
                      existingParcel.status !== "DELIVERED"
                    ) {
                      return total;
                    }

                    return (
                      total +
                      existingParcel.items
                        .filter(
                          (item) =>
                            item.orderItemId === orderItem.id
                        )
                        .reduce(
                          (sum, item) => sum + item.quantity,
                          0
                        )
                    );
                  },
                  0
                );

              return deliveredQuantity >= orderItem.quantity;
            }
          );

          if (orderDelivered) {
            await tx.salesOrder.update({
              where: {
                id: parcel.orderId,
              },
              data: {
                status: "DELIVERED",
              },
            });
          }
        }

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorName: user.name,
            actorRole: user.role,
            businessUnit: "SBL",
            action: newStatus === "DELIVERED" ? "DELIVER" : "UPDATE",
            entityType: "PARCEL",
            entityId: parcel.id,
            description:
              `Parcel ${parcel.parcelNumber} status changed to ${newStatus}.`,
            afterData: {
              parcelStatus: newStatus,
              orderDelivered,
              deliveryNotes: body.deliveryNotes || null,
              failureReason: body.failureReason || null,
            },
          },
        });

        return {
          parcel: updatedParcel,
          orderDelivered,
        };
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json({
      success: true,
      message: "Parcel delivery status updated successfully.",
      data: result,
    });
  } catch (error) {
    console.error("SBL parcel status error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to update parcel status.",
      },
      { status: 400 }
    );
  }
}
