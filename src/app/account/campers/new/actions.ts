"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export async function createCamperAction(formData: FormData) {
  const user = await requireUser();

  const firstName = formData.get("firstName") as string;
  const lastName = formData.get("lastName") as string;
  const dateOfBirth = formData.get("dateOfBirth") as string;
  const allergies = (formData.get("allergies") as string) || null;
  const medicalConditions = (formData.get("medicalConditions") as string) || null;
  const medications = (formData.get("medications") as string) || null;

  if (!firstName || !lastName || !dateOfBirth) {
    throw new Error("First name, last name, and date of birth are required.");
  }

  await prisma.camper.create({
    data: {
      familyUserId: user.id,
      firstName,
      lastName,
      dateOfBirth: new Date(dateOfBirth),
      allergies,
      medicalConditions,
      medications,
    },
  });

  redirect("/account/campers");
}
