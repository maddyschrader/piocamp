import Link from "next/link";
import { Card } from "@/components/ui/card";
import { requireCampStaff } from "@/lib/camp-portal";
import { formatDateRange } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export default async function RosterOverviewPage() {
  const { organization } = await requireCampStaff();

  const sessions = await prisma.campSession.findMany({
    where: {
      program: { organizationId: organization.id },
      endDate: { gte: new Date(new Date().setDate(new Date().getDate() - 14)) },
    },
    include: { program: true, _count: { select: { registrations: true } } },
    orderBy: { startDate: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-neutral-900">Roster & Attendance</h1>
      <div className="mt-6 space-y-3">
        {sessions.map((session) => (
          <Link key={session.id} href={`/camp-portal/roster/${session.id}`}>
            <Card className="flex items-center justify-between transition-shadow hover:shadow-md">
              <div>
                <p className="font-medium text-neutral-900">{session.program.title}</p>
                <p className="text-sm text-neutral-500">
                  {session.name} · {formatDateRange(session.startDate, session.endDate)}
                </p>
              </div>
              <p className="text-sm text-neutral-600">{session._count.registrations} registered</p>
            </Card>
          </Link>
        ))}
        {sessions.length === 0 && <p className="text-neutral-500">No active or recent sessions.</p>}
      </div>
    </div>
  );
}
