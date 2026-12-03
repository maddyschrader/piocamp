import { prisma } from "@/lib/prisma";

// Marks an order as paid, confirms its registrations, and records the per-organization
// payout split. Called from the Stripe webhook on checkout.session.completed, and from
// the dev-only "simulate payment" action so the flow can be tested without live keys.
export async function markOrderPaid(orderId: string, stripePaymentIntentId?: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      registrations: { include: { session: { include: { program: true } } } },
    },
  });
  if (!order || order.status === "PAID") return;

  const organizationId = order.registrations[0]?.session.program.organizationId;
  if (!organizationId) return;

  const organization = await prisma.organization.findUniqueOrThrow({ where: { id: organizationId } });
  const platformFeeCents = Math.round((order.totalCents * organization.platformFeeBps) / 10000);

  await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: {
        status: "PAID",
        stripePaymentIntentId: stripePaymentIntentId ?? order.stripePaymentIntentId,
      },
    }),
    prisma.registration.updateMany({
      where: { orderId },
      data: { status: "CONFIRMED" },
    }),
    prisma.orgPayout.create({
      data: {
        orderId,
        organizationId,
        grossAmountCents: order.totalCents,
        platformFeeCents,
        netAmountCents: order.totalCents - platformFeeCents,
      },
    }),
  ]);
}
