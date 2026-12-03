import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create a camp account" };

export default function CampSignupPage() {
  return (
    <AuthCard
      title="Create a camp account"
      intro="For camp directors. You'll set up your camp's profile after signing in."
    >
      <SignUpForm portal="camp" submitLabel="Create my camp account" />
      <p className="text-muted mt-6 text-center text-sm">
        Already have a camp account?{" "}
        <Link href="/camps/login" className="font-semibold">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
