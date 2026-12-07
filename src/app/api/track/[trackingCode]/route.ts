import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    trackingCode: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext
) {
  try {
    const { trackingCode } = await context.params;

    if (!trackingCode || trackingCode.length < 20 || trackingCode.length > 100) {
      return NextResponse.json(
        { success: false, message: "Invalid tracking link." },
        { status: 400 }
      );
    }

    const parcel = await prisma.orderParcel.findUnique({
      where: { trackingCode },
      select: {
        parcelNumber: true,
        deliveryMethod: true,
        status: true,
        carrierName: true,
        trackingNumber: true,
        packedAt: true,
        dispatchedAt: true,
        estimatedDelivery: true,
        deliveredAt: true,
        order: {
          select: {
            orderNumber: true,
            businessUnit: true,
          },
        },
      },
    });

    if (!parcel || parcel.order.businessUnit !== "SBL") {
      return NextResponse.json(
        { success: false, message: "Tracking information not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        orderNumber: parcel.order.orderNumber,
        parcelNumber: parcel.parcelNumber,
        deliveryMethod: parcel.deliveryMethod,
        status: parcel.status,
        carrierName: parcel.carrierName,
        trackingNumber: parcel.trackingNumber,
        packedAt: parcel.packedAt,
        dispatchedAt: parcel.dispatchedAt,
        estimatedDelivery: parcel.estimatedDelivery,
        deliveredAt: parcel.deliveredAt,
      },
    });
  } catch (error) {
    console.error("Public tracking error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve tracking information.",
      },
      { status: 500 }
    );
  }
}