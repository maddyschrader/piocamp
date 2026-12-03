import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/input";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";
import { logHealthEntryAction } from "./actions";

const LOG_TYPES = ["GENERAL_VISIT", "MEDICATION", "INJURY", "ILLNESS"];

export default async function HealthCenterPage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string }>;
}) {
  const { organization } = await requireCampStaff();
  const { sessionId } = await searchParams;

  const sessions = await prisma.campSession.findMany({
    where: { program: { organizationId: organization.id } },
    include: { program: true },
    orderBy: { startDate: "asc" },
  });
  const selectedSessionId = sessionId ?? sessions[0]?.id;

  const [campers, entries] = selectedSessionId
    ? await Promise.all([
        prisma.registration
          .findMany({
            where: { sessionId: selectedSessionId, status: "CONFIRMED" },
            include: { camper: true },
            orderBy: { camper: { lastName: "asc" } },
          })
          .then((regs) => regs.map((r) => r.camper)),
        prisma.healthLogEntry.findMany({
          where: { sessionId: selectedSessionId },
          include: { camper: true },
          orderBy: { loggedAt: "desc" },
        }),
      ])
    : [[], []];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Health Center</h1>
        <p className="mt-1 text-neutral-600">Log medication, injuries, illness, and general visits per session.</p>
      </div>

      <form method="GET" className="flex items-center gap-2">
        <Select name="sessionId" defaultValue={selectedSessionId} className="max-w-sm">
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.program.title} — {s.name}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary">
          View
        </Button>
      </form>

      {selectedSessionId && campers.length > 0 && (
        <Card className="max-w-xl">
          <h2 className="font-semibold text-neutral-900">Log a new entry</h2>
          <form action={logHealthEntryAction} className="mt-3 space-y-3">
            <input type="hidden" name="sessionId" value={selectedSessionId} />
            <Field label="Camper" htmlFor="camperId">
              <Select id="camperId" name="camperId" required>
                {campers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.firstName} {c.lastName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Type" htmlFor="type">
              <Select id="type" name="type" defaultValue="GENERAL_VISIT">
                {LOG_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.replace(/_/g, " ")}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Notes" htmlFor="notes">
              <Textarea id="notes" name="notes" rows={3} required />
            </Field>
            <Button type="submit" className="w-full">
              Log entry
            </Button>
          </form>
        </Card>
      )}

      <section>
        <h2 className="text-lg font-semibold text-neutral-900">Recent entries</h2>
        <div className="mt-4 space-y-2">
          {entries.map((entry) => (
            <Card key={entry.id}>
              <div className="flex items-center justify-between">
                <p className="font-medium text-neutral-900">
                  {entry.camper.firstName} {entry.camper.lastName}
                </p>
                <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">
                  {entry.type.replace(/_/g, " ")}
                </span>
              </div>
              <p className="mt-1 text-sm text-neutral-600">{entry.notes}</p>
              <p className="mt-1 text-xs text-neutral-400">
                {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(entry.loggedAt)}
              </p>
            </Card>
          ))}
          {entries.length === 0 && <p className="text-neutral-500">No health log entries for this session yet.</p>}
        </div>
      </section>
    </div>
  );
}
