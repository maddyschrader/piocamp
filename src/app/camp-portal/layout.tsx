import Link from "next/link";
import { requireCampStaff } from "@/lib/camp-portal";

export default async function CampPortalLayout({ children }: { children: React.ReactNode }) {
  const { organization } = await requireCampStaff();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 gap-8 px-6 py-10">
      <aside className="w-56 shrink-0">
        <p className="mb-4 truncate text-sm font-semibold text-neutral-500">{organization.name}</p>
        {organization.status === "PENDING" && (
          <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Your organization is pending approval. You can set up programs now — they&apos;ll go live once
            approved.
          </p>
        )}
        <nav className="space-y-1 text-sm">
          <Link href="/camp-portal" className="block rounded-md px-3 py-2 font-medium text-neutral-700 hover:bg-neutral-100">
            Dashboard
          </Link>
          <Link
            href="/camp-portal/programs"
            className="block rounded-md px-3 py-2 font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Programs & Sessions
          </Link>
          <Link
            href="/camp-portal/roster"
            className="block rounded-md px-3 py-2 font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Roster & Attendance
          </Link>
          <Link
            href="/camp-portal/bunks"
            className="block rounded-md px-3 py-2 font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Bunks & Groups
          </Link>
          <Link
            href="/camp-portal/health-center"
            className="block rounded-md px-3 py-2 font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Health Center
          </Link>
          <Link
            href="/camp-portal/staff"
            className="block rounded-md px-3 py-2 font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Staff
          </Link>
          <Link
            href="/camp-portal/announcements"
            className="block rounded-md px-3 py-2 font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Announcements
          </Link>
          <Link
            href="/camp-portal/settings"
            className="block rounded-md px-3 py-2 font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Settings
          </Link>
        </nav>
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  );
}
