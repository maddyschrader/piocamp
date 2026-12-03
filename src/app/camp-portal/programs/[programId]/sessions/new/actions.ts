"use server";

import { redirect } from "next/navigation";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";

export async function createSessionAction(formData: FormData) {
  const { organization } = await requireCampStaff();
  const programId = formData.get("programId") as string;

  const program = await prisma.program.findFirst({ where: { id: programId, organizationId: organization.id } });
  if (!program) throw new Error("Program not found.");

  const name = formData.get("name") as string;
  const startDate = formData.get("startDate") as string;
  const endDate = formData.get("endDate") as string;
  const dailyStartTime = formData.get("dailyStartTime") as string;
  const dailyEndTime = formData.get("dailyEndTime") as string;
  const capacity = Number(formData.get("capacity"));
  const priceDollars = Number(formData.get("price"));
  const daysOfWeek = formData.getAll("daysOfWeek").map(Number);

  if (!name || !startDate || !endDate || Number.isNaN(capacity) || Number.isNaN(priceDollars)) {
    throw new Error("Please fill out all required fields.");
  }

  await prisma.campSession.create({
    data: {
      programId,
      name,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      daysOfWeek,
      dailyStartTime,
      dailyEndTime,
      capacity,
      priceCents: Math.round(priceDollars * 100),
    },
  });

  redirect(`/camp-portal/programs/${programId}`);
}
