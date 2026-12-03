"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";
import { stripe, stripeEnabled } from "@/lib/stripe";

export async function connectStripeAction() {
  const { organization } = await requireCampStaff();

  if (!stripeEnabled || !stripe) {
    throw new Error("Stripe isn't configured for this environment yet (missing STRIPE_SECRET_KEY).");
  }

  const origin = (await headers()).get("origin") ?? "http://localhost:3000";

  let stripeAccountId = organization.stripeAccountId;
  if (!stripeAccountId) {
    const account = await stripe.accounts.create({
      type: "express",
      email: organization.contactEmail,
      business_type: "company",
      company: { name: organization.name },
    });
    stripeAccountId = account.id;
    await prisma.organization.update({
      where: { id: organization.id },
      data: { stripeAccountId },
    });
  }

  const accountLink = await stripe.accountLinks.create({
    account: stripeAccountId,
    refresh_url: `${origin}/camp-portal/settings`,
    return_url: `${origin}/camp-portal/settings/stripe-return`,
    type: "account_onboarding",
  });

  redirect(accountLink.url);
}
