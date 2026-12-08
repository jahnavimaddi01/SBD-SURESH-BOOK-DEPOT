
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const user = await getSession();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Please log in.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        canUseSbdPos: user.canUseSbdPos,
        canVerifySbdPayments: user.canVerifySbdPayments,
        canManageSbdOrders: user.canManageSbdOrders,
        canDispatchSbdOrders: user.canDispatchSbdOrders,
        canManageSbdInventory: user.canManageSbdInventory,
        canExecuteApprovedSettlements:
          user.canExecuteApprovedSettlements,
      },
    });
  } catch (error) {
    console.error("Session lookup error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to verify your session.",
      },
      { status: 500 }
    );
  }
}
