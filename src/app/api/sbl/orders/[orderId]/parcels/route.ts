
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type RouteContext = {
  params: Promise<{
    orderId: string;
  }>;
};

type ParcelItemInput = {
  orderItemId: string;
  quantity: number;
};

export async function GET(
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
        { message: "You cannot access SBL parcels." },
        { status: 403 }
      );
    }

    const { orderId } = await context.params;

    const order = await prisma.salesOrder.findFirst({
      where: {
        id: orderId,
        businessUnit: "SBL",
      },
      select: {
        id: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { message: "SBL order not found." },
        { status: 404 }
      );
    }

    const parcels = await prisma.orderParcel.findMany({
      where: {
        orderId,
      },
      include: {
        items: {
          include: {
            orderItem: {
              select: {
                id: true,
                bookTitle: true,
                isbn: true,
                quantity: true,
              },
            },
          },
        },
      },
      orderBy: {
        parcelNumber: "asc",
      },
    });

    return NextResponse.json({
      success: true,
      data: parcels,
    });
  } catch (error) {
    console.error("SBL parcel listing error:", error);

    return NextResponse.json(
      { message: "Unable to load parcels." },
      { status: 500 }
    );
  }
}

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
        { message: "You cannot create SBL parcels." },
        { status: 403 }
      );
    }

    const { orderId } = await context.params;
    const body = await request.json();

    const deliveryMethod = body.deliveryMethod;
    const carrierName =
      typeof body.carrierName === "string"
        ? body.carrierName.trim()
        : null;

    const notes =
      typeof body.deliveryNotes === "string"
        ? body.deliveryNotes.trim()
        : null;

    const items = body.items as ParcelItemInput[];

    const validMethods = [
      "INDIA_POST",
      "APSRTC",
      "SHOP_PICKUP",
    ];

    if (!validMethods.includes(deliveryMethod)) {
      return NextResponse.json(
        { message: "Select a valid delivery method." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return NextResponse.json(
        { message: "Add at least one book to the parcel." },
        { status: 400 }
      );
    }

    const seenItems = new Set<string>();

    for (const item of items) {
      if (
        typeof item.orderItemId !== "string" ||
        !item.orderItemId ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return NextResponse.json(
          { message: "Invalid parcel book or quantity." },
          { status: 400 }
        );
      }

      if (seenItems.has(item.orderItemId)) {
        return NextResponse.json(
          { message: "Do not add the same order item twice." },
          { status: 400 }
        );
      }

      seenItems.add(item.orderItemId);
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const order = await tx.salesOrder.findFirst({
          where: {
            id: orderId,
            businessUnit: "SBL",
          },
          include: {
            items: true,
            stockReservation: {
              include: {
                items: {
                  include: {
                    stock: true,
                  },
                },
              },
            },
            parcels: {
              select: {
                parcelNumber: true,
                items: {
                  select: {
                    orderItemId: true,
                    quantity: true,
                  },
                },
              },
            },
          },
        });

        if (!order) {
          throw new Error("SBL order not found.");
        }

        if (
          !["CONFIRMED", "PROCESSING", "PARTIALLY_DISPATCHED"].includes(
            order.status
          )
        ) {
          throw new Error(
            "Only confirmed or processing orders can be packed."
          );
        }

        const reservation = order.stockReservation;

        if (
          !reservation ||
          !["ACTIVE", "PARTIALLY_CONSUMED"].includes(
            reservation.status
          )
        ) {
          throw new Error(
            "An active stock reservation is required before packing."
          );
        }

        const nextParcelNumber =
          order.parcels.reduce(
            (maximum, parcel) =>
              Math.max(maximum, parcel.parcelNumber),
            0
          ) + 1;

        const existingPacked = new Map<string, number>();

        for (const parcel of order.parcels) {
          for (const parcelItem of parcel.items) {
            existingPacked.set(
              parcelItem.orderItemId,
              (existingPacked.get(parcelItem.orderItemId) || 0) +
                parcelItem.quantity
            );
          }
        }

        const reservationByOrderItem = new Map(
          reservation.items.map((item) => [
            item.orderItemId,
            item,
          ])
        );

        const preparedItems: {
          orderItemId: string;
          quantity: number;
          reservationItemId: string;
          stockId: string;
          bookTitle: string;
        }[] = [];

        for (const input of items) {
          const orderItem = order.items.find(
            (item) => item.id === input.orderItemId
          );

          if (!orderItem) {
            throw new Error(
              "A selected book does not belong to this order."
            );
          }

          const alreadyPacked =
            existingPacked.get(orderItem.id) || 0;

          const remainingOrderQty =
            orderItem.quantity - alreadyPacked;

          if (input.quantity > remainingOrderQty) {
            throw new Error(
              `Only ${remainingOrderQty} units of "${orderItem.bookTitle}" remain available for packing.`
            );
          }

          const reservationItem =
            reservationByOrderItem.get(orderItem.id);

          if (!reservationItem) {
            throw new Error(
              `Stock reservation missing for "${orderItem.bookTitle}".`
            );
          }

          const remainingReserved =
            reservationItem.reservedQuantity -
            reservationItem.packedQuantity -
            reservationItem.releasedQuantity;

          if (input.quantity > remainingReserved) {
            throw new Error(
              `Insufficient reserved stock for "${orderItem.bookTitle}".`
            );
          }

          if (
            reservationItem.stock.location !== "SBL"
          ) {
            throw new Error(
              "SBL orders can only be packed from SBL stock."
            );
          }

          preparedItems.push({
            orderItemId: orderItem.id,
            quantity: input.quantity,
            reservationItemId: reservationItem.id,
            stockId: reservationItem.stockId,
            bookTitle: orderItem.bookTitle,
          });
        }

        const parcel = await tx.orderParcel.create({
          data: {
            orderId: order.id,
            parcelNumber: nextParcelNumber,
            deliveryMethod,
            carrierName:
              carrierName || null,
            trackingCode: randomUUID(),
            packedById: user.id,
            deliveryNotes: notes || null,
            status: "PACKED",
            items: {
              create: preparedItems.map((item) => ({
                orderItemId: item.orderItemId,
                quantity: item.quantity,
              })),
            },
          },
        });

        for (const item of preparedItems) {
          const stockUpdate = await tx.stock.updateMany({
            where: {
              id: item.stockId,
              reservedQty: {
                gte: item.quantity,
              },
            },
            data: {
              reservedQty: {
                decrement: item.quantity,
              },
              packedPendingDispatchQty: {
                increment: item.quantity,
              },
            },
          });

          if (stockUpdate.count !== 1) {
            throw new Error(
              `Stock changed while packing "${item.bookTitle}". Please retry.`
            );
          }

          await tx.stockReservationItem.update({
            where: {
              id: item.reservationItemId,
            },
            data: {
              packedQuantity: {
                increment: item.quantity,
              },
            },
          });
        }

        await tx.salesOrder.update({
          where: {
            id: order.id,
          },
          data: {
            status: "PROCESSING",
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: user.id,
            actorName: user.name,
            actorRole: user.role,
            businessUnit: "SBL",
            action: "CREATE",
            entityType: "PARCEL",
            entityId: parcel.id,
            description:
              `Created parcel ${nextParcelNumber} for SBL order ${order.orderNumber}.`,
            afterData: {
              orderId: order.id,
              parcelNumber: nextParcelNumber,
              deliveryMethod,
              carrierName: carrierName || null,
              items: preparedItems.map((item) => ({
                orderItemId: item.orderItemId,
                bookTitle: item.bookTitle,
                quantity: item.quantity,
              })),
            },
          },
        });

        return tx.orderParcel.findUnique({
          where: {
            id: parcel.id,
          },
          include: {
            items: {
              include: {
                orderItem: {
                  select: {
                    bookTitle: true,
                    isbn: true,
                  },
                },
              },
            },
          },
        });
      },
      {
        isolationLevel: "Serializable",
      }
    );

    return NextResponse.json({
      success: true,
      message: "Parcel created and stock moved to packed status.",
      data: result,
    });
  } catch (error) {
    console.error("SBL parcel creation error:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unable to create parcel.",
      },
      { status: 400 }
    );
  }
}
