"use server";

import { revalidatePath } from "next/cache";
import { requirePlatformAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export async function setOrganizationStatusAction(formData: FormData) {
  await requirePlatformAdmin();

  const organizationId = formData.get("organizationId") as string;
  const status = formData.get("status") as "APPROVED" | "SUSPENDED" | "PENDING";

  await prisma.organization.update({
    where: { id: organizationId },
    data: { status },
  });

  revalidatePath("/platform-admin");
}
