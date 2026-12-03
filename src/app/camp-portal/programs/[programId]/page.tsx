import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button, LinkButton } from "@/components/ui/button";
import { requireCampStaff } from "@/lib/camp-portal";
import { formatCents, formatDateRange } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { toggleProgramPublishedAction } from "./actions";

export default async function ProgramDetailPortalPage({ params }: { params: Promise<{ programId: string }> }) {
  const { organization } = await requireCampStaff();
  const { programId } = await params;

  const program = await prisma.program.findFirst({
    where: { id: programId, organizationId: organization.id },
    include: {
      sessions: {
        include: { _count: { select: { registrations: true } } },
        orderBy: { startDate: "asc" },
      },
    },
  });
  if (!program) notFound();

  return (
    <div>
      <Link href="/camp-portal/programs" className="text-sm text-brand-700 hover:underline">
        ← All programs
      </Link>

      <div className="mt-2 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{program.title}</h1>
          <p className="text-sm text-neutral-500">
            {program.locationName}, {program.city} · Ages {program.ageMin}–{program.ageMax}
          </p>
        </div>
        <form action={toggleProgramPublishedAction}>
          <input type="hidden" name="programId" value={program.id} />
          <Button type="submit" variant={program.isPublished ? "secondary" : "primary"}>
            {program.isPublished ? "Unpublish" : "Publish"}
          </Button>
        </form>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-neutral-900">Sessions</h2>
        <LinkButton href={`/camp-portal/programs/${program.id}/sessions/new`} variant="secondary">
          Add session
        </LinkButton>
      </div>
      <div className="mt-4 space-y-3">
        {program.sessions.map((session) => (
          <Card key={session.id} className="flex items-center justify-between">
            <div>
              <p className="font-medium text-neutral-900">{session.name}</p>
              <p className="text-sm text-neutral-500">{formatDateRange(session.startDate, session.endDate)}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-medium text-brand-700">{formatCents(session.priceCents)}</p>
              <p className="text-neutral-500">
                {session._count.registrations}/{session.capacity} registered
              </p>
            </div>
          </Card>
        ))}
        {program.sessions.length === 0 && (
          <p className="text-neutral-500">No sessions yet — add one so families can register.</p>
        )}
      </div>
    </div>
  );
}
