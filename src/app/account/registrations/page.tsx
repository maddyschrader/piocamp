import { Card } from "@/components/ui/card";
import { requireUser, formatCents } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export default async function RegistrationsPage() {
  const user = await requireUser();
  const registrations = await prisma.registration.findMany({
    where: { camper: { familyUserId: user.id } },
    include: { camper: true, session: { include: { program: { include: { organization: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-neutral-900">Registrations</h1>
      <div className="mt-6 space-y-3">
        {registrations.map((reg) => (
          <Card key={reg.id} className="flex items-center justify-between">
            <div>
              <p className="font-medium text-neutral-900">{reg.session.program.title}</p>
              <p className="text-sm text-neutral-500">
                {reg.session.program.organization.name} · {reg.camper.firstName} {reg.camper.lastName} ·{" "}
                {reg.session.name}
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">
                {reg.status.replace(/_/g, " ")}
              </span>
              <p className="mt-1 text-sm text-neutral-500">{formatCents(reg.priceCents)}</p>
            </div>
          </Card>
        ))}
        {registrations.length === 0 && <p className="text-neutral-500">No registrations yet.</p>}
      </div>
    </div>
  );
}
