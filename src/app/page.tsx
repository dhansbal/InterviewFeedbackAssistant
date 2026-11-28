import {
  ArrowRight,
  AudioLines,
  ClipboardList,
  FileUp,
  Info,
  Link2,
  ListChecks,
  Mic,
  Quote,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LinkIcon, SubmitButton } from "@/components/pending";
import { Logo, LogoMark, Tag, ghostButton, primaryButton } from "@/components/ui";
import { sampleNote, sampleResult, sampleTemplate } from "@/lib/sample";
import { scaleLabel, scoreTone } from "@/lib/scores";
import { getUser } from "@/lib/supabase/server";
import { signInDemo } from "./login/actions";

const WAVE = [6, 14, 22, 12, 28, 18, 32, 20, 10, 24, 30, 16, 8, 20, 26, 12, 18, 28, 14, 22, 10, 16, 24, 8];

function DemoButton({ className = "" }: { className?: string }) {
  return (
    <form action={signInDemo} className={className} data-nav="true">
      <SubmitButton className={`${primaryButton} md:px-6`} pendingLabel="Opening the demo…" icon={<ArrowRight className="size-4" aria-hidden />}>
        Try the demo
      </SubmitButton>
    </form>
  );
}

/** Voice note in, filled sheet out: the product in one picture. */
function ProductPreview() {
  const fields = sampleTemplate.sections.flatMap((s) => s.fields);
  const byId = new Map(sampleResult.fields.map((f) => [f.field_id, f]));
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-indigo-200/60 via-violet-200/40 to-transparent blur-2xl" />

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-indigo-900/5">
        <div className="flex items-center gap-3">
          <span className="brand-gradient flex size-10 items-center justify-center rounded-full text-white">
            <Mic className="size-5" aria-hidden />
          </span>
          <div className="flex h-8 flex-1 items-center gap-[3px]" aria-hidden>
            {WAVE.map((h, i) => (
              <span key={i} className="w-[3px] rounded-full bg-indigo-300" style={{ height: h }} />
            ))}
          </div>
          <span className="text-sm font-medium tabular-nums text-slate-500">1:42</span>
        </div>
        <p className="mt-3 line-clamp-3 text-sm italic leading-relaxed text-slate-600">&ldquo;{sampleNote}&rdquo;</p>
      </div>

      <div className="my-3 flex items-center justify-center gap-2 text-xs font-medium text-indigo-600">
        <span className="h-px w-8 bg-indigo-200" /> 28 seconds later <span className="h-px w-8 bg-indigo-200" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-indigo-900/5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <p className="font-semibold text-ink">R.K. · Backend role</p>
            <p className="text-xs text-slate-500">{sampleTemplate.name}</p>
          </div>
          <Tag tone="green">{sampleResult.recommendation}</Tag>
        </div>
        <ul className="divide-y divide-slate-100">
          {fields.map((tf) => {
            const f = byId.get(tf.id)!;
            return (
              <li key={tf.id} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-ink">{tf.label}</span>
                  {f.rating !== null ? (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${scoreTone(sampleTemplate, f.rating).soft}`}>
                      {scaleLabel(sampleTemplate, f.rating)}
                    </span>
                  ) : (
                    <Tag tone="amber">Not assessed</Tag>
                  )}
                </div>
                {f.evidence[0] && (
                  <p className="mt-1 flex gap-1.5 text-xs italic text-slate-500">
                    <Quote className="mt-0.5 size-3 shrink-0 text-indigo-400" aria-hidden />
                    {f.evidence[0]}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

const STEPS = [
  { icon: FileUp, title: "Upload your sheet once", body: "PDF, screenshot or pasted text. We read its sections, fields and rating scale, and you confirm." },
  { icon: AudioLines, title: "Talk for 2 minutes", body: "Right after the interview, on your phone. Say how it went in your own words." },
  { icon: ClipboardList, title: "Review and send", body: "Every field filled, with your words as evidence. Export a PDF or share a link." },
];

const FEATURES = [
  { icon: ClipboardList, title: "Your company's sheet", body: "Not a generic summary. Debrief fills the exact form your team already uses." },
  { icon: Quote, title: "Evidence for every rating", body: "Each score shows the words that justify it, checked against your notes." },
  { icon: ListChecks, title: "Gaps flagged", body: "Criteria you didn't cover are marked, so the next interviewer can probe them." },
  { icon: Link2, title: "Share in one tap", body: "A read-only link for the recruiter or hiring manager. No account needed." },
];

export default async function Landing() {
  const { user } = await getUser();
  if (user) redirect("/app");

  return (
    <div className="brand-glow min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/login" className={ghostButton}>
            <LinkIcon /> Sign in
          </Link>
          <DemoButton className="hidden md:block" />
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-8 sm:px-6 md:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-8 lg:pb-24">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/70 px-3 py-1 text-sm font-medium text-indigo-700">
              <span className="size-1.5 rounded-full bg-indigo-500" /> For interview panelists
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Your evaluation sheet,{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">filled from a voice note</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Talk for two minutes after each interview. Debrief fills in your company&apos;s own sheet, backs every
              rating with your words, and flags what you didn&apos;t cover.
            </p>
            <div className="mt-8 hidden items-center gap-4 md:flex">
              <DemoButton />
              <span className="text-sm text-slate-500">No sign-up needed</span>
            </div>
            <ul className="mt-8 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-emerald-600" aria-hidden /> The candidate is never recorded
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-emerald-600" aria-hidden /> Audio deleted after transcription
              </li>
            </ul>
          </div>
          <ProductPreview />
        </section>

        <section className="border-y border-slate-200/70 bg-white/70">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">How it works</h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {STEPS.map(({ icon: Icon, title, body }, i) => (
                <li key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="text-sm font-semibold text-indigo-600">Step {i + 1}</span>
                  </div>
                  <h3 className="mt-4 font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="max-w-2xl text-2xl font-bold tracking-tight text-ink md:text-3xl">
            Built for the five minutes after an interview
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <Icon className="size-6 text-indigo-600" aria-hidden />
                <h3 className="mt-4 font-semibold text-ink">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 flex items-start gap-2 text-sm text-slate-500">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            Why not just ChatGPT? It gives a different format each time and won&apos;t tell you what you missed. Debrief keeps
            your rubric, checks every quote against your notes, and keeps a role&apos;s candidates in one place.
          </p>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="brand-gradient relative overflow-hidden rounded-3xl px-6 py-12 text-center text-white md:px-12">
            <LogoMark className="mx-auto size-12" />
            <h2 className="mt-5 text-2xl font-bold md:text-3xl">Write your next feedback in two minutes</h2>
            <p className="mx-auto mt-3 max-w-xl text-indigo-100">
              Try the demo with a sample role, or sign up and upload your own evaluation sheet.
            </p>
            <form action={signInDemo} className="mt-8" data-nav="true">
              <SubmitButton
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-indigo-700 shadow-lg transition hover:bg-indigo-50 disabled:opacity-80"
                pendingLabel="Opening the demo…"
                icon={<ArrowRight className="size-4" aria-hidden />}
              >
                Try the demo
              </SubmitButton>
            </form>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 py-8 pb-28 text-center text-sm text-slate-500 md:pb-8">
        Debrief · Built for the HelloPM buildathon
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200/80 bg-white/90 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 backdrop-blur md:hidden">
        <DemoButton />
      </div>
    </div>
  );
}
