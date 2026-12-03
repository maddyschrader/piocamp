import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createCamperAction } from "./actions";

export default function NewCamperPage() {
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-neutral-900">Add a camper</h1>
      <p className="mt-1 text-neutral-600">
        This information is shared with the camps you register for, so they can care for your child safely.
      </p>
      <Card className="mt-6">
        <form action={createCamperAction} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="First name" htmlFor="firstName">
              <Input id="firstName" name="firstName" required />
            </Field>
            <Field label="Last name" htmlFor="lastName">
              <Input id="lastName" name="lastName" required />
            </Field>
          </div>
          <Field label="Date of birth" htmlFor="dateOfBirth">
            <Input id="dateOfBirth" name="dateOfBirth" type="date" required />
          </Field>
          <Field label="Allergies" htmlFor="allergies">
            <Textarea id="allergies" name="allergies" rows={2} placeholder="e.g. Peanuts, bee stings" />
          </Field>
          <Field label="Medical conditions" htmlFor="medicalConditions">
            <Textarea id="medicalConditions" name="medicalConditions" rows={2} placeholder="e.g. Asthma" />
          </Field>
          <Field label="Medications" htmlFor="medications">
            <Textarea id="medications" name="medications" rows={2} placeholder="e.g. Albuterol inhaler as needed" />
          </Field>
          <Button type="submit" className="w-full">
            Save camper
          </Button>
        </form>
      </Card>
    </div>
  );
}
