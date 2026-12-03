import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Heart, ShoppingCart, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requirePortal } from "@/lib/auth/session";

export const metadata: Metadata = { title: "My family" };

const tiles = [
  { icon: Users, title: "Your kids", body: "Add each child once. Their info fills in every camp application." },
  { icon: CalendarDays, title: "Summer calendar", body: "See every child's weeks in one place, with gap alerts." },
  { icon: Heart, title: "Saved camps", body: "Camps you've saved to compare later." },
  { icon: ShoppingCart, title: "Cart", body: "Sign up several kids for several camps in one checkout." },
];

export default async function FamilyHomePage() {
  const profile = await requirePortal("family");
  const firstName = profile.fullName?.split(" ")[0];
  return (
    <>
      <p className="text-teal-text font-semibold">Family dashboard</p>
      <h1 className="mt-1 text-4xl">{firstName ? `Hi, ${firstName}!` : "Welcome!"}</h1>
      <p className="text-muted mt-2 max-w-xl">
        Let&apos;s plan your summer. Start by finding camps, then add your kids&apos; details.
      </p>
      <Button asChild className="mt-6">
        <Link href="/camps">Find camps</Link>
      </Button>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {tiles.map(({ icon: Icon, title, body }) => (
          <li key={title}>
            <Card className="h-full">
              <Icon aria-hidden="true" className="text-teal-text size-6" />
              <h2 className="mt-3 text-2xl">{title}</h2>
              <p className="text-muted mt-1">{body}</p>
              <p className="text-muted mt-3 text-sm font-semibold">Coming soon</p>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
