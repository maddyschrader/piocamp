"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signIn } from "@/auth";

export async function signupAction(
  _prevState: { error?: string } | undefined,
  formData: FormData,
) {
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;
  const name = formData.get("name") as string;
  const accountType = formData.get("accountType") as string; // "family" | "camp"
  const orgName = formData.get("orgName") as string | null;

  if (!email || !password || password.length < 8) {
    return { error: "Please provide a valid email and a password of at least 8 characters." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  if (accountType === "camp") {
    if (!orgName?.trim()) {
      return { error: "Please enter your camp organization's name." };
    }
    const slug = slugify(orgName);
    await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: "CAMP_STAFF",
        orgMemberships: {
          create: {
            role: "OWNER",
            organization: {
              create: {
                name: orgName,
                slug,
                contactEmail: email,
                status: "PENDING",
              },
            },
          },
        },
      },
    });
  } else {
    await prisma.user.create({
      data: { email, name, passwordHash, role: "FAMILY" },
    });
  }

  await signIn("credentials", {
    email,
    password,
    redirectTo: accountType === "camp" ? "/camp-portal" : "/account",
  });

  return {};
}

function slugify(input: string) {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}
