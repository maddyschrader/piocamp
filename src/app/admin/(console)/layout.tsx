import type { Metadata } from "next";
import { PortalShell } from "@/components/layout/portal-shell";
import type { PortalNavItem } from "@/components/layout/portal-nav";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · PioCamp" },
  robots: { index: false, follow: false },
};

const nav: PortalNavItem[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/pipeline", label: "Camp pipeline", phase: 6 },
  { href: "/admin/listings", label: "Unclaimed listings", phase: 6 },
  { href: "/admin/questions", label: "Question library", phase: 6 },
  { href: "/admin/users", label: "Users", phase: 6 },
  { href: "/admin/reviews", label: "Reviews", phase: 6 },
  { href: "/admin/commissions", label: "Commissions", phase: 6 },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requirePortal("admin");
  return (
    <PortalShell portalName="Admin Console" tone="admin" homeHref="/admin" navItems={nav} profile={profile}>
      {children}
    </PortalShell>
  );
}
