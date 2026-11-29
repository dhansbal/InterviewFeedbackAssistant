import { ArrowDown, Briefcase, ClipboardList, FileCheck, Info, ListChecks, Mic, Quote, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LinkIcon } from "@/components/pending";
import { Logo, Tag, secondaryButton } from "@/components/ui";
import { sampleNote, sampleResult, sampleTemplate } from "@/lib/sample";
import { scaleLabel, scoreTone } from "@/lib/scores";
import { getUser } from "@/lib/supabase/server";

const WAVE = [6, 14, 22, 12, 28, 18, 32, 20, 10, 24, 30, 16, 8, 20, 26, 12, 18, 28, 14, 22, 10, 16, 24, 8];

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
  { icon: Briefcase, title: "Pick the role", body: "Its job description and evaluation sheet load with it. New role? Upload the JD and your company's sheet." },
  { icon: Mic, title: "Record or type", body: "Right after the interview, talk for two minutes on your phone, or type your notes." },
  { icon: FileCheck, title: "Check your notes", body: "Your voice note becomes text first. Fix anything we misheard before the sheet is filled." },
  { icon: ClipboardList, title: "Get the filled sheet", body: "See it in your sheet's own layout, edit any answer, then export a PDF or share a link." },
];

const FEATURES = [
  { icon: ClipboardList, title: "Your company's sheet", body: "Not a generic summary. The exact form your team already uses." },
  { icon: Quote, title: "Evidence for every rating", body: "Each score shows the words behind it, checked against your notes." },
  { icon: ListChecks, title: "Gaps flagged", body: "Criteria you didn't cover are marked for the next interviewer." },
];

export default async function Landing() {
  const { user } = await getUser();
  if (user) redirect("/app");

  return (
    <div className="brand-glow min-h-dvh overflow-x-clip">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Logo />
        <Link href="/login" className={`${secondaryButton} !rounded-full !px-5`}>
          <LinkIcon /> Sign in
        </Link>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-6 sm:px-6 md:pt-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-8 lg:pb-20">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/70 px-3 py-1 text-sm font-medium text-indigo-700">
              <span className="size-1.5 rounded-full bg-indigo-500" /> For interview panelists
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl">
              Your evaluation sheet,{" "}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">filled from a voice note</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Talk for two minutes after each interview. Debrief fills in your company&apos;s own sheet, backs every
              rating with your words, and flags what you didn&apos;t cover.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <a href="#how" className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 hover:underline">
                See how it works <ArrowDown className="size-4" aria-hidden />
              </a>
              <span className="text-slate-500">Invite-only while we test</span>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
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

        <section id="how" className="scroll-mt-6 border-y border-slate-200/70 bg-white/70">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">How it works</h2>
            <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ icon: Icon, title, body }, i) => (
                <li key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="text-sm font-semibold text-indigo-600">Step {i + 1}</span>
                  </div>
                  <h3 className="mt-3 font-semibold text-ink">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-3 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <Icon className="size-6 shrink-0 text-indigo-600" aria-hidden />
                <div>
                  <h3 className="font-semibold text-ink">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{body}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 flex items-start gap-2 text-sm text-slate-500">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            Why not just ChatGPT? It gives a different format each time and won&apos;t tell you what you missed. Debrief keeps
            your rubric, checks every quote against your notes, and keeps a role&apos;s candidates in one place.
          </p>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 py-8 text-center text-sm text-slate-500">
        Debrief · Built for the HelloPM buildathon
      </footer>
    </div>
  );
}
