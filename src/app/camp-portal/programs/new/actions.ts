"use server";

import { redirect } from "next/navigation";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";

export async function createProgramAction(formData: FormData) {
  const { organization } = await requireCampStaff();

  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const category = formData.get("category") as string;
  const ageMin = Number(formData.get("ageMin"));
  const ageMax = Number(formData.get("ageMax"));
  const locationName = formData.get("locationName") as string;
  const city = formData.get("city") as string;

  if (!title || !description || !locationName || !city || Number.isNaN(ageMin) || Number.isNaN(ageMax)) {
    throw new Error("Please fill out all required fields.");
  }

  const slug = `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`;

  const program = await prisma.program.create({
    data: {
      organizationId: organization.id,
      title,
      slug,
      description,
      category: category as never,
      ageMin,
      ageMax,
      locationName,
      city,
    },
  });

  redirect(`/camp-portal/programs/${program.id}`);
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
