import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { requirePortal } from "@/lib/auth/session";

const checklist = [
  "Camp profile",
  "Locations",
  "Connect Stripe",
  "Add programs",
  "Add sessions",
  "Questions & waivers",
  "Preview and submit for review",
];

export default async function CampDashboardPage() {
  const profile = await requirePortal("camp");
  return (
    <div className="max-w-4xl">
      <h1 className="text-4xl">Welcome{profile.fullName ? `, ${profile.fullName.split(" ")[0]}` : ""}</h1>
      <p className="text-muted mt-2">Here&apos;s what it takes to start taking registrations on PioCamp.</p>
      <Card className="mt-8">
        <h2 className="text-2xl">Setup checklist</h2>
        <ul className="mt-4 space-y-3">
          {checklist.map((item, i) => (
            <li key={item} className="flex items-center gap-3">
              <Checkbox id={`check-${i}`} disabled aria-describedby="checklist-note" />
              <label htmlFor={`check-${i}`} className="text-ink">
                {item}
              </label>
            </li>
          ))}
        </ul>
        <p id="checklist-note" className="text-muted mt-4 text-sm">
          These steps unlock as the Camp Portal is built out.
        </p>
      </Card>
    </div>
  );
}
