import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";
import { createAnnouncementAction } from "./actions";

export default async function AnnouncementsPage() {
  const { organization } = await requireCampStaff();

  const announcements = await prisma.announcement.findMany({
    where: { organizationId: organization.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-neutral-900">Announcements</h1>
      <p className="text-neutral-600">
        Post updates for families with a confirmed registration — they&apos;ll see these on their account page.
      </p>

      <Card className="max-w-xl">
        <form action={createAnnouncementAction} className="space-y-3">
          <Field label="Title" htmlFor="title">
            <Input id="title" name="title" required />
          </Field>
          <Field label="Message" htmlFor="body">
            <Textarea id="body" name="body" rows={4} required />
          </Field>
          <Button type="submit" className="w-full">
            Post announcement
          </Button>
        </form>
      </Card>

      <div className="space-y-3">
        {announcements.map((a) => (
          <Card key={a.id}>
            <p className="font-medium text-neutral-900">{a.title}</p>
            <p className="mt-1 text-sm text-neutral-600">{a.body}</p>
            <p className="mt-1 text-xs text-neutral-400">
              {new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(a.createdAt)}
            </p>
          </Card>
        ))}
        {announcements.length === 0 && <p className="text-neutral-500">No announcements posted yet.</p>}
      </div>
    </div>
  );
}
