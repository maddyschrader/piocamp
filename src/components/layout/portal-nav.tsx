"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type PortalNavItem = { href: string; label: string; phase?: number };

/** Sidebar navigation. Items with a `phase` aren't built yet and render as non-links. */
export function PortalNav({ items, label }: { items: PortalNavItem[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label}>
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => {
          if (item.phase) {
            return (
              <li key={item.href}>
                <span
                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-white/75"
                  aria-disabled="true"
                >
                  {item.label}
                  <span className="text-xs whitespace-nowrap text-white/75">Soon</span>
                </span>
              </li>
            );
          }
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-lg px-3 py-2 font-medium text-white hover:bg-white/10",
                  active && "bg-white/15 shadow-[inset_3px_0_0_#F5A623]",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
