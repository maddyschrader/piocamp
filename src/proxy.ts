import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";

export async function proxy(request: NextRequest) {
  const session = await auth();
  const { pathname } = request.nextUrl;

  const isCampPortal = pathname.startsWith("/camp-portal");
  const isFamilyPortal = pathname.startsWith("/account");
  const isPlatformAdmin = pathname.startsWith("/platform-admin");

  if ((isCampPortal || isFamilyPortal || isPlatformAdmin) && !session?.user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isCampPortal && session?.user.role === "FAMILY") {
    return NextResponse.redirect(new URL("/account", request.url));
  }

  if (isPlatformAdmin && session?.user.role !== "PLATFORM_ADMIN") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/camp-portal/:path*", "/account/:path*", "/platform-admin/:path*"],
};
