import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export async function requireCampStaff() {
  const user = await requireUser();
  if (user.role !== "CAMP_STAFF" && user.role !== "PLATFORM_ADMIN") {
    redirect("/");
  }

  const membership = await prisma.organizationMember.findFirst({
    where: { userId: user.id },
    include: { organization: true },
  });

  if (!membership) {
    redirect("/");
  }

  return { user, membership, organization: membership.organization };
}
