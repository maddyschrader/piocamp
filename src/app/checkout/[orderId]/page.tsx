import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requireUser, formatCents } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { stripe, stripeEnabled } from "@/lib/stripe";
import { simulatePaymentAction } from "./actions";

export default async function CheckoutPage({ params }: { params: Promise<{ orderId: string }> }) {
  const user = await requireUser();
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      registrations: {
        include: { camper: true, session: { include: { program: { include: { organization: true } } } } },
      },
    },
  });

  if (!order || order.familyUserId !== user.id) notFound();

  if (order.status === "PAID") {
    redirect(`/checkout/${order.id}/success`);
  }

  const organization = order.registrations[0]?.session.program.organization;
  const canUseStripe = stripeEnabled && organization?.stripeAccountId && organization.stripeOnboardingDone;

  if (canUseStripe) {
    const origin = (await headers()).get("origin") ?? "http://localhost:3000";
    const applicationFeeCents = Math.round((order.totalCents * organization.platformFeeBps) / 10000);

    const checkoutSession = await stripe!.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email ?? undefined,
      line_items: order.registrations.map((reg) => ({
        price_data: {
          currency: "usd",
          unit_amount: reg.priceCents,
          product_data: {
            name: `${reg.session.program.title} — ${reg.session.name}`,
            description: `${reg.camper.firstName} ${reg.camper.lastName}`,
          },
        },
        quantity: 1,
      })),
      payment_intent_data: {
        application_fee_amount: applicationFeeCents,
        transfer_data: { destination: organization.stripeAccountId! },
        metadata: { orderId: order.id },
      },
      metadata: { orderId: order.id },
      success_url: `${origin}/checkout/${order.id}/success`,
      cancel_url: `${origin}/checkout/${order.id}`,
    });

    redirect(checkoutSession.url!);
  }

  return (
    <main className="mx-auto max-w-xl flex-1 px-6 py-12">
      <h1 className="text-2xl font-bold text-neutral-900">Checkout</h1>
      <Card className="mt-6">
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
        <div className="mt-4 flex items-center justify-between border-t border-neutral-200 pt-4">
          <span className="font-medium text-neutral-900">Total</span>
          <span className="text-lg font-semibold text-brand-700">{formatCents(order.totalCents)}</span>
        </div>

        <div className="mt-6 rounded-md bg-amber-50 p-4 text-sm text-amber-800">
          <p className="font-medium">Payments aren&apos;t connected yet</p>
          <p className="mt-1">
            {organization
              ? `${organization.name} hasn't finished connecting a payout account, so real payments can't be
                taken yet.`
              : "Stripe isn't configured for this environment yet."}{" "}
            Add a <code>STRIPE_SECRET_KEY</code> and complete Stripe Connect onboarding for the camp to enable
            real checkout.
          </p>
          {process.env.NODE_ENV !== "production" && (
            <form action={simulatePaymentAction} className="mt-3">
              <input type="hidden" name="orderId" value={order.id} />
              <Button type="submit" variant="secondary">
                Simulate successful payment (dev only)
              </Button>
            </form>
          )}
        </div>
      </Card>
    </main>
  );
}
