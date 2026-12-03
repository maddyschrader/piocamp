import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/auth-form";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Sign in" };

export default async function FamilyLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <AuthCard title="Welcome back" intro="Sign in to your family account.">
      {error === "link-expired" && (
        <Alert variant="error" className="mb-4">
          That sign-in link has expired or was already used. Request a new one below.
        </Alert>
      )}
      <SignInForm portal="family" next={next} signUpHref="/signup" />
      <p className="border-border text-muted mt-6 border-t pt-4 text-center text-sm">
        Run a camp?{" "}
        <Link href="/camps/login" className="font-semibold">
          Camp sign in
        </Link>
      </p>
    </AuthCard>
  );
}
