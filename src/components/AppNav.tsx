"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/app", label: "Evaluations", match: (p: string) => p === "/app" || p.startsWith("/app/evaluations") },
  { href: "/app/roles", label: "Roles", match: (p: string) => p.startsWith("/app/roles") },
  { href: "/app/sheets", label: "Evaluation sheets", match: (p: string) => p.startsWith("/app/sheets") || p.startsWith("/app/templates") },
];

/** Section links: inline in the header on desktop, a tab row under it on phones. */
export function AppNav({ className = "" }: { className?: string }) {
  const path = usePathname();
  return (
    <nav className={className} aria-label="Sections">
      {LINKS.map((l) => {
        const on = l.match(path);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={on ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
              on ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
