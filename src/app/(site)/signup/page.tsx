import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create a family account" };

export default function FamilySignupPage() {
  return (
    <AuthCard
      title="Create your family account"
      intro="Free for families. You'll add your kids' details once and reuse them for every camp."
    >
      <SignUpForm portal="family" submitLabel="Create my family account" />
      <p className="text-muted mt-6 text-center text-sm">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold">
          Sign in
        </Link>
      </p>
      <p className="text-muted mt-2 text-center text-sm">Accounts are for parents and guardians (18+).</p>
    </AuthCard>
  );
}
