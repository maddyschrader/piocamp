import Link from "next/link";
import { Card } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { formatCents } from "@/lib/auth-helpers";

export default async function CampsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; age?: string }>;
}) {
  const { category, age } = await searchParams;
  const ageNum = age ? Number(age) : undefined;

  const programs = await prisma.program.findMany({
    where: {
      isPublished: true,
      organization: { status: "APPROVED" },
      ...(category ? { category: category as never } : {}),
      ...(ageNum
        ? {
            ageMin: { lte: ageNum },
            ageMax: { gte: ageNum },
          }
        : {}),
    },
    include: {
      organization: true,
      sessions: { orderBy: { startDate: "asc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto max-w-6xl flex-1 px-6 py-12">
      <h1 className="text-3xl font-bold text-neutral-900">Browse Camps</h1>
      <p className="mt-2 text-neutral-600">{programs.length} camps available</p>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {programs.map((program) => {
          const firstSession = program.sessions[0];
          return (
            <Link key={program.id} href={`/camps/${program.organization.slug}/${program.slug}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                  {program.category.replace(/_/g, " ")}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-neutral-900">{program.title}</h2>
                <p className="mt-1 text-sm text-neutral-500">{program.organization.name}</p>
                <p className="mt-3 text-sm text-neutral-600 line-clamp-2">{program.description}</p>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-neutral-600">
                    Ages {program.ageMin}–{program.ageMax}
                  </span>
                  {firstSession && (
                    <span className="font-semibold text-brand-700">
                      From {formatCents(firstSession.priceCents)}
                    </span>
                  )}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {programs.length === 0 && (
        <p className="mt-12 text-center text-neutral-500">No camps match your filters yet.</p>
      )}
    </main>
  );
}
