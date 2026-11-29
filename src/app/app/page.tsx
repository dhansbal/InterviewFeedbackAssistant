import { ChevronRight, Mic } from "lucide-react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { ActionBar, Avatar, Page, PageHeader, Tag, primaryButton } from "@/components/ui";
import { ensureLibrary } from "@/lib/library-seed";
import { formatDate, recommendationTone } from "@/lib/scores";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function NewDebriefButton() {
  return (
    <Link href="/app/new" className={primaryButton}>
      <LinkIcon icon={<Mic className="size-4" aria-hidden />} /> New debrief
    </Link>
  );
}

export default async function EvaluationsPage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);

  const { data: evaluations } = await supabase
    .from("evaluations")
    .select("id, candidate_label, created_at, result->>recommendation, roles(title)")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <Page width="medium">
      <PageHeader title="Recent evaluations" description="Every sheet you've filled, newest first." />

      {!evaluations?.length ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
          <p className="font-semibold text-ink">No evaluations yet</p>
          <p className="mt-1 text-sm text-slate-500">Right after your next interview, start a debrief. It takes about two minutes.</p>
          <div className="mt-5 hidden justify-center md:flex">
            <NewDebriefButton />
          </div>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          {evaluations.map((e) => {
            const role = Array.isArray(e.roles) ? e.roles[0] : e.roles;
            return (
              <li key={e.id}>
                <Link href={`/app/evaluations/${e.id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50 md:px-5">
                  <Avatar label={e.candidate_label} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{e.candidate_label}</span>
                    <span className="block truncate text-sm text-slate-500">
                      {role?.title} · {formatDate(e.created_at)}
                    </span>
                  </span>
                  {e.recommendation && <Tag tone={recommendationTone(e.recommendation)}>{e.recommendation}</Tag>}
                  <LinkIcon className="size-4 text-indigo-500" icon={<ChevronRight className="size-4 text-slate-300" aria-hidden />} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <ActionBar desktop={false}>
        <NewDebriefButton />
      </ActionBar>
    </Page>
  );
}
