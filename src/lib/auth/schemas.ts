import { z } from "zod";

export const portalSchema = z.enum(["family", "camp", "admin"]);

const email = z.string().trim().toLowerCase().email("Enter a valid email address.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(120, "That name is too long."),
  email,
  password: z.string().min(10, "Use at least 10 characters.").max(72, "Use 72 characters or fewer."),
});

export const magicLinkSchema = z.object({ email });

export type AuthFormState = {
  error?: string;
  message?: string;
  fieldErrors?: Partial<Record<"fullName" | "email" | "password", string>>;
  values?: { fullName?: string; email?: string };
};
