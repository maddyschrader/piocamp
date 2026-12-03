import Link from "next/link";
import { Card } from "@/components/ui/card";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";

export default async function ProgramsListPage() {
  const { organization } = await requireCampStaff();

  const programs = await prisma.program.findMany({
    where: { organizationId: organization.id },
    include: { _count: { select: { sessions: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-neutral-900">Programs & Sessions</h1>
        <Link
          href="/camp-portal/programs/new"
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          New program
        </Link>
      </div>

      <div className="mt-6 space-y-4">
        {programs.map((program) => (
          <Link key={program.id} href={`/camp-portal/programs/${program.id}`}>
            <Card className="flex items-center justify-between transition-shadow hover:shadow-md">
              <div>
                <p className="font-medium text-neutral-900">{program.title}</p>
                <p className="text-sm text-neutral-500">
                  {program._count.sessions} session{program._count.sessions === 1 ? "" : "s"} · Ages{" "}
                  {program.ageMin}–{program.ageMax}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  program.isPublished ? "bg-brand-100 text-brand-700" : "bg-neutral-200 text-neutral-700"
                }`}
              >
                {program.isPublished ? "Published" : "Draft"}
              </span>
            </Card>
          </Link>
        ))}
        {programs.length === 0 && (
          <p className="text-neutral-500">
            No programs yet.{" "}
            <Link href="/camp-portal/programs/new" className="text-brand-700 hover:underline">
              Create your first one
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}
