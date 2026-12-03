import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { setOrganizationStatusAction } from "./actions";

export default async function PlatformAdminOrgsPage() {
  const organizations = await prisma.organization.findMany({
    include: { _count: { select: { programs: true, members: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-neutral-900">Organizations</h1>
      <div className="mt-6 space-y-4">
        {organizations.map((org) => (
          <Card key={org.id} className="flex items-center justify-between">
            <div>
              <p className="font-medium text-neutral-900">{org.name}</p>
              <p className="text-sm text-neutral-500">
                {org.contactEmail} · {org._count.programs} programs · {org._count.members} staff
              </p>
              <span
                className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[org.status]}`}
              >
                {org.status}
              </span>
            </div>
            <div className="flex gap-2">
              {org.status !== "APPROVED" && (
                <form action={setOrganizationStatusAction}>
                  <input type="hidden" name="organizationId" value={org.id} />
                  <input type="hidden" name="status" value="APPROVED" />
                  <Button type="submit" variant="primary" className="px-3 py-1 text-xs">
                    Approve
                  </Button>
                </form>
              )}
              {org.status !== "SUSPENDED" && (
                <form action={setOrganizationStatusAction}>
                  <input type="hidden" name="organizationId" value={org.id} />
                  <input type="hidden" name="status" value="SUSPENDED" />
                  <Button type="submit" variant="danger" className="px-3 py-1 text-xs">
                    Suspend
                  </Button>
                </form>
              )}
            </div>
          </Card>
        ))}
        {organizations.length === 0 && <p className="text-neutral-500">No organizations yet.</p>}
      </div>
    </div>
  );
}

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-brand-100 text-brand-700",
  SUSPENDED: "bg-red-100 text-red-800",
};
