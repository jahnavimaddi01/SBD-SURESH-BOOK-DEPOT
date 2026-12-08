
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = {
  params: Promise<{
    parcelId: string;
  }>;
};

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

    if (
      user.role === "SBD_STAFF" ||
      user.role === "SBL_STAFF"
    ) {
      return NextResponse.json(
        { message: "You do not have permission to dispatch SBL parcels." },
        { status: 403 }
      );
    }

    const { parcelId } = await context.params;
    const body = await request.json();

    const trackingNumber =
      typeof body.trackingNumber === "string"
        ? body.trackingNumber.trim()
        : "";

    const carrierName =
      typeof body.carrierName === "string"
        ? body.carrierName.trim()
        : "";

    const estimatedDelivery = body.estimatedDelivery
      ? new Date(body.estimatedDelivery)
      : null;

    if (
      !["INDIA_POST", "APSRTC", "SHOP_PICKUP"].includes(
        body.deliveryMethod
      )
    ) {
      return NextResponse.json(
        { message: "Invalid delivery method." },
        { status: 400 }
      );
    }

    if (
      body.deliveryMethod !== "SHOP_PICKUP" &&
      !trackingNumber
    ) {
      return NextResponse.json(
        { message: "Tracking number is required for courier dispatch." },
        { status: 400 }
      );
    }

    if (
      estimatedDelivery &&
      Number.isNaN(estimatedDelivery.getTime())
    ) {
      return NextResponse.json(
        { message: "Invalid estimated delivery date." },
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
                stockReservation: {
                  include: {
                    items: true,
                  },
                },
              },
            },
            items: {
              include: {
                orderItem: true,
              },
            },
          },
        });

        if (!parcel) {
          throw new Error("SBL parcel not found.");
        }

        if (parcel.status !== "PACKED") {
          throw new Error(
            "Only packed parcels can be dispatched."
          );
        }

        if (parcel.deliveryMethod !== body.deliveryMethod) {
          throw new Error(
            "Delivery method cannot be changed during dispatch."
          );
        }

        const order = parcel.order;
        const reservation = order.stockReservation;

        if (!reservation) {
          throw new Error("Order stock reservation not found.");
        }

        // Deduct stock only when this parcel is dispatched.
        for (const item of parcel.items) {
          const reservationItem =
            reservation.items.find(
              (entry) =>
                entry.orderItemId === item.orderItemId
            );

          if (!reservationItem) {
            throw new Error(
              `Reservation missing for ${item.orderItem.bookTitle}.`
            );
          }

          if (
            reservationItem.dispatchedQuantity +
              item.quantity >
            reservationItem.packedQuantity
          ) {
            throw new Error(
              `Invalid dispatched quantity for ${item.orderItem.bookTitle}.`
            );
          }

          const stockUpdate = await tx.stock.updateMany({
            where: {
              id: reservationItem.stockId,
              packedPendingDispatchQty: {
                gte: item.quantity,
              },
              quantity: {
                gte: item.quantity,
              },
            },
            data: {
              quantity: {
                decrement: item.quantity,
              },
              packedPendingDispatchQty: {
                decrement: item.quantity,
              },
            },
          });

          if (stockUpdate.count !== 1) {
            throw new Error(
              `Unable to deduct stock for ${item.orderItem.bookTitle}.`
            );
          }

          await tx.stockReservationItem.update({
            where: {
              id: reservationItem.id,
            },
            data: {
              dispatchedQuantity: {
                increment: item.quantity,
              },
            },
          });

          await tx.stockMovement.create({
            data: {
              bookId: item.orderItem.bookId,
              movementType: "SALE",
              source: "SBL",
              quantity: item.quantity,
              referenceType: "ORDER_PARCEL",
              referenceId: parcel.id,
              reason: `Parcel ${parcel.parcelNumber} dispatched for order ${order.orderNumber}`,
              performedById: user.id,
            },
          });
        }

        // Update the current parcel.
        const updatedParcel = await tx.orderParcel.update({
          where: {
            id: parcel.id,
          },
          data: {
            status: "DISPATCHED",
            trackingNumber: trackingNumber || null,
            carrierName: carrierName || null,
            estimatedDelivery,
            dispatchedById: user.id,
            dispatchedAt: new Date(),
          },
        });

        // IMPORTANT:
        // Count previously dispatched parcels, excluding the
        // current parcel. Then add the current parcel exactly once.
        const alreadyDispatchedStatuses = [
          "DISPATCHED",
          "IN_TRANSIT",
          "OUT_FOR_DELIVERY",
          "DELIVERED",
          "DELIVERY_FAILED",
        ];

        const allOrderItemsDispatched =
          order.items.every((orderItem) => {
            const previouslyDispatchedQuantity =
              order.parcels
                .filter(
                  (existingParcel) =>
                    existingParcel.id !== parcel.id &&
                    alreadyDispatchedStatuses.includes(
                      existingParcel.status
                    )
                )
                .reduce((total, existingParcel) => {
                  return (
                    total +
                    existingParcel.items
                      .filter(
                        (parcelItem) =>
                          parcelItem.orderItemId === orderItem.id
                      )
                      .reduce(
                        (sum, parcelItem) =>
                          sum + parcelItem.quantity,
                        0
                      )
                  );
                }, 0);

            const currentParcelQuantity =
              parcel.items
                .filter(
                  (parcelItem) =>
                    parcelItem.orderItemId === orderItem.id
                )
                .reduce(
                  (sum, parcelItem) =>
                    sum + parcelItem.quantity,
                  0
                );

            return (
              previouslyDispatchedQuantity +
                currentParcelQuantity >=
              orderItem.quantity
            );
          });

        const orderStatus = allOrderItemsDispatched
          ? "DISPATCHED"
          : "PARTIALLY_DISPATCHED";

        await tx.salesOrder.update({
          where: {
            id: order.id,
          },
          data: {
            status: orderStatus,
          },
        });

        // Record the dispatch in the SBL audit log.
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorName: user.name,
            actorRole: user.role,
            businessUnit: "SBL",
            action: "DISPATCH",
            entityType: "PARCEL",
            entityId: parcel.id,
            description:
              `Dispatched parcel ${parcel.parcelNumber} for order ${order.orderNumber}.`,
            afterData: {
              trackingNumber: trackingNumber || null,
              carrierName: carrierName || null,
              deliveryMethod: parcel.deliveryMethod,
              status: "DISPATCHED",
              orderStatus,
            },
          },
        });

        return updatedParcel;
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json({
      success: true,
      message: "Parcel dispatched successfully.",
      data: result,
    });
  } catch (error) {
    console.error("SBL parcel dispatch error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to dispatch parcel.",
      },
      { status: 400 }
    );
  }
}
