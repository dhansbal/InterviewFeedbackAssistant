import Link from "next/link";
import { redirect } from "next/navigation";
import { SheetView } from "@/components/SheetView";
import { BottomBar, Page, Tag, primaryButton } from "@/components/ui";
import { sampleNote, sampleResult, sampleTemplate } from "@/lib/sample";
import { getUser } from "@/lib/supabase/server";
import { signInDemo } from "./login/actions";

export default async function Landing() {
  const { user } = await getUser();
  if (user) redirect("/app");

  return (
    <Page>
      <header className="flex items-center justify-between">
        <span className="text-xl font-bold tracking-tight">Debrief</span>
        <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">
          Sign in
        </Link>
      </header>

      <h1 className="mt-8 text-3xl font-bold leading-tight tracking-tight">
        Your evaluation sheet, filled from a 2-minute voice note
      </h1>
      <p className="mt-3 text-slate-600">
        Upload your company&apos;s interview sheet once. After each interview, talk through how it went.
        Debrief fills in every field, shows the words behind each rating, and flags what you didn&apos;t cover.
      </p>

      <h2 className="mt-8 text-xs font-semibold uppercase tracking-wide text-slate-500">What you say</h2>
      <blockquote className="mt-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm italic text-slate-600 shadow-sm">
        &ldquo;{sampleNote}&rdquo;
      </blockquote>

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">What you get, 30 seconds later</h2>
        <Tag tone="green">Recommend: {sampleResult.recommendation}</Tag>
      </div>
      <div className="mt-2">
        <SheetView template={sampleTemplate} result={sampleResult} />
      </div>

      <p className="mt-6 text-center text-xs text-slate-500">
        No recording of the candidate. Your audio is deleted once it&apos;s transcribed.
      </p>

      <BottomBar>
        <form action={signInDemo}>
          <button className={primaryButton}>Try the demo</button>
        </form>
      </BottomBar>
    </Page>
  );
}
