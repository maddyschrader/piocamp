import { NextResponse, type NextRequest } from "next/server";
import { canAccessPortal, homePathForRole, loginPathForPortal, portalForPath } from "@/lib/auth/roles";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { supabase, user, getResponse } = await updateSession(request);
  const { pathname, search } = request.nextUrl;
  const portal = portalForPath(pathname);

  if (!portal) return getResponse();

  const redirect = (path: string) => {
    const url = request.nextUrl.clone();
    const [p, q] = path.split("?");
    url.pathname = p;
    url.search = q ? `?${q}` : "";
    const res = NextResponse.redirect(url);
    // Keep any refreshed auth cookies.
    getResponse()
      .cookies.getAll()
      .forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!user) {
    return redirect(`${loginPathForPortal[portal]}?next=${encodeURIComponent(pathname + search)}`);
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile) {
    return redirect(`${loginPathForPortal[portal]}?error=no-profile`);
  }
  if (!canAccessPortal(profile.role, portal)) {
    return redirect(homePathForRole(profile.role));
  }

  return getResponse();
}

export const config = {
  // Run on everything except static files and images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
