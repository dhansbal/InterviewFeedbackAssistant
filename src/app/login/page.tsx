"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState, useState } from "react";
import { ErrorNote, Page, inputClass, primaryButton } from "@/components/ui";
import { signIn, signInDemo, signUp, type AuthState } from "./actions";

function LoginForm() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "in" ? signIn : signUp, {
    error: null,
  });
  const demoDown = useSearchParams().get("demo") === "unavailable";

  return (
    <Page>
      <Link href="/" className="text-xl font-bold tracking-tight">
        Debrief
      </Link>
      <h1 className="mt-8 text-2xl font-bold">{mode === "in" ? "Sign in" : "Create your account"}</h1>

      <form action={action} className="mt-6 space-y-3">
        <label className="block">
          <span className="text-sm text-slate-600">Email</span>
          <input name="email" type="email" autoComplete="email" required className={`${inputClass} mt-1`} />
        </label>
        <label className="block">
          <span className="text-sm text-slate-600">Password</span>
          <input
            name="password"
            type="password"
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            required
            minLength={mode === "up" ? 8 : undefined}
            className={`${inputClass} mt-1`}
          />
        </label>
        <ErrorNote message={state.error} />
        {state.notice && <p className="text-sm text-green-700">{state.notice}</p>}
        <button className={`${primaryButton} mt-2`} disabled={pending}>
          {pending ? "One moment…" : mode === "in" ? "Sign in" : "Create account"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => setMode(mode === "in" ? "up" : "in")}
        className="mt-4 w-full text-center text-sm text-slate-600 underline"
      >
        {mode === "in" ? "New here? Create an account" : "Have an account? Sign in"}
      </button>

      <div className="mt-10 border-t border-slate-200 pt-6 text-center">
        <form action={signInDemo}>
          <button className="text-sm font-medium text-accent underline">Or try the demo account</button>
        </form>
        {demoDown && <ErrorNote message="The demo account isn't set up yet." />}
      </div>
    </Page>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
