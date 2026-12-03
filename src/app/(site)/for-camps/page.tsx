import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "For camps" };

export default function ForCampsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-4xl">List your camp on PioCamp</h1>
      <p className="text-muted mt-3 max-w-xl">
        Reach Front Range families, fill your weeks, and run registration, rosters and check-in in one place.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/camps/signup">Create a camp account</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/camps/login">Camp sign in</Link>
        </Button>
      </div>
    </div>
  );
}
