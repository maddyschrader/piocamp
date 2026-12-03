"use server";

import { revalidatePath } from "next/cache";
import { requireCampStaff } from "@/lib/camp-portal";
import { prisma } from "@/lib/prisma";

export async function ensureAttendanceDayAction(sessionId: string, dateStr: string) {
  const { organization } = await requireCampStaff();

  const session = await prisma.campSession.findFirst({
    where: { id: sessionId, program: { organizationId: organization.id } },
    include: { registrations: { where: { status: "CONFIRMED" } } },
  });
  if (!session) throw new Error("Session not found.");

  const date = new Date(dateStr);

  const attendanceDay = await prisma.attendanceDay.upsert({
    where: { sessionId_date: { sessionId, date } },
    update: {},
    create: { sessionId, date },
  });

  await prisma.$transaction(
    session.registrations.map((reg) =>
      prisma.attendanceRecord.upsert({
        where: { attendanceDayId_registrationId: { attendanceDayId: attendanceDay.id, registrationId: reg.id } },
        update: {},
        create: {
          attendanceDayId: attendanceDay.id,
          registrationId: reg.id,
          camperId: reg.camperId,
        },
      }),
    ),
  );

  return attendanceDay.id;
}

export async function markAttendanceAction(formData: FormData) {
  await requireCampStaff();

  const recordId = formData.get("recordId") as string;
  const status = formData.get("status") as string;
  const sessionId = formData.get("sessionId") as string;

  await prisma.attendanceRecord.update({
    where: { id: recordId },
    data: {
      status: status as never,
      checkedInAt: status === "PRESENT" ? new Date() : undefined,
    },
  });

  revalidatePath(`/camp-portal/roster/${sessionId}`);
}
