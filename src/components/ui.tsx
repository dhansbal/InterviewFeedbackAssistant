import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "./pending";
import type { ComponentProps, ReactNode } from "react";

/* ---------- Buttons and inputs ---------- */

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-50";

export const primaryButton = `${buttonBase} w-full bg-accent px-4 py-3 text-sm text-white shadow-sm hover:bg-accent-strong hover:shadow-md hover:shadow-blue-900/10 md:w-auto md:py-2.5`;

export const secondaryButton = `${buttonBase} border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm hover:border-slate-300 hover:bg-slate-50`;

/** A page's main action in its header: compact on phones, full size on desktop. */
export const headerButton = `${buttonBase} shrink-0 bg-accent-soft px-3 py-2 text-sm text-accent hover:bg-blue-100 md:bg-accent md:px-4 md:py-2.5 md:text-white md:shadow-sm md:hover:bg-accent-strong`;

export const ghostButton = `${buttonBase} px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900`;

export const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[15px] text-slate-900 shadow-sm placeholder:text-slate-400 transition focus:border-accent focus:outline-none focus:ring-3 focus:ring-blue-100";

/** A list or grid card that lifts slightly on hover and presses in on tap. */
export const liftCard =
  "transition duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[0_6px_16px_rgba(15,27,45,0.08)] active:translate-y-0 active:scale-[0.99] motion-reduce:translate-none motion-reduce:scale-100";

/** A small tinted square holding an icon. */
export function IconChip({ children, tone = "blue", className = "" }: { children: ReactNode; tone?: "blue" | "green" | "red" | "amber" | "slate"; className?: string }) {
  const t = {
    blue: "bg-accent-soft text-accent",
    green: "bg-emerald-50 text-emerald-600",
    red: "bg-rose-50 text-rose-600",
    amber: "bg-amber-50 text-amber-600",
    slate: "bg-slate-100 text-slate-500",
  }[tone];
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-lg ${t} ${className}`}>{children}</span>;
}

/* ---------- Brand ---------- */

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <span className={`brand-gradient inline-flex shrink-0 items-center justify-center rounded-lg ${className}`}>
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
      <span className="text-base font-semibold tracking-tight text-ink">Debrief</span>
    </Link>
  );
}

/* ---------- Layout ---------- */

export function Page({ children, width = "wide" }: { children: ReactNode; width?: "narrow" | "medium" | "wide" }) {
  const max = { narrow: "max-w-xl", medium: "max-w-3xl", wide: "max-w-6xl" }[width];
  return <main className={`mx-auto w-full ${max} px-4 pb-28 pt-5 sm:px-6 md:pb-16 md:pt-10 lg:px-8`}>{children}</main>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  actionsOnPhone = false,
  hideDescriptionOnPhone = false,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Show the actions beside the title on phones too (pages without a bottom action bar). */
  actionsOnPhone?: boolean;
  /** Keep phone screens short: the description shows from tablet width up. */
  hideDescriptionOnPhone?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 md:items-end md:gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-accent md:mb-1.5">{eyebrow}</div>}
        <h1 className="text-xl font-semibold tracking-tight text-ink md:text-[1.6rem] md:leading-tight">{title}</h1>
        {description && (
          <p className={`mt-1 max-w-2xl text-sm text-slate-500 md:mt-1.5 ${hideDescriptionOnPhone ? "hidden md:block" : ""}`}>{description}</p>
        )}
      </div>
      {actions && <div className={`${actionsOnPhone ? "flex" : "hidden md:flex"} shrink-0 gap-2`}>{actions}</div>}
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
    <div className={`rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,27,45,0.04)] md:p-6 ${className}`}>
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
  indigo: "bg-blue-50 text-blue-700 ring-blue-200",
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
      className="mb-3 inline-flex items-center gap-1.5 text-sm md:mb-4 font-medium text-slate-500 transition hover:text-slate-900 print:hidden"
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
                done ? "bg-blue-600 text-white" : current ? "bg-blue-100 text-blue-700 ring-2 ring-blue-600" : "bg-slate-100 text-slate-500"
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
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-700 ${
        size === "lg" ? "size-12 text-base" : "size-9 text-xs"
      }`}
      aria-hidden
    >
      {letters}
    </span>
  );
}
