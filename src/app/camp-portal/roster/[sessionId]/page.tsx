import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";
import { ensureAttendanceDayAction, markAttendanceAction } from "./actions";

export default async function SessionRosterPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { organization } = await requireCampStaff();
  const { sessionId } = await params;
  const { date } = await searchParams;

  const session = await prisma.campSession.findFirst({
    where: { id: sessionId, program: { organizationId: organization.id } },
    include: { program: true },
  });
  if (!session) notFound();

  const dateStr = date ?? new Date().toISOString().slice(0, 10);
  const attendanceDayId = await ensureAttendanceDayAction(sessionId, dateStr);

  const records = await prisma.attendanceRecord.findMany({
    where: { attendanceDayId },
    include: { camper: true },
    orderBy: { camper: { lastName: "asc" } },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-neutral-900">{session.program.title}</h1>
      <p className="text-sm text-neutral-500">{session.name}</p>

      <form className="mt-4 flex items-center gap-3" method="GET">
        <label className="text-sm font-medium text-neutral-700" htmlFor="date">
          Date:
        </label>
        <input
          id="date"
          name="date"
          type="date"
          defaultValue={dateStr}
          className="rounded-md border border-neutral-300 px-2 py-1 text-sm"
        />
        <Button type="submit" variant="secondary" className="px-3 py-1 text-xs">
          Go
        </Button>
      </form>

      <div className="mt-6 space-y-2">
        {records.map((record) => (
          <Card key={record.id} className="flex items-center justify-between py-3">
            <span className="font-medium text-neutral-900">
              {record.camper.firstName} {record.camper.lastName}
            </span>
            <div className="flex items-center gap-2">
              <StatusForm recordId={record.id} sessionId={sessionId} status="PRESENT" current={record.status} label="Present" />
              <StatusForm recordId={record.id} sessionId={sessionId} status="ABSENT" current={record.status} label="Absent" />
              <StatusForm recordId={record.id} sessionId={sessionId} status="LATE" current={record.status} label="Late" />
            </div>
          </Card>
        ))}
        {records.length === 0 && <p className="text-neutral-500">No confirmed registrations for this session yet.</p>}
      </div>
    </div>
  );
}

function StatusForm({
  recordId,
  sessionId,
  status,
  current,
  label,
}: {
  recordId: string;
  sessionId: string;
  status: string;
  current: string;
  label: string;
}) {
  const isActive = current === status;
  return (
    <form action={markAttendanceAction}>
      <input type="hidden" name="recordId" value={recordId} />
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="status" value={status} />
      <Button type="submit" variant={isActive ? "primary" : "secondary"} className="px-3 py-1 text-xs">
        {label}
      </Button>
    </form>
  );
}
