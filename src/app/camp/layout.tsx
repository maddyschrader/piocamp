import type { Metadata } from "next";
import { PortalShell } from "@/components/layout/portal-shell";
import type { PortalNavItem } from "@/components/layout/portal-nav";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: { default: "Camp Portal", template: "%s · Camp Portal · PioCamp" } };

const nav: PortalNavItem[] = [
  { href: "/camp", label: "Dashboard" },
  { href: "/camp/programs", label: "Programs & sessions", phase: 5 },
  { href: "/camp/registrations", label: "Registrations", phase: 5 },
  { href: "/camp/rosters", label: "Rosters & check-in", phase: 5 },
  { href: "/camp/messages", label: "Messages", phase: 5 },
  { href: "/camp/reports", label: "Reports", phase: 5 },
  { href: "/camp/settings", label: "Team & settings", phase: 5 },
];

export default async function CampLayout({ children }: { children: React.ReactNode }) {
  const profile = await requirePortal("camp");
  return (
    <PortalShell portalName="Camp Portal" tone="camp" homeHref="/camp" navItems={nav} profile={profile}>
      {children}
    </PortalShell>
  );
}
