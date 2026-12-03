import { requirePortal } from "@/lib/auth/session";

export default async function FamilyLayout({ children }: { children: React.ReactNode }) {
  await requirePortal("family");
  return <div className="mx-auto max-w-6xl px-4 py-10">{children}</div>;
}
