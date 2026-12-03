import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#111b30]">
      <header className="mx-auto flex max-w-md items-center gap-3 px-4 pt-10">
        <Logo onDark />
        <span className="bg-teal-text rounded-full px-2.5 py-0.5 text-xs font-semibold text-white">Admin</span>
      </header>
      <main id="main">{children}</main>
    </div>
  );
}
