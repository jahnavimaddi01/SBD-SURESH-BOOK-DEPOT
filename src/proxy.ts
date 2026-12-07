
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "sbd_session";

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("Invalid SESSION_SECRET");
  }
  return new TextEncoder().encode(secret);
}

function isApiRequest(pathname: string) {
  return pathname.startsWith("/api/");
}

function unauthenticatedResponse(request: NextRequest) {
  if (isApiRequest(request.nextUrl.pathname)) {
    return NextResponse.json(
      { success: false, message: "Please log in." },
      { status: 401 }
    );
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

function forbiddenResponse(request: NextRequest, message: string) {
  if (isApiRequest(request.nextUrl.pathname)) {
    return NextResponse.json(
      { success: false, message },
      { status: 403 }
    );
  }
  return NextResponse.redirect(new URL("/", request.url));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public customer parcel tracking: no login required.
  if (
    pathname === "/track" ||
    pathname.startsWith("/api/track/")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (pathname === "/login" || pathname === "/api/login") {
    if (token) {
      try {
        await jwtVerify(token, getSecret());
        if (pathname === "/login") {
          return NextResponse.redirect(new URL("/", request.url));
        }
      } catch {
        // Invalid session: allow login.
      }
    }
    return NextResponse.next();
  }

  if (pathname === "/api/logout") {
    return NextResponse.next();
  }

  if (!token) {
    return unauthenticatedResponse(request);
  }

  try {
    const { payload } = await jwtVerify(token, getSecret());

    const user = payload.user as {
      role?: string;
      canUseSbdPos?: boolean;
      canVerifySbdPayments?: boolean;
      canManageSbdOrders?: boolean;
      canDispatchSbdOrders?: boolean;
      canManageSbdInventory?: boolean;
    };

    if (!user?.role) {
      return unauthenticatedResponse(request);
    }

    const ownerOnlyRoutes = ["/analytics", "/ai-insights", "/settings"];

    if (
      user.role !== "OWNER" &&
      ownerOnlyRoutes.some((route) => pathname.startsWith(route))
    ) {
      return forbiddenResponse(
        request,
        "Only the owner can access this section."
      );
    }

    if (user.role === "PARTNER") {
      const allowed = ["/godown", "/sbl"];

      if (!allowed.some((route) => pathname.startsWith(route))) {
        return forbiddenResponse(
          request,
          "You do not have permission to access this section."
        );
      }
    }

    if (user.role === "SBD_STAFF") {
      const permissions = [
        { route: "/pos", allowed: user.canUseSbdPos },
        { route: "/payments", allowed: user.canVerifySbdPayments },
        { route: "/orders", allowed: user.canManageSbdOrders },
        { route: "/dispatch", allowed: user.canDispatchSbdOrders },
        { route: "/inventory", allowed: user.canManageSbdInventory },
      ];

      const restricted = permissions.find((item) =>
        pathname.startsWith(item.route)
      );

      if (restricted && !restricted.allowed) {
        return forbiddenResponse(
          request,
          "You do not have permission to access this section."
        );
      }

      if (
        ["/analytics", "/ai-insights", "/settings", "/customers"].some(
          (route) => pathname.startsWith(route)
        )
      ) {
        return forbiddenResponse(
          request,
          "You do not have permission to access this section."
        );
      }
    }

    return NextResponse.next();
  } catch {
    const response = unauthenticatedResponse(request);
    response.cookies.delete(COOKIE_NAME);
    return response;
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
