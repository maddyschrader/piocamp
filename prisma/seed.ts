import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 10);

  await prisma.user.upsert({
    where: { email: "admin@piocamp.com" },
    update: {},
    create: {
      email: "admin@piocamp.com",
      name: "Platform Admin",
      role: "PLATFORM_ADMIN",
      passwordHash,
    },
  });

  const campOwner = await prisma.user.upsert({
    where: { email: "owner@rockymountainadventures.com" },
    update: {},
    create: {
      email: "owner@rockymountainadventures.com",
      name: "Casey Owner",
      role: "CAMP_STAFF",
      passwordHash,
    },
  });

  const org = await prisma.organization.upsert({
    where: { slug: "rocky-mountain-adventures" },
    update: {},
    create: {
      name: "Rocky Mountain Adventures",
      slug: "rocky-mountain-adventures",
      description: "Outdoor adventure and STEM day camps in Boulder, CO.",
      contactEmail: "owner@rockymountainadventures.com",
      status: "APPROVED",
      members: {
        create: { userId: campOwner.id, role: "OWNER" },
      },
    },
  });

  const alpineProgram = await prisma.program.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: "alpine-explorers-day-camp" } },
    update: {},
    create: {
      organizationId: org.id,
      title: "Alpine Explorers Day Camp",
      slug: "alpine-explorers-day-camp",
      description:
        "Hiking, wildlife spotting, and outdoor survival skills for young adventurers in the foothills of Boulder.",
      category: "OUTDOOR_ADVENTURE",
      ageMin: 6,
      ageMax: 12,
      locationName: "Chautauqua Park Trailhead",
      city: "Boulder",
      isPublished: true,
    },
  });

  const session1 = await prisma.campSession.upsert({
    where: { id: "seed-alpine-session-1" },
    update: {},
    create: {
      id: "seed-alpine-session-1",
      programId: alpineProgram.id,
      name: "Week 1: June 8 - June 12, 2027",
      startDate: new Date("2027-06-08"),
      endDate: new Date("2027-06-12"),
      daysOfWeek: [1, 2, 3, 4, 5],
      dailyStartTime: "09:00",
      dailyEndTime: "16:00",
      capacity: 24,
      priceCents: 34500,
      registrationDeadline: new Date("2027-06-01"),
    },
  });

  await prisma.campSession.upsert({
    where: { id: "seed-alpine-session-2" },
    update: {},
    create: {
      id: "seed-alpine-session-2",
      programId: alpineProgram.id,
      name: "Week 2: June 15 - June 19, 2027",
      startDate: new Date("2027-06-15"),
      endDate: new Date("2027-06-19"),
      daysOfWeek: [1, 2, 3, 4, 5],
      dailyStartTime: "09:00",
      dailyEndTime: "16:00",
      capacity: 24,
      priceCents: 34500,
      registrationDeadline: new Date("2027-06-08"),
    },
  });

  const stemProgram = await prisma.program.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: "trailblazers-stem-camp" } },
    update: {},
    create: {
      organizationId: org.id,
      title: "Trailblazers STEM Camp",
      slug: "trailblazers-stem-camp",
      description: "Robotics, coding, and rocketry projects for curious kids.",
      category: "STEM",
      ageMin: 8,
      ageMax: 14,
      locationName: "Boulder Community Center",
      city: "Boulder",
      isPublished: true,
    },
  });

  await prisma.campSession.upsert({
    where: { id: "seed-stem-session-1" },
    update: {},
    create: {
      id: "seed-stem-session-1",
      programId: stemProgram.id,
      name: "Week 1: July 6 - July 10, 2027",
      startDate: new Date("2027-07-06"),
      endDate: new Date("2027-07-10"),
      daysOfWeek: [1, 2, 3, 4, 5],
      dailyStartTime: "09:00",
      dailyEndTime: "15:30",
      capacity: 18,
      priceCents: 42000,
      registrationDeadline: new Date("2027-06-29"),
    },
  });

  const family = await prisma.user.upsert({
    where: { email: "family@example.com" },
    update: {},
    create: {
      email: "family@example.com",
      name: "Jordan Family",
      role: "FAMILY",
      passwordHash,
    },
  });

  const camper = await prisma.camper.upsert({
    where: { id: "seed-camper-1" },
    update: {},
    create: {
      id: "seed-camper-1",
      familyUserId: family.id,
      firstName: "Jamie",
      lastName: "Jordan",
      dateOfBirth: new Date("2018-04-12"),
      allergies: "Peanuts",
    },
  });

  // Confirmed registration so the camp portal has something to show in roster/attendance.
  const registration = await prisma.registration.upsert({
    where: { camperId_sessionId: { camperId: camper.id, sessionId: session1.id } },
    update: {},
    create: {
      camperId: camper.id,
      sessionId: session1.id,
      status: "CONFIRMED",
      priceCents: session1.priceCents,
    },
  });

  // A bunk with the seeded camper assigned, for the Bunks & Groups module.
  const bunk = await prisma.bunk.upsert({
    where: { id: "seed-bunk-1" },
    update: {},
    create: { id: "seed-bunk-1", organizationId: org.id, name: "Eagle Cabin", capacity: 12 },
  });
  await prisma.bunkAssignment.upsert({
    where: { sessionId_camperId: { sessionId: session1.id, camperId: camper.id } },
    update: {},
    create: { bunkId: bunk.id, sessionId: session1.id, camperId: camper.id },
  });

  void registration;

  console.log("Seed complete:");
  console.log("  Platform admin: admin@piocamp.com / Password123!");
  console.log("  Camp owner:     owner@rockymountainadventures.com / Password123!");
  console.log("  Family:         family@example.com / Password123!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
