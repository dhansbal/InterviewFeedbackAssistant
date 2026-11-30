"use client";

import { Briefcase, ClipboardList, FileText, Mic, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkIcon } from "./pending";

const LINKS: { href: string; label: string; short: string; icon: LucideIcon; match: (p: string) => boolean }[] = [
  { href: "/app", label: "Evaluations", short: "Evaluations", icon: ClipboardList, match: (p: string) => p === "/app" || p.startsWith("/app/evaluations") },
  { href: "/app/roles", label: "Roles", short: "Roles", icon: Briefcase, match: (p: string) => p.startsWith("/app/roles") },
  { href: "/app/sheets", label: "Evaluation sheets", short: "Sheets", icon: FileText, match: (p: string) => p.startsWith("/app/sheets") || p.startsWith("/app/templates") },
];

/** Section links: inline pills in the header on desktop. */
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
            className={`group inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
              on ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
            }`}
          >
            <l.icon className={`size-4 transition ${on ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"}`} aria-hidden />
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Section links on phones: three equal tabs with an underline, under the header. */
export function AppTabs() {
  const path = usePathname();
  return (
    <nav className="grid grid-cols-3 border-t border-slate-100 md:hidden" aria-label="Sections">
      {LINKS.map((l) => {
        const on = l.match(path);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={on ? "page" : undefined}
            className={`-mb-px inline-flex items-center justify-center gap-1.5 border-b-2 py-2.5 text-sm font-medium transition-colors active:bg-slate-50 ${
              on ? "border-accent text-accent" : "border-transparent text-slate-500 hover:text-ink"
            }`}
          >
            <l.icon className="size-4" aria-hidden />
            {l.short}
          </Link>
        );
      })}
    </nav>
  );
}

/** The app's main action, in the header. Debriefs start only here. */
export function NewDebriefLink({ className = "" }: { className?: string }) {
  const path = usePathname();
  // On phones, only the section pages show it; other screens keep one main button at the bottom.
  const onPhone = ["/app", "/app/roles", "/app/sheets"].includes(path);
  return (
    <Link href="/app/new" className={`${onPhone ? "inline-flex" : "hidden md:inline-flex"} ${className}`}>
      <LinkIcon icon={<Mic className="size-4" aria-hidden />} /> New debrief
    </Link>
  );
}
