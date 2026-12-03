import Link from "next/link";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { requireUser, formatCents } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export default async function AccountOverviewPage() {
  const user = await requireUser();

  const [campers, upcomingRegistrations] = await Promise.all([
    prisma.camper.findMany({ where: { familyUserId: user.id } }),
    prisma.registration.findMany({
      where: {
        camper: { familyUserId: user.id },
        status: { in: ["CONFIRMED", "PENDING_PAYMENT", "WAITLISTED"] },
      },
      include: { camper: true, session: { include: { program: true } } },
      orderBy: { session: { startDate: "asc" } },
      take: 5,
    }),
  ]);

  const organizationIds = [
    ...new Set(upcomingRegistrations.map((r) => r.session.program.organizationId)),
  ];
  const announcements = organizationIds.length
    ? await prisma.announcement.findMany({
        where: { organizationId: { in: organizationIds } },
        include: { organization: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      })
    : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Welcome back{user.name ? `, ${user.name}` : ""}</h1>
        <p className="mt-1 text-neutral-600">Manage your campers and registrations.</p>
      </div>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900">Your campers</h2>
          <LinkButton href="/account/campers/new" variant="secondary">
            Add a camper
          </LinkButton>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {campers.map((camper) => (
            <Card key={camper.id}>
              <p className="font-medium text-neutral-900">
                {camper.firstName} {camper.lastName}
              </p>
              <p className="text-sm text-neutral-500">
                Born {new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(camper.dateOfBirth)}
              </p>
            </Card>
          ))}
          {campers.length === 0 && (
            <p className="text-neutral-500">
              No campers added yet.{" "}
              <Link href="/account/campers/new" className="text-brand-700 hover:underline">
                Add your first camper
              </Link>{" "}
              to start registering for camps.
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-neutral-900">Upcoming registrations</h2>
        <div className="mt-4 space-y-3">
          {upcomingRegistrations.map((reg) => (
            <Card key={reg.id} className="flex items-center justify-between">
              <div>
                <p className="font-medium text-neutral-900">{reg.session.program.title}</p>
                <p className="text-sm text-neutral-500">
                  {reg.camper.firstName} {reg.camper.lastName} · {reg.session.name}
                </p>
              </div>
              <div className="text-right">
                <StatusBadge status={reg.status} />
                <p className="mt-1 text-sm text-neutral-500">{formatCents(reg.priceCents)}</p>
              </div>
            </Card>
          ))}
          {upcomingRegistrations.length === 0 && (
            <p className="text-neutral-500">
              No registrations yet.{" "}
              <Link href="/camps" className="text-brand-700 hover:underline">
                Browse camps
              </Link>{" "}
              to get started.
            </p>
          )}
        </div>
      </section>
      {announcements.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-neutral-900">Announcements</h2>
          <div className="mt-4 space-y-3">
            {announcements.map((a) => (
              <Card key={a.id}>
                <p className="text-xs font-medium text-brand-700">{a.organization.name}</p>
                <p className="mt-1 font-medium text-neutral-900">{a.title}</p>
                <p className="mt-1 text-sm text-neutral-600">{a.body}</p>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    CONFIRMED: "bg-brand-100 text-brand-700",
    PENDING_PAYMENT: "bg-amber-100 text-amber-800",
    WAITLISTED: "bg-neutral-200 text-neutral-700",
  };
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${styles[status] ?? ""}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}
