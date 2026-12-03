import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";
import { formatDateRange } from "@/lib/auth-helpers";
import { InviteStaffForm } from "./invite-staff-form";
import { assignStaffToSessionAction } from "./actions";

export default async function StaffPage() {
  const { organization } = await requireCampStaff();

  const [members, sessions] = await Promise.all([
    prisma.organizationMember.findMany({
      where: { organizationId: organization.id },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.campSession.findMany({
      where: { program: { organizationId: organization.id }, endDate: { gte: new Date() } },
      include: { program: true, staffAssignments: { include: { user: true } } },
      orderBy: { startDate: "asc" },
      take: 10,
    }),
  ]);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-neutral-900">Staff</h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-lg font-semibold text-neutral-900">Team members</h2>
          <div className="mt-4 space-y-2">
            {members.map((m) => (
              <Card key={m.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-neutral-900">{m.user.name ?? m.user.email}</p>
                  <p className="text-sm text-neutral-500">
                    {m.user.email} {m.title ? `· ${m.title}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">
                  {m.role}
                </span>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-neutral-900">Add a team member</h2>
          <Card className="mt-4">
            <InviteStaffForm />
          </Card>
        </section>
      </div>

      <section>
        <h2 className="text-lg font-semibold text-neutral-900">Session staffing</h2>
        <div className="mt-4 space-y-3">
          {sessions.map((session) => (
            <Card key={session.id}>
              <p className="font-medium text-neutral-900">{session.program.title}</p>
              <p className="text-sm text-neutral-500">
                {session.name} · {formatDateRange(session.startDate, session.endDate)}
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {session.staffAssignments.map((a) => (
                  <li key={a.id} className="rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-700">
                    {a.user.name ?? a.user.email} — {a.role}
                  </li>
                ))}
              </ul>
              <form action={assignStaffToSessionAction} className="mt-3 flex items-center gap-2">
                <input type="hidden" name="sessionId" value={session.id} />
                <Select name="userId" className="max-w-xs" required>
                  <option value="" disabled>
                    Choose team member
                  </option>
                  {members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.user.name ?? m.user.email}
                    </option>
                  ))}
                </Select>
                <input
                  name="role"
                  placeholder="e.g. Lead Counselor"
                  required
                  className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
                />
                <Button type="submit" variant="secondary" className="px-3 py-1 text-xs">
                  Assign
                </Button>
              </form>
            </Card>
          ))}
          {sessions.length === 0 && <p className="text-neutral-500">No upcoming sessions.</p>}
        </div>
      </section>
    </div>
  );
}
