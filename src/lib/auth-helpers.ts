import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function requireUser() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return session.user;
}

export async function requireOrgMembership(organizationId: string) {
  const user = await requireUser();
  if (user.role === "PLATFORM_ADMIN") return { user, role: "OWNER" as const };

  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId: user.id } },
  });
  if (!membership) redirect("/camp-portal");
  return { user, role: membership.role };
}

export async function requirePlatformAdmin() {
  const user = await requireUser();
  if (user.role !== "PLATFORM_ADMIN") redirect("/");
  return user;
}

export function formatCents(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function formatDateRange(start: Date, end: Date) {
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}
