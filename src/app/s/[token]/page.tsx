import { SheetView } from "@/components/SheetView";
import { Page, Tag } from "@/components/ui";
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

// Read-only view for the recruiter or hiring manager. No account needed.
export default async function SharedEvaluation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_shared_evaluation", { token });
  const shared = data as Shared | null;

  if (!shared) {
    return (
      <Page>
        <p className="text-xl font-bold">Debrief</p>
        <h1 className="mt-8 text-2xl font-bold">This evaluation is no longer shared</h1>
        <p className="mt-2 text-slate-600">Ask the interviewer for a new link.</p>
      </Page>
    );
  }

  const template = TemplateStructure.parse(shared.template);
  return (
    <Page>
      <p className="text-sm font-bold tracking-tight text-slate-500">Debrief · shared evaluation</p>
      <h1 className="mt-3 text-2xl font-bold">
        {shared.candidate_label} · {shared.role_title}
      </h1>
      <p className="text-sm text-slate-500">
        {template.name} · {new Date(shared.created_at).toLocaleDateString()}
      </p>
      <div className="mt-3">
        <Tag tone="green">Recommendation: {shared.result.recommendation}</Tag>
      </div>
      <div className="mt-4">
        <SheetView template={template} result={shared.result} />
      </div>
    </Page>
  );
}
