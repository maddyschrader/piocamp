import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

export default async function Home() {
  const categoryCounts = await prisma.program.groupBy({
    by: ["category"],
    where: { isPublished: true, organization: { status: "APPROVED" } },
    _count: true,
  });

  return (
    <main className="flex-1">
      <section className="bg-brand-700 text-white">
        <div className="mx-auto max-w-6xl px-6 py-20 text-center">
          <h1 className="text-4xl font-bold sm:text-5xl">One application. Every Colorado camp.</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-brand-100">
            Browse camps from dozens of Colorado organizations, register your kids, sign waivers, and pay —
            all in one place. No more juggling a different login for every camp.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <LinkButton href="/camps" variant="secondary" className="bg-white">
              Browse camps
            </LinkButton>
            <LinkButton
              href="/signup?role=camp"
              variant="ghost"
              className="border border-white text-white hover:bg-brand-600"
            >
              I run a camp
            </LinkButton>
          </div>
        </div>
      </section>

      {categoryCounts.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-2xl font-semibold text-neutral-900">Explore by category</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categoryCounts.map((c) => (
              <Card key={c.category} className="text-center">
                <p className="text-sm font-medium text-neutral-500">{formatCategory(c.category)}</p>
                <p className="mt-1 text-2xl font-bold text-brand-700">{c._count}</p>
              </Card>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function formatCategory(category: string) {
  return category
    .toLowerCase()
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}
