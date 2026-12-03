import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create admin account" };

export default function AdminSignupPage() {
  return (
    <AuthCard
      title="Create your admin account"
      intro="Only emails an existing admin has approved can create an admin account."
    >
      <SignUpForm portal="admin" submitLabel="Create admin account" />
      <p className="text-muted mt-6 text-center text-sm">
        Already set up?{" "}
        <Link href="/admin/login" className="font-semibold">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
