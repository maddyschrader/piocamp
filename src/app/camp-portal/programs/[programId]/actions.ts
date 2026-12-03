"use server";

import { revalidatePath } from "next/cache";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";

export async function toggleProgramPublishedAction(formData: FormData) {
  const { organization } = await requireCampStaff();
  const programId = formData.get("programId") as string;

  const program = await prisma.program.findFirst({ where: { id: programId, organizationId: organization.id } });
  if (!program) throw new Error("Program not found.");

  await prisma.program.update({
    where: { id: programId },
    data: { isPublished: !program.isPublished },
  });

  revalidatePath(`/camp-portal/programs/${programId}`);
}
