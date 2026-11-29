import { ArrowRight, Lock } from "lucide-react";
import Link from "next/link";
import { EvaluationHeader } from "@/components/EvaluationHeader";
import { LinkIcon } from "@/components/pending";
import { SheetView } from "@/components/SheetView";
import { Logo, LogoMark } from "@/components/ui";
import { formatDate } from "@/lib/scores";
import { createClient } from "@/lib/supabase/server";
import { TemplateStructure, type EvaluationResult } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

type Shared = {
  candidate_label: string;
  role_title: string;
  template: unknown;
  result: EvaluationResult;
  created_at: string;
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-slate-200/70 bg-white/80 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            <Lock className="size-3.5" aria-hidden /> Read-only
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 md:py-12">{children}</main>
    </div>
  );
}

/** The referral loop: every shared sheet invites the recruiter or panelist reading it. */
function TryDebrief() {
  return (
    <aside className="brand-gradient relative overflow-hidden rounded-2xl p-6 text-white shadow-lg shadow-indigo-600/20 print:hidden md:flex md:items-center md:justify-between md:gap-6 md:p-8">
      <div className="flex items-start gap-4">
        <LogoMark className="size-11 bg-white/15 shadow-none" />
        <div>
          <p className="text-lg font-semibold">Write feedback like this in two minutes</p>
          <p className="mt-1 text-sm text-indigo-100">
            Talk after the interview; Debrief fills your company&apos;s own evaluation sheet, with your words as evidence.
          </p>
        </div>
      </div>
      <Link
        href="/?ref=share#how"
        className="mt-5 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-indigo-700 shadow transition hover:bg-indigo-50 active:scale-[0.98] md:mt-0 md:w-auto"
      >
        See how it works <LinkIcon icon={<ArrowRight className="size-4" aria-hidden />} />
      </Link>
    </aside>
  );
}

// Read-only view for the recruiter or hiring manager. No account needed.
export default async function SharedEvaluation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_shared_evaluation", { token });
  const shared = data as Shared | null;

  if (!shared) {
    return (
      <Shell>
        <div className="py-16 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Lock className="size-6" aria-hidden />
          </span>
          <h1 className="mt-5 text-2xl font-bold text-ink">This evaluation is no longer shared</h1>
          <p className="mt-2 text-slate-600">Ask the interviewer for a new link.</p>
        </div>
      </Shell>
    );
  }

  const template = TemplateStructure.parse(shared.template);
  return (
    <Shell>
      <div className="space-y-5">
        <EvaluationHeader
          candidate={shared.candidate_label}
          roleTitle={shared.role_title}
          subtitle={`${template.name} · ${formatDate(shared.created_at)}`}
          result={shared.result}
        />
        <SheetView template={template} result={shared.result} />
        <p className="text-center text-xs text-slate-400">Filled with Debrief from the interviewer&apos;s own notes.</p>
        <TryDebrief />
      </div>
    </Shell>
  );
}
