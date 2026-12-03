import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Admin sign in" };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <AuthCard title="Admin sign in" intro="PioCamp team only.">
      <SignInForm portal="admin" next={next} />
      <p className="text-muted mt-6 text-center text-sm">
        First time?{" "}
        <Link href="/admin/signup" className="font-semibold">
          Create your admin account
        </Link>
      </p>
    </AuthCard>
  );
}
