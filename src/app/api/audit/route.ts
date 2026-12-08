import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type BusinessUnit = "SBD" | "SBL";

export async function GET(request: Request) {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please log in." },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const requestedUnit = url.searchParams.get("unit") || "ALL";

    let allowedUnits: string[];
    let effectiveUnit: string;

    if (user.role === "OWNER") {
      allowedUnits = ["ALL", "SBD", "SBL"];
      effectiveUnit = requestedUnit;
    } else if (user.role === "SBD_STAFF") {
      allowedUnits = ["SBD"];
      effectiveUnit = "SBD";
    } else {
      // PARTNER and SBL_STAFF can only view SBL history.
      allowedUnits = ["SBL"];
      effectiveUnit = "SBL";
    }

    if (!["ALL", "SBD", "SBL"].includes(effectiveUnit)) {
      return NextResponse.json(
        { success: false, message: "Invalid business unit." },
        { status: 400 }
      );
    }

    const where =
      effectiveUnit === "ALL"
        ? {
            businessUnit: {
              in: ["SBD", "SBL"] as BusinessUnit[],
            },
          }
        : {
            businessUnit: effectiveUnit as BusinessUnit,
          };

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        actorName: true,
        actorRole: true,
        businessUnit: true,
        action: true,
        entityType: true,
        entityId: true,
        description: true,
        beforeData: true,
        afterData: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      logs,
      allowedUnits,
      selectedUnit: effectiveUnit,
    });
  } catch (error) {
    console.error("Audit history error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load audit history." },
      { status: 500 }
    );
  }
}
