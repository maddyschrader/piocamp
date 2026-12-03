import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";
import { createBunkAction, assignCamperToBunkAction } from "./actions";

export default async function BunksPage({
  searchParams,
}: {
  searchParams: Promise<{ sessionId?: string }>;
}) {
  const { organization } = await requireCampStaff();
  const { sessionId } = await searchParams;

  const [bunks, sessions] = await Promise.all([
    prisma.bunk.findMany({
      where: { organizationId: organization.id },
      include: { _count: { select: { assignments: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.campSession.findMany({
      where: { program: { organizationId: organization.id } },
      include: { program: true },
      orderBy: { startDate: "asc" },
    }),
  ]);

  const selectedSessionId = sessionId ?? sessions[0]?.id;

  const registrations = selectedSessionId
    ? await prisma.registration.findMany({
        where: { sessionId: selectedSessionId, status: "CONFIRMED" },
        include: { camper: true },
        orderBy: { camper: { lastName: "asc" } },
      })
    : [];

  const assignmentsBySessionAndCamper = selectedSessionId
    ? await prisma.bunkAssignment.findMany({ where: { sessionId: selectedSessionId } })
    : [];
  const bunkByCamperId = new Map(assignmentsBySessionAndCamper.map((a) => [a.camperId, a.bunkId]));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Bunks & Groups</h1>
        <p className="mt-1 text-neutral-600">Create cabins/groups and assign campers for a session.</p>
      </div>

      <section>
        <h2 className="text-lg font-semibold text-neutral-900">Bunks</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {bunks.map((bunk) => (
            <Card key={bunk.id}>
              <p className="font-medium text-neutral-900">{bunk.name}</p>
              <p className="text-sm text-neutral-500">
                {bunk._count.assignments}
                {bunk.capacity ? ` / ${bunk.capacity}` : ""} campers
              </p>
            </Card>
          ))}
        </div>
        <Card className="mt-4 max-w-sm">
          <form action={createBunkAction} className="space-y-3">
            <Field label="New bunk name" htmlFor="name">
              <Input id="name" name="name" placeholder="e.g. Eagle Cabin" required />
            </Field>
            <Field label="Capacity (optional)" htmlFor="capacity">
              <Input id="capacity" name="capacity" type="number" min={1} />
            </Field>
            <Button type="submit" variant="secondary" className="w-full">
              Add bunk
            </Button>
          </form>
        </Card>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-neutral-900">Assign campers</h2>
        <form method="GET" className="mt-3 flex items-center gap-2">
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

        <div className="mt-4 space-y-2">
          {registrations.map((reg) => (
            <Card key={reg.id} className="flex items-center justify-between py-3">
              <span className="font-medium text-neutral-900">
                {reg.camper.firstName} {reg.camper.lastName}
              </span>
              <form action={assignCamperToBunkAction} className="flex items-center gap-2">
                <input type="hidden" name="sessionId" value={selectedSessionId} />
                <input type="hidden" name="camperId" value={reg.camperId} />
                <Select name="bunkId" defaultValue={bunkByCamperId.get(reg.camperId) ?? ""} className="w-48">
                  <option value="" disabled>
                    Choose a bunk
                  </option>
                  {bunks.map((bunk) => (
                    <option key={bunk.id} value={bunk.id}>
                      {bunk.name}
                    </option>
                  ))}
                </Select>
                <Button type="submit" variant="secondary" className="px-3 py-1 text-xs">
                  Assign
                </Button>
              </form>
            </Card>
          ))}
          {sessions.length === 0 && <p className="text-neutral-500">No sessions yet.</p>}
          {sessions.length > 0 && registrations.length === 0 && (
            <p className="text-neutral-500">No confirmed campers in this session yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
