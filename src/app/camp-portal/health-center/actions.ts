"use server";

import { revalidatePath } from "next/cache";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";

export async function logHealthEntryAction(formData: FormData) {
  const { organization, user } = await requireCampStaff();

  const sessionId = formData.get("sessionId") as string;
  const camperId = formData.get("camperId") as string;
  const type = formData.get("type") as string;
  const notes = formData.get("notes") as string;

  const session = await prisma.campSession.findFirst({
    where: { id: sessionId, program: { organizationId: organization.id } },
  });
  if (!session) throw new Error("Session not found.");
  if (!notes) throw new Error("Notes are required.");

  await prisma.healthLogEntry.create({
    data: {
      sessionId,
      camperId,
      type: type as never,
      notes,
      loggedById: user.id,
    },
  });

  revalidatePath("/camp-portal/health-center");
}
