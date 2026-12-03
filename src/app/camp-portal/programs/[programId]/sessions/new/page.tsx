import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";
import { createSessionAction } from "./actions";

const DAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

export default async function NewSessionPage({ params }: { params: Promise<{ programId: string }> }) {
  const { organization } = await requireCampStaff();
  const { programId } = await params;

  const program = await prisma.program.findFirst({ where: { id: programId, organizationId: organization.id } });
  if (!program) notFound();

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-neutral-900">Add a session to {program.title}</h1>
      <Card className="mt-6">
        <form action={createSessionAction} className="space-y-4">
          <input type="hidden" name="programId" value={program.id} />
          <Field label="Session name" htmlFor="name">
            <Input id="name" name="name" placeholder="e.g. Week 1: June 8 - June 12, 2027" required />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Start date" htmlFor="startDate">
              <Input id="startDate" name="startDate" type="date" required />
            </Field>
            <Field label="End date" htmlFor="endDate">
              <Input id="endDate" name="endDate" type="date" required />
            </Field>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium text-neutral-700">Days of the week</p>
            <div className="flex flex-wrap gap-3">
              {DAYS.map((day) => (
                <label key={day.value} className="flex items-center gap-1 text-sm">
                  <input type="checkbox" name="daysOfWeek" value={day.value} defaultChecked={day.value >= 1 && day.value <= 5} />
                  {day.label}
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Daily start time" htmlFor="dailyStartTime">
              <Input id="dailyStartTime" name="dailyStartTime" type="time" defaultValue="09:00" required />
            </Field>
            <Field label="Daily end time" htmlFor="dailyEndTime">
              <Input id="dailyEndTime" name="dailyEndTime" type="time" defaultValue="16:00" required />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Capacity" htmlFor="capacity">
              <Input id="capacity" name="capacity" type="number" min={1} required />
            </Field>
            <Field label="Price (USD)" htmlFor="price">
              <Input id="price" name="price" type="number" min={0} step="0.01" required />
            </Field>
          </div>
          <Button type="submit" className="w-full">
            Add session
          </Button>
        </form>
      </Card>
    </div>
  );
}
