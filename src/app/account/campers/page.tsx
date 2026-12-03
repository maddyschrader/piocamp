import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export default async function CampersPage() {
  const user = await requireUser();
  const campers = await prisma.camper.findMany({
    where: { familyUserId: user.id },
    orderBy: { firstName: "asc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-neutral-900">My Campers</h1>
        <LinkButton href="/account/campers/new">Add a camper</LinkButton>
      </div>
      <div className="mt-6 space-y-4">
        {campers.map((camper) => (
          <Card key={camper.id}>
            <p className="font-medium text-neutral-900">
              {camper.firstName} {camper.lastName}
            </p>
            <p className="text-sm text-neutral-500">
              Born {new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(camper.dateOfBirth)}
            </p>
            {camper.allergies && <p className="mt-2 text-sm text-neutral-600">Allergies: {camper.allergies}</p>}
          </Card>
        ))}
        {campers.length === 0 && <p className="text-neutral-500">No campers added yet.</p>}
      </div>
    </div>
  );
}
