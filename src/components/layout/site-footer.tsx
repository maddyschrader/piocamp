import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="on-dark bg-navy mt-16 text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <Logo onDark />
          <p className="mt-3 text-sm text-white/85">
            <a href="https://piocarellc.com" className="text-teal underline-offset-4 hover:underline">
              A PioCare company
            </a>
          </p>
          <p className="mt-4 max-w-xs text-sm text-white/85">
            Every camp. One application. Made in Denver for Front Range families.
          </p>
        </div>
        <nav aria-label="Families" className="text-sm">
          <h2 className="font-sans text-sm font-semibold tracking-wide text-white uppercase">Families</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <Link className="hover:text-teal text-white/90" href="/camps">
                Find camps
              </Link>
            </li>
            <li>
              <Link className="hover:text-teal text-white/90" href="/signup">
                Create a family account
              </Link>
            </li>
            <li>
              <Link className="hover:text-teal text-white/90" href="/login">
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Camps" className="text-sm">
          <h2 className="font-sans text-sm font-semibold tracking-wide text-white uppercase">Camps</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <Link className="hover:text-teal text-white/90" href="/for-camps">
                List your camp
              </Link>
            </li>
            <li>
              <Link className="hover:text-teal text-white/90" href="/camps/login">
                Camp sign in
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-white/80">
          © {new Date().getFullYear()} PioCamp. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
