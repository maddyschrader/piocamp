import { notFound } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { formatCents, formatDateRange } from "@/lib/auth-helpers";

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; programSlug: string }>;
}) {
  const { orgSlug, programSlug } = await params;

  const program = await prisma.program.findFirst({
    where: {
      slug: programSlug,
      isPublished: true,
      organization: { slug: orgSlug, status: "APPROVED" },
    },
    include: {
      organization: true,
      sessions: { orderBy: { startDate: "asc" } },
    },
  });

  if (!program) notFound();

  return (
    <main className="mx-auto max-w-4xl flex-1 px-6 py-12">
      <Link href="/camps" className="text-sm text-brand-700 hover:underline">
        ← Back to all camps
      </Link>

      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-brand-700">
        {program.category.replace(/_/g, " ")}
      </p>
      <h1 className="mt-1 text-3xl font-bold text-neutral-900">{program.title}</h1>
      <p className="mt-1 text-neutral-500">
        Run by{" "}
        <Link href={`/camps?org=${program.organization.slug}`} className="text-brand-700 hover:underline">
          {program.organization.name}
        </Link>{" "}
        · {program.locationName}, {program.city}, {program.state}
      </p>
      <p className="mt-1 text-sm text-neutral-500">
        Ages {program.ageMin}–{program.ageMax}
      </p>

      <p className="mt-6 whitespace-pre-line text-neutral-700">{program.description}</p>

      <h2 className="mt-10 text-xl font-semibold text-neutral-900">Available sessions</h2>
      <div className="mt-4 space-y-4">
        {program.sessions.map((session) => {
          const spotsTaken = 0; // computed via registrations count in a follow-up pass
          const spotsLeft = session.capacity - spotsTaken;
          return (
            <Card key={session.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-neutral-900">{session.name}</p>
                <p className="text-sm text-neutral-500">{formatDateRange(session.startDate, session.endDate)}</p>
                <p className="text-sm text-neutral-500">
                  {session.dailyStartTime}–{session.dailyEndTime} daily · {spotsLeft} spots left
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-lg font-semibold text-brand-700">{formatCents(session.priceCents)}</span>
                <LinkButton href={`/register/${session.id}`}>Register</LinkButton>
              </div>
            </Card>
          );
        })}
        {program.sessions.length === 0 && (
          <p className="text-neutral-500">No sessions scheduled yet — check back soon.</p>
        )}
      </div>
    </main>
  );
}
