import Link from "next/link";
import { auth, signOut } from "@/auth";
import { LinkButton } from "@/components/ui/button";

export async function SiteHeader() {
  const session = await auth();

  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-bold text-brand-700">
          PioCamp
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium text-neutral-700">
          <Link href="/camps" className="hover:text-brand-700">
            Browse Camps
          </Link>
          {session?.user?.role === "CAMP_STAFF" && (
            <Link href="/camp-portal" className="hover:text-brand-700">
              Camp Portal
            </Link>
          )}
          {session?.user?.role === "PLATFORM_ADMIN" && (
            <Link href="/platform-admin" className="hover:text-brand-700">
              Platform Admin
            </Link>
          )}
          {session?.user ? (
            <>
              {session.user.role === "FAMILY" && (
                <Link href="/account" className="hover:text-brand-700">
                  My Account
                </Link>
              )}
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <button type="submit" className="hover:text-brand-700">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-brand-700">
                Log in
              </Link>
              <LinkButton href="/signup">Sign up</LinkButton>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
