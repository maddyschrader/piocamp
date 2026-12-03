"use server";

import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";

export async function inviteStaffAction(formData: FormData) {
  const { organization } = await requireCampStaff();

  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const title = (formData.get("title") as string) || null;
  const role = (formData.get("role") as string) || "STAFF";

  if (!email) throw new Error("Email is required.");

  let user = await prisma.user.findUnique({ where: { email } });
  let tempPassword: string | null = null;

  if (!user) {
    tempPassword = randomBytes(6).toString("base64url");
    const passwordHash = await bcrypt.hash(tempPassword, 10);
    user = await prisma.user.create({
      data: { email, role: "CAMP_STAFF", passwordHash },
    });
  }

  await prisma.organizationMember.upsert({
    where: { organizationId_userId: { organizationId: organization.id, userId: user.id } },
    update: { title, role: role as never },
    create: { organizationId: organization.id, userId: user.id, title, role: role as never },
  });

  revalidatePath("/camp-portal/staff");

  return tempPassword
    ? { tempPasswordFor: email, tempPassword }
    : { tempPasswordFor: null, tempPassword: null };
}

export async function assignStaffToSessionAction(formData: FormData) {
  const { organization } = await requireCampStaff();

  const sessionId = formData.get("sessionId") as string;
  const userId = formData.get("userId") as string;
  const role = formData.get("role") as string;

  const session = await prisma.campSession.findFirst({
    where: { id: sessionId, program: { organizationId: organization.id } },
  });
  if (!session) throw new Error("Session not found.");

  await prisma.staffAssignment.upsert({
    where: { sessionId_userId: { sessionId, userId } },
    update: { role },
    create: { sessionId, userId, role },
  });

  revalidatePath("/camp-portal/staff");
}
