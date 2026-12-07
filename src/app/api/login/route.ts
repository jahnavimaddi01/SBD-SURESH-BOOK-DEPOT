
import { NextResponse } from "next/server";
import { verifyLogin } from "@/lib/auth";
import { createSession } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const username =
      typeof body.username === "string" ? body.username : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    if (!username.trim() || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter your username and password.",
        },
        { status: 400 }
      );
    }

    const user = await verifyLogin(username, password);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid username or password.",
        },
        { status: 401 }
      );
    }

    await createSession(user);

    return NextResponse.json({
      success: true,
      message: "Login successful.",
      user: {
        name: user.name,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to log in. Please try again.",
      },
      { status: 500 }
    );
  }
}
