import { notFound } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { requireUser, formatCents } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export default async function CheckoutSuccessPage({ params }: { params: Promise<{ orderId: string }> }) {
  const user = await requireUser();
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { registrations: { include: { camper: true, session: { include: { program: true } } } } },
  });
  if (!order || order.familyUserId !== user.id) notFound();

  return (
    <main className="mx-auto max-w-xl flex-1 px-6 py-12 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-3xl">
        ✓
      </div>
      <h1 className="mt-4 text-2xl font-bold text-neutral-900">
        {order.status === "PAID" ? "You're registered!" : "Payment pending"}
      </h1>
      <p className="mt-2 text-neutral-600">
        {order.status === "PAID"
          ? "A confirmation has been added to your account."
          : "We're still confirming your payment — this page will update once it's complete."}
      </p>

      <Card className="mt-6 text-left">
        <ul className="divide-y divide-neutral-200">
          {order.registrations.map((reg) => (
            <li key={reg.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-neutral-900">{reg.session.program.title}</p>
                <p className="text-sm text-neutral-500">
                  {reg.camper.firstName} {reg.camper.lastName} · {reg.session.name}
                </p>
              </div>
              <span className="text-neutral-700">{formatCents(reg.priceCents)}</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-6 flex justify-center gap-3">
        <LinkButton href="/account/registrations">View my registrations</LinkButton>
        <Link href="/camps" className="inline-flex items-center px-4 py-2 text-sm text-brand-700 hover:underline">
          Browse more camps
        </Link>
      </div>
    </main>
  );
}
