"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { markOrderPaid } from "@/lib/orders";

// Dev-only helper so the checkout flow can be exercised end-to-end before Stripe keys
// and Connect onboarding are set up. Never reachable in production.
export async function simulatePaymentAction(formData: FormData) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Not available in production.");
  }

  const user = await requireUser();
  const orderId = formData.get("orderId") as string;

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.familyUserId !== user.id) throw new Error("Order not found.");

  await markOrderPaid(orderId);

  redirect(`/checkout/${orderId}/success`);
}
