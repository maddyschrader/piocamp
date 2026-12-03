import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requireCampStaff } from "@/lib/camp-portal";
import { stripeEnabled } from "@/lib/stripe";
import { connectStripeAction } from "./actions";

export default async function CampPortalSettingsPage() {
  const { organization } = await requireCampStaff();

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold text-neutral-900">Settings</h1>

      <Card>
        <h2 className="font-semibold text-neutral-900">Organization</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-neutral-500">Name</dt>
            <dd className="text-neutral-900">{organization.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-neutral-500">Status</dt>
            <dd className="text-neutral-900">{organization.status}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-neutral-500">Marketplace fee</dt>
            <dd className="text-neutral-900">{(organization.platformFeeBps / 100).toFixed(2)}%</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="font-semibold text-neutral-900">Payouts</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Connect a Stripe account so families can pay you directly at checkout — funds are transferred to your
          account minus the platform fee.
        </p>
        <div className="mt-4">
          {organization.stripeOnboardingDone ? (
            <span className="rounded-full bg-brand-100 px-3 py-1 text-sm font-medium text-brand-700">
              Stripe connected
            </span>
          ) : !stripeEnabled ? (
            <p className="text-sm text-amber-700">
              Stripe isn&apos;t configured for this environment yet. Ask the platform admin to set
              <code className="mx-1 rounded bg-neutral-100 px-1">STRIPE_SECRET_KEY</code>.
            </p>
          ) : (
            <form action={connectStripeAction}>
              <Button type="submit">
                {organization.stripeAccountId ? "Finish Stripe onboarding" : "Connect with Stripe"}
              </Button>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
