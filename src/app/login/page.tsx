import Link from "next/link";
import { Card } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
      <h1 className="text-2xl font-bold text-neutral-900">Log in</h1>
      <Card className="mt-6">
        <LoginForm callbackUrl={callbackUrl ?? "/"} />
      </Card>
      <p className="mt-4 text-center text-sm text-neutral-600">
        No account yet?{" "}
        <Link href="/signup" className="text-brand-700 hover:underline">
          Sign up
        </Link>
      </p>
    </main>
  );
}
