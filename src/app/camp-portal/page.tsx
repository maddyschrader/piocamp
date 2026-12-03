import Link from "next/link";
import { Card } from "@/components/ui/card";
import { requireCampStaff } from "@/lib/camp-portal";
import { formatCents, formatDateRange } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export default async function CampPortalDashboard() {
  const { organization } = await requireCampStaff();

  const [programCount, upcomingSessions, confirmedCount, revenueCents] = await Promise.all([
    prisma.program.count({ where: { organizationId: organization.id } }),
    prisma.campSession.findMany({
      where: { program: { organizationId: organization.id }, startDate: { gte: new Date() } },
      include: { program: true, _count: { select: { registrations: true } } },
      orderBy: { startDate: "asc" },
      take: 5,
    }),
    prisma.registration.count({
      where: { session: { program: { organizationId: organization.id } }, status: "CONFIRMED" },
    }),
    prisma.orgPayout.aggregate({
      where: { organizationId: organization.id },
      _sum: { netAmountCents: true },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-neutral-900">Dashboard</h1>
        <Link
          href="/camp-portal/programs/new"
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          New program
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Programs" value={programCount} />
        <Stat label="Confirmed registrations" value={confirmedCount} />
        <Stat label="Net payouts" value={formatCents(revenueCents._sum.netAmountCents ?? 0)} />
        <Stat label="Upcoming sessions" value={upcomingSessions.length} />
      </div>

      <section>
        <h2 className="text-lg font-semibold text-neutral-900">Upcoming sessions</h2>
        <div className="mt-4 space-y-3">
          {upcomingSessions.map((session) => (
            <Card key={session.id} className="flex items-center justify-between">
              <div>
                <p className="font-medium text-neutral-900">{session.program.title}</p>
                <p className="text-sm text-neutral-500">
                  {session.name} · {formatDateRange(session.startDate, session.endDate)}
                </p>
              </div>
              <p className="text-sm text-neutral-600">
                {session._count.registrations}/{session.capacity} registered
              </p>
            </Card>
          ))}
          {upcomingSessions.length === 0 && (
            <p className="text-neutral-500">
              No upcoming sessions yet.{" "}
              <Link href="/camp-portal/programs/new" className="text-brand-700 hover:underline">
                Create your first program
              </Link>
              .
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-brand-700">{value}</p>
    </Card>
  );
}
