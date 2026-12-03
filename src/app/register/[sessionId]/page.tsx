import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requireUser, formatCents, formatDateRange } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { registerCamperAction } from "./actions";

export default async function RegisterPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const user = await requireUser();
  const { sessionId } = await params;

  const session = await prisma.campSession.findUnique({
    where: { id: sessionId },
    include: { program: { include: { organization: true } } },
  });
  if (!session) notFound();

  const campers = await prisma.camper.findMany({ where: { familyUserId: user.id } });

  return (
    <main className="mx-auto max-w-2xl flex-1 px-6 py-12">
      <h1 className="text-2xl font-bold text-neutral-900">Register for {session.program.title}</h1>
      <p className="mt-1 text-neutral-600">
        {session.name} · {formatDateRange(session.startDate, session.endDate)}
      </p>

      <Card className="mt-6">
        {campers.length === 0 ? (
          <div>
            <p className="text-neutral-700">You need to add a camper before registering.</p>
            <Link href="/account/campers/new" className="mt-2 inline-block text-brand-700 hover:underline">
              Add a camper →
            </Link>
          </div>
        ) : (
          <form action={registerCamperAction} className="space-y-4">
            <input type="hidden" name="sessionId" value={session.id} />
            <div>
              <p className="mb-2 text-sm font-medium text-neutral-700">Who is this registration for?</p>
              <div className="space-y-2">
                {campers.map((camper, i) => (
                  <label key={camper.id} className="flex items-center gap-2 rounded-md border border-neutral-300 p-3">
                    <input type="radio" name="camperId" value={camper.id} defaultChecked={i === 0} required />
                    <span>
                      {camper.firstName} {camper.lastName}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 pt-4">
              <span className="text-neutral-600">Total due</span>
              <span className="text-lg font-semibold text-brand-700">{formatCents(session.priceCents)}</span>
            </div>

            <Button type="submit" className="w-full">
              Continue to payment
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
