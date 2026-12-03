import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Camp sign in" };

export default async function CampLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <AuthCard title="Camp sign in" intro="Manage your programs, sessions, rosters and check-in.">
      <SignInForm portal="camp" next={next} signUpHref="/camps/signup" />
      <p className="border-border text-muted mt-6 border-t pt-4 text-center text-sm">
        Looking for camps for your kids?{" "}
        <Link href="/login" className="font-semibold">
          Family sign in
        </Link>
      </p>
    </AuthCard>
  );
}
