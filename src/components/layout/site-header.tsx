import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { getSessionProfile } from "@/lib/auth/session";
import { homePathForRole } from "@/lib/auth/roles";
import { MobileMenu } from "./mobile-menu";
import { SignOutButton } from "./sign-out-button";

const navLinks = [
  { href: "/camps", label: "Find camps" },
  { href: "/for-camps", label: "For camps" },
];

export async function SiteHeader() {
  const profile = await getSessionProfile();
  const accountHref = profile ? homePathForRole(profile.role) : null;

  return (
    <header className="border-border relative border-b bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="rounded-md" aria-label="PioCamp home">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="text-navy hover:text-teal-text font-medium">
              {l.label}
            </Link>
          ))}
          {accountHref ? (
            <>
              <Button asChild variant="secondary" size="sm">
                <Link href={accountHref}>My account</Link>
              </Button>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="text-navy hover:text-teal-text font-medium">
                Sign in
              </Link>
              <Button asChild size="sm">
                <Link href="/signup">Create free account</Link>
              </Button>
            </>
          )}
        </nav>

        <MobileMenu>
          <nav aria-label="Main (mobile)" className="flex flex-col gap-1">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-navy hover:bg-cream rounded-lg px-3 py-3 text-lg font-medium"
              >
                {l.label}
              </Link>
            ))}
            {accountHref ? (
              <>
                <Link href={accountHref} className="text-navy hover:bg-cream rounded-lg px-3 py-3 text-lg font-medium">
                  My account
                </Link>
                <SignOutButton />
              </>
            ) : (
              <>
                <Link href="/login" className="text-navy hover:bg-cream rounded-lg px-3 py-3 text-lg font-medium">
                  Sign in
                </Link>
                <Button asChild className="mt-2">
                  <Link href="/signup">Create free account</Link>
                </Button>
              </>
            )}
          </nav>
        </MobileMenu>
      </div>
    </header>
  );
}
