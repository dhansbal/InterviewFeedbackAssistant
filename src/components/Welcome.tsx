"use client";

import { LoaderCircle, ShieldCheck } from "lucide-react";
import { useActionState } from "react";
import { signIn, type AuthState } from "@/app/login/actions";
import { ErrorNote, LogoMark, inputClass, primaryButton } from "./ui";

const STEPS = [
  ["Pick the role", "Its job description and evaluation sheet load with it."],
  ["Talk or type", "Two minutes of notes, right after the interview."],
  ["Check the text", "Fix anything misheard before anything is filled."],
  ["Get the sheet", "Every rating backed by your words. Edit, export or share."],
];

/** The front door: what Debrief does, and the sign-in form, on one screen. */
export function Welcome() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, { error: null });

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      <section className="bg-navy px-5 pb-6 pt-5 text-white sm:px-8 lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-10">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-8 bg-white/10 ring-1 ring-white/20" />
          <span className="text-base font-semibold tracking-tight">Debrief</span>
        </div>
        <div className="mt-6 max-w-xl lg:mt-0">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-200">Structured interview feedback</p>
          <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
            Interview feedback, written in two minutes.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-300">
            Talk after the interview. Debrief fills your company&apos;s own evaluation sheet and flags what you didn&apos;t cover.
          </p>
          <ol className="mt-8 hidden gap-5 sm:grid sm:grid-cols-2">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="border-t border-white/15 pt-3">
                <span className="font-mono text-xs text-blue-200">0{i + 1}</span>
                <span className="mt-1 block text-sm font-semibold">{title}</span>
                <span className="mt-0.5 block text-sm text-slate-400">{body}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-10 hidden items-center gap-2 text-xs text-slate-400 lg:flex">
          <ShieldCheck className="size-4 shrink-0 text-emerald-400" aria-hidden /> The candidate is never recorded. Audio is deleted after transcription.
        </p>
      </section>

      <main className="flex flex-col justify-start bg-white px-5 py-6 lg:justify-center sm:px-8 lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          <h2 className="text-xl font-semibold tracking-tight text-ink">Sign in</h2>
          <p className="mt-1 text-sm text-slate-500">Access is by invitation while we test. Testers: use the login you were sent.</p>
          <form action={action} className="mt-6 space-y-4" data-nav="true">
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Work email</span>
              <input name="email" type="email" autoComplete="email" required className={`${inputClass} mt-1.5`} />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Password</span>
              <input name="password" type="password" autoComplete="current-password" required className={`${inputClass} mt-1.5`} />
            </label>
            <ErrorNote message={state.error} />
            <button className={`${primaryButton} !w-full`} disabled={pending} aria-busy={pending}>
              {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
              {pending ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <ol className="mt-6 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-4 sm:hidden">
            {STEPS.map(([title], i) => (
              <li key={title} className="flex items-center gap-2 text-sm text-slate-600">
                <span className="font-mono text-xs text-accent">0{i + 1}</span> {title}
              </li>
            ))}
          </ol>
        </div>
      </main>
    </div>
  );
}
