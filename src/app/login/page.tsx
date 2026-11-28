"use client";

import { ArrowRight, LoaderCircle, Quote, ShieldCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState, useState } from "react";
import { SubmitButton } from "@/components/pending";
import { ErrorNote, Logo, LogoMark, inputClass, primaryButton } from "@/components/ui";
import { signIn, signInDemo, signUp, type AuthState } from "./actions";

function BrandPanel() {
  return (
    <aside className="brand-gradient relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
      <div className="absolute -right-24 -top-24 size-96 rounded-full bg-white/10 blur-3xl" aria-hidden />
      <div className="flex items-center gap-2.5">
        <LogoMark className="size-9 bg-white/15 shadow-none" />
        <span className="text-lg font-bold">Debrief</span>
      </div>
      <div>
        <h2 className="max-w-md text-4xl font-bold leading-tight">Feedback written before your next meeting starts.</h2>
        <ul className="mt-8 space-y-3 text-indigo-100">
          {["Fills your company's own evaluation sheet", "Every rating backed by your own words", "Criteria you missed are flagged"].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <ShieldCheck className="size-5 text-white/80" aria-hidden /> {t}
            </li>
          ))}
        </ul>
      </div>
      <figure className="rounded-2xl bg-white/10 p-5 backdrop-blur">
        <Quote className="size-5 text-white/60" aria-hidden />
        <blockquote className="mt-2 text-sm leading-relaxed text-indigo-50">
          Problem solving was good, she compared two cache options and picked the write-through one for a clear reason.
        </blockquote>
        <figcaption className="mt-3 text-xs text-indigo-200">Becomes: Problem solving · 3 · Strong, with that quote as evidence</figcaption>
      </figure>
    </aside>
  );
}

function LoginForm() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "in" ? signIn : signUp, { error: null });
  const demoDown = useSearchParams().get("demo") === "unavailable";

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <BrandPanel />
      <main className="brand-glow flex flex-col px-4 py-6 sm:px-6 lg:bg-none lg:px-16">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-bold tracking-tight text-ink">{mode === "in" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-2 text-slate-600">
            {mode === "in" ? "Sign in to your roles and evaluations." : "Set up your first role in about two minutes."}
          </p>

          <form action={action} className="mt-8 space-y-4" data-nav="true">
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Email</span>
              <input name="email" type="email" autoComplete="email" required className={`${inputClass} mt-1.5`} />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Password</span>
              <input
                name="password"
                type="password"
                autoComplete={mode === "in" ? "current-password" : "new-password"}
                required
                minLength={mode === "up" ? 8 : undefined}
                className={`${inputClass} mt-1.5`}
              />
              {mode === "up" && <span className="mt-1 block text-xs text-slate-500">At least 8 characters</span>}
            </label>
            <ErrorNote message={state.error} />
            {state.notice && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{state.notice}</p>}
            <button className={`${primaryButton} !w-full`} disabled={pending} aria-busy={pending}>
              {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
              {pending ? (mode === "in" ? "Signing in…" : "Creating your account…") : mode === "in" ? "Sign in" : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {mode === "in" ? "New to Debrief? " : "Already have an account? "}
            <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="font-semibold text-indigo-600 hover:underline">
              {mode === "in" ? "Create an account" : "Sign in"}
            </button>
          </p>

          <div className="mt-8 flex items-center gap-3 text-xs uppercase tracking-wider text-slate-400">
            <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
          </div>
          <form action={signInDemo} className="mt-6" data-nav="true">
            <SubmitButton
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-80"
              pendingLabel="Opening the demo…"
              icon={<ArrowRight className="size-4" aria-hidden />}
            >
              Explore the demo account
            </SubmitButton>
          </form>
          {demoDown && <ErrorNote message="The demo account isn't set up yet." />}
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
