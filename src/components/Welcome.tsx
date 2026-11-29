"use client";

import { LoaderCircle, ShieldCheck } from "lucide-react";
import { useActionState } from "react";
import { signIn, type AuthState } from "@/app/login/actions";
import { ErrorNote, Logo, inputClass, primaryButton } from "./ui";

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
    <div className="brand-glow flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
        <Logo />
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-4 pb-5 sm:px-6 lg:grid-cols-[1fr_400px] lg:gap-16 lg:px-8">
        <section>
          <p className="text-sm font-semibold text-indigo-600">For interview panelists</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
            Interview feedback, written in two minutes.
          </h1>
          <p className="mt-3 max-w-xl text-slate-600 lg:text-lg">
            Talk after the interview. Debrief fills your company&apos;s own evaluation sheet and flags what you didn&apos;t cover.
          </p>
          <ol className="mt-6 hidden max-w-xl gap-x-6 gap-y-4 sm:grid sm:grid-cols-2">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">{i + 1}</span>
                <span>
                  <span className="block font-semibold text-ink">{title}</span>
                  <span className="block text-sm text-slate-600">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-indigo-900/5 md:p-8">
          <h2 className="text-xl font-bold text-ink">Sign in</h2>
          <p className="mt-1 text-sm text-slate-500">Invite-only while we test.</p>
          <form action={action} className="mt-5 space-y-4" data-nav="true">
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Email</span>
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
          <p className="mt-5 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="size-4 shrink-0 text-emerald-600" aria-hidden /> The candidate is never recorded. Audio is deleted after transcription.
          </p>
        </section>

        <ol className="grid grid-cols-2 gap-3 sm:hidden">
          {STEPS.map(([title], i) => (
            <li key={title} className="flex items-center gap-2 text-sm text-slate-700">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">{i + 1}</span>
              {title}
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
