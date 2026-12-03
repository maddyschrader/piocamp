import { Card } from "@/components/ui/card";
import { Field, Input, Textarea, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createProgramAction } from "./actions";

const CATEGORIES = [
  "SPORTS",
  "ARTS",
  "STEM",
  "OUTDOOR_ADVENTURE",
  "ACADEMIC",
  "PERFORMING_ARTS",
  "MUSIC",
  "DAY_CAMP",
  "OVERNIGHT_CAMP",
  "SPECIAL_NEEDS",
  "OTHER",
];

export default function NewProgramPage() {
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-neutral-900">New program</h1>
      <p className="mt-1 text-neutral-600">
        A program is the camp offering families see (e.g. &quot;Alpine Explorers Day Camp&quot;). You&apos;ll add
        specific dated sessions next.
      </p>
      <Card className="mt-6">
        <form action={createProgramAction} className="space-y-4">
          <Field label="Program title" htmlFor="title">
            <Input id="title" name="title" required />
          </Field>
          <Field label="Description" htmlFor="description">
            <Textarea id="description" name="description" rows={4} required />
          </Field>
          <Field label="Category" htmlFor="category">
            <Select id="category" name="category" defaultValue="OTHER">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Minimum age" htmlFor="ageMin">
              <Input id="ageMin" name="ageMin" type="number" min={0} max={18} required />
            </Field>
            <Field label="Maximum age" htmlFor="ageMax">
              <Input id="ageMax" name="ageMax" type="number" min={0} max={18} required />
            </Field>
          </div>
          <Field label="Location name" htmlFor="locationName">
            <Input id="locationName" name="locationName" placeholder="e.g. Chautauqua Park" required />
          </Field>
          <Field label="City" htmlFor="city">
            <Input id="city" name="city" required />
          </Field>
          <Button type="submit" className="w-full">
            Create program
          </Button>
        </form>
      </Card>
    </div>
  );
}
