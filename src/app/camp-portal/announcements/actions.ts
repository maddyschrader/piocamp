"use server";

import { revalidatePath } from "next/cache";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";

export async function createAnnouncementAction(formData: FormData) {
  const { organization } = await requireCampStaff();

  const title = formData.get("title") as string;
  const body = formData.get("body") as string;
  if (!title || !body) throw new Error("Title and body are required.");

  await prisma.announcement.create({
    data: { organizationId: organization.id, title, body },
  });

  revalidatePath("/camp-portal/announcements");
}
