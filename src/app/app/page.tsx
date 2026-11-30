import { CalendarDays, ChevronRight, ClipboardList, Inbox, ThumbsDown, ThumbsUp, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { LinkIcon } from "@/components/pending";
import { Avatar, IconChip, Page, PageHeader, Tag } from "@/components/ui";
import { roundOf } from "@/lib/library";
import { ensureLibrary } from "@/lib/library-seed";
import { formatDate, recommendationTone } from "@/lib/scores";
import { getUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Phones: one compact row of four numbers. Desktop: four stat cards. */
function Stat({ label, value, hint, icon: Icon, tone }: { label: string; value: number | string; hint?: string; icon: LucideIcon; tone: "blue" | "green" | "red" | "slate" }) {
  return (
    <div className="flex flex-col items-center px-2 py-2.5 text-center transition md:flex-row md:items-start md:gap-3 md:rounded-xl md:border md:border-slate-200 md:bg-white md:px-4 md:py-3.5 md:text-left md:hover:border-slate-300 md:hover:shadow-sm">
      <IconChip tone={tone} className="mb-1 size-6 md:order-last md:mb-0 md:ml-auto md:size-9">
        <Icon className="size-3.5 md:size-[18px]" aria-hidden />
      </IconChip>
      <div className="md:min-w-0">
        <div className="hidden text-xs font-medium text-slate-500 md:block">{label}</div>
        <div className="text-lg font-semibold tabular-nums tracking-tight text-ink md:mt-1 md:text-2xl">{value}</div>
        <div className="text-[11px] font-medium text-slate-500 md:hidden">{label}</div>
        {hint && <div className="mt-0.5 hidden text-xs text-slate-400 md:block">{hint}</div>}
      </div>
    </div>
  );
}

const DAY = 24 * 60 * 60 * 1000;

export default async function EvaluationsPage() {
  const { supabase } = await getUser();
  await ensureLibrary(supabase);

  const { data: evaluations } = await supabase
    .from("evaluations")
    .select("id, candidate_label, created_at, template_snapshot->>name, result->>recommendation, roles(title)")
    .order("created_at", { ascending: false })
    .limit(50);

  const list = evaluations ?? [];
  const now = Date.now();
  const thisWeek = list.filter((e) => now - new Date(e.created_at).getTime() < 7 * DAY).length;
  const recommended = list.filter((e) => e.recommendation && recommendationTone(e.recommendation) === "green").length;
  const rejected = list.filter((e) => e.recommendation && recommendationTone(e.recommendation) === "red").length;
  const share = (n: number) => (list.length ? `${Math.round((n / list.length) * 100)}% of evaluations` : "—");

  return (
    <Page width="wide">
      <PageHeader title="Recent evaluations" description="Every evaluation sheet you've filled, newest first." hideDescriptionOnPhone />

      <div className="mt-4 grid grid-cols-4 divide-x divide-slate-100 rounded-xl border border-slate-200 bg-white md:mt-6 md:gap-3 md:divide-x-0 md:border-0 md:bg-transparent">
        <Stat label="Evaluations" value={list.length} hint="All time" icon={ClipboardList} tone="blue" />
        <Stat label="This week" value={thisWeek} hint="Last 7 days" icon={CalendarDays} tone="slate" />
        <Stat label="Recommended" value={recommended} hint={share(recommended)} icon={ThumbsUp} tone="green" />
        <Stat label="Rejected" value={rejected} hint={share(rejected)} icon={ThumbsDown} tone="red" />
      </div>

      <div className="mt-4 md:mt-6">
        {!list.length ? (
          <div className="animate-rise rounded-xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
            <IconChip className="mx-auto mb-3 size-11"><Inbox className="size-5" aria-hidden /></IconChip>
            <p className="font-semibold text-ink">No evaluations yet</p>
            <p className="mt-1 text-sm text-slate-500">Right after your next interview, start a debrief. It takes about two minutes.</p>
          </div>
        ) : (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1.4fr)_minmax(0,1fr)_130px_110px_20px] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 md:grid">
              <span>Candidate</span>
              <span>Role</span>
              <span>Round</span>
              <span>Recommendation</span>
              <span>Date</span>
              <span />
            </div>
            <ul className="stagger divide-y divide-slate-100">
              {list.map((e, i) => {
                const role = Array.isArray(e.roles) ? e.roles[0] : e.roles;
                return (
                  <li key={e.id} style={{ "--i": i } as CSSProperties}>
                    <Link
                      href={`/app/evaluations/${e.id}`}
                      className="group flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 md:grid md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.4fr)_minmax(0,1fr)_130px_110px_20px] md:gap-4 md:px-5"
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <Avatar label={e.candidate_label} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ink">{e.candidate_label}</span>
                          <span className="block truncate text-xs text-slate-500 md:hidden">
                            {role?.title} · {roundOf(e.name ?? "")}
                          </span>
                        </span>
                      </span>
                      <span className="hidden truncate text-sm text-slate-600 md:block">{role?.title}</span>
                      <span className="hidden truncate text-sm text-slate-600 md:block">{roundOf(e.name ?? "")}</span>
                      <span className="shrink-0">
                        {e.recommendation ? (
                          <Tag tone={recommendationTone(e.recommendation)} className="!px-2 !py-0.5 !text-[11px] md:!px-2.5 md:!py-1 md:!text-xs">
                            {e.recommendation}
                          </Tag>
                        ) : (
                          <span className="text-sm text-slate-400">—</span>
                        )}
                      </span>
                      <span className="hidden text-sm tabular-nums text-slate-500 md:block">{formatDate(e.created_at)}</span>
                      <span className="hidden md:inline">
                        <LinkIcon className="size-4 text-blue-500" icon={<ChevronRight className="size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden />} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

      </div>
    </Page>
  );
}
