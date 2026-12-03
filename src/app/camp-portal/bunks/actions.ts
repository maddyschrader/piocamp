"use server";

import { revalidatePath } from "next/cache";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";

export async function createBunkAction(formData: FormData) {
  const { organization } = await requireCampStaff();

  const name = formData.get("name") as string;
  const capacity = formData.get("capacity") ? Number(formData.get("capacity")) : null;

  if (!name) throw new Error("Bunk name is required.");

  await prisma.bunk.create({
    data: { organizationId: organization.id, name, capacity },
  });

  revalidatePath("/camp-portal/bunks");
}

export async function assignCamperToBunkAction(formData: FormData) {
  const { organization } = await requireCampStaff();

  const bunkId = formData.get("bunkId") as string;
  const sessionId = formData.get("sessionId") as string;
  const camperId = formData.get("camperId") as string;

  const bunk = await prisma.bunk.findFirst({ where: { id: bunkId, organizationId: organization.id } });
  if (!bunk) throw new Error("Bunk not found.");

  await prisma.bunkAssignment.upsert({
    where: { sessionId_camperId: { sessionId, camperId } },
    update: { bunkId },
    create: { bunkId, sessionId, camperId },
  });

  revalidatePath("/camp-portal/bunks");
}
