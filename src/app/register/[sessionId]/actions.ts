"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export async function registerCamperAction(formData: FormData) {
  const user = await requireUser();
  const sessionId = formData.get("sessionId") as string;
  const camperId = formData.get("camperId") as string;

  const camper = await prisma.camper.findFirst({ where: { id: camperId, familyUserId: user.id } });
  if (!camper) throw new Error("Camper not found.");

  const session = await prisma.campSession.findUnique({ where: { id: sessionId } });
  if (!session) throw new Error("Session not found.");

  const existing = await prisma.registration.findUnique({
    where: { camperId_sessionId: { camperId, sessionId } },
  });
  if (existing && existing.status !== "CANCELLED") {
    redirect("/account/registrations");
  }

  const order = await prisma.order.create({
    data: {
      familyUserId: user.id,
      subtotalCents: session.priceCents,
      totalCents: session.priceCents,
      registrations: {
        create: {
          camperId,
          sessionId,
          priceCents: session.priceCents,
          status: "PENDING_PAYMENT",
        },
      },
    },
  });

  redirect(`/checkout/${order.id}`);
}
