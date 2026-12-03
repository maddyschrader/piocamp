import { redirect } from "next/navigation";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

export default async function StripeReturnPage() {
  const { organization } = await requireCampStaff();

  if (stripe && organization.stripeAccountId) {
    const account = await stripe.accounts.retrieve(organization.stripeAccountId);
    if (account.charges_enabled && account.details_submitted) {
      await prisma.organization.update({
        where: { id: organization.id },
        data: { stripeOnboardingDone: true },
      });
    }
  }

  redirect("/camp-portal/settings");
}
