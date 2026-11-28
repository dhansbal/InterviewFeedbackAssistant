import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "./pending";
import type { ComponentProps, ReactNode } from "react";

/* ---------- Buttons and inputs ---------- */

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-50";

export const primaryButton = `${buttonBase} w-full bg-accent px-5 py-3.5 text-base text-white shadow-lg shadow-indigo-600/20 hover:bg-accent-strong md:w-auto md:py-3`;

export const secondaryButton = `${buttonBase} border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm hover:border-slate-300 hover:bg-slate-50`;

export const ghostButton = `${buttonBase} px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900`;

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-base text-slate-900 shadow-sm placeholder:text-slate-400 transition focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-100";

/* ---------- Brand ---------- */

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <span className={`brand-gradient inline-flex shrink-0 items-center justify-center rounded-xl shadow-md shadow-indigo-600/30 ${className}`}>
      <svg viewBox="0 0 24 24" className="size-[55%]" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
        <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" />
      </svg>
    </span>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="Debrief home">
      <LogoMark />
      <span className="text-lg font-bold tracking-tight text-ink">Debrief</span>
    </Link>
  );
}

/* ---------- Layout ---------- */

export function Page({ children, width = "wide" }: { children: ReactNode; width?: "narrow" | "medium" | "wide" }) {
  const max = { narrow: "max-w-xl", medium: "max-w-3xl", wide: "max-w-6xl" }[width];
  return <main className={`mx-auto w-full ${max} px-4 pb-32 pt-6 sm:px-6 md:pb-16 md:pt-10 lg:px-8`}>{children}</main>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 text-sm font-medium text-indigo-600">{eyebrow}</div>}
        <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-slate-600">{description}</p>}
      </div>
      {actions && <div className="hidden shrink-0 gap-2 md:flex">{actions}</div>}
    </div>
  );
}

/** The screen's main action: pinned to the thumb on phones, inline on desktop. */
export function ActionBar({ children, desktop = true }: { children: ReactNode; desktop?: boolean }) {
  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200/80 bg-white/90 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 backdrop-blur md:hidden print:hidden">
        <div className="mx-auto flex max-w-xl flex-col gap-2">{children}</div>
      </div>
      {desktop && <div className="mt-8 hidden justify-end gap-3 md:flex print:hidden">{children}</div>}
    </>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/50 md:p-6 ${className}`}>
      {children}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{children}</h2>;
}

type Tone = "amber" | "red" | "green" | "indigo" | "slate";
const tones: Record<Tone, string> = {
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-rose-50 text-rose-700 ring-rose-200",
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function Tag({ tone, children, className = "" }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="animate-rise mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {message}
    </p>
  );
}

export function BackLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900 print:hidden"
    >
      <LinkIcon icon={<ArrowLeft className="size-4" aria-hidden />} />
      {children}
    </Link>
  );
}

/** Progress through the one-time role setup. */
export function Stepper({ step }: { step: 1 | 2 | 3 }) {
  const steps = ["Role", "Sheet", "Record"];
  return (
    <ol className="mb-6 flex items-center gap-2 text-sm print:hidden" aria-label="Setup progress">
      {steps.map((label, i) => {
        const n = i + 1;
        const done = n < step;
        const current = n === step;
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
                done ? "bg-indigo-600 text-white" : current ? "bg-indigo-100 text-indigo-700 ring-2 ring-indigo-600" : "bg-slate-100 text-slate-500"
              }`}
              aria-current={current ? "step" : undefined}
            >
              {done ? <Check className="size-3.5" aria-hidden /> : n}
            </span>
            <span className={current ? "font-semibold text-ink" : "text-slate-500"}>{label}</span>
            {n < steps.length && <span className="mx-1 h-px w-6 bg-slate-300 sm:w-10" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

/** Initials in a soft circle, used for candidates. */
export function Avatar({ label, size = "md" }: { label: string; size?: "md" | "lg" }) {
  const letters = label.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase() || "?";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 font-semibold text-indigo-700 ${
        size === "lg" ? "size-14 text-lg" : "size-10 text-sm"
      }`}
      aria-hidden
    >
      {letters}
    </span>
  );
}
