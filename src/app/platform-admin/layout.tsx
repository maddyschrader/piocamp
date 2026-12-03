import Link from "next/link";
import { requirePlatformAdmin } from "@/lib/auth-helpers";

export default async function PlatformAdminLayout({ children }: { children: React.ReactNode }) {
  await requirePlatformAdmin();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 gap-8 px-6 py-10">
      <aside className="w-48 shrink-0">
        <nav className="space-y-1 text-sm">
          <Link href="/platform-admin" className="block rounded-md px-3 py-2 font-medium text-neutral-700 hover:bg-neutral-100">
            Organizations
          </Link>
        </nav>
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  );
}
