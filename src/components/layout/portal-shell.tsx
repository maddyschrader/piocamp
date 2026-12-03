import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import type { SessionProfile } from "@/lib/auth/session";
import { cn } from "@/lib/utils";
import { MobileMenu } from "./mobile-menu";
import { PortalNav, type PortalNavItem } from "./portal-nav";
import { SignOutButton } from "./sign-out-button";
import { SkipLink } from "./skip-link";

/** Back-office shell shared by the Camp Portal and Admin Console. */
export function PortalShell({
  portalName,
  tone,
  homeHref,
  navItems,
  profile,
  children,
}: {
  portalName: string;
  tone: "camp" | "admin";
  homeHref: string;
  navItems: PortalNavItem[];
  profile: SessionProfile;
  children: React.ReactNode;
}) {
  const sidebarBg = tone === "admin" ? "bg-[#111b30]" : "bg-navy";
  const who = profile.fullName ?? profile.email;

  return (
    <div className="min-h-dvh md:flex">
      <SkipLink />
      {/* Desktop sidebar */}
      <aside className={cn("on-dark hidden w-64 shrink-0 flex-col gap-6 p-5 md:flex", sidebarBg)}>
        <Link href={homeHref} className="rounded-md" aria-label={`${portalName} home`}>
          <Logo onDark />
        </Link>
        <Badge variant={tone === "admin" ? "teal" : "amber"} className="self-start">
          {portalName}
        </Badge>
        <PortalNav items={navItems} label={portalName} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            "md:text-navy relative flex h-16 items-center justify-between gap-3 px-4 text-white md:bg-white",
            sidebarBg,
          )}
        >
          <Link href={homeHref} className="rounded-md md:hidden" aria-label={`${portalName} home`}>
            <Logo onDark />
          </Link>
          <p className="text-muted hidden truncate text-sm md:block">
            Signed in as <span className="text-navy font-semibold">{who}</span>
          </p>
          <div className="hidden md:block">
            <SignOutButton />
          </div>
          <MobileMenu label={`${portalName} menu`}>
            <div className={cn("on-dark -m-4 p-4", sidebarBg)}>
              <p className="mb-3 truncate text-sm text-white/85">Signed in as {who}</p>
              <PortalNav items={navItems} label={`${portalName} (mobile)`} />
              <div className="mt-3">
                <SignOutButton onDark />
              </div>
            </div>
          </MobileMenu>
        </header>
        <main id="main" className="flex-1 px-4 py-8 md:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
