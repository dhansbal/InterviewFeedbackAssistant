import { CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";
import { recommendationTone, sheetStats } from "@/lib/scores";
import type { EvaluationResult } from "@/lib/types";
import { Avatar, Tag } from "./ui";

/** Candidate, role, recommendation and how complete the sheet is. */
export function EvaluationHeader({
  candidate,
  roleTitle,
  subtitle,
  result,
  extra,
}: {
  candidate: string;
  roleTitle: string;
  subtitle: ReactNode;
  result: EvaluationResult;
  extra?: ReactNode;
}) {
  const stats = sheetStats(result);
  const pct = stats.total ? Math.round((stats.assessed / stats.total) * 100) : 0;
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm md:p-6 print:border-0 print:p-0 print:shadow-none">
      <div className="flex items-start gap-4">
        <span className="hidden shrink-0 md:flex">
          <Avatar label={candidate} size="lg" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-xl font-semibold tracking-tight text-ink md:text-2xl">{candidate}</h1>
            {result.recommendation && (
              <Tag tone={recommendationTone(result.recommendation)} className="!text-sm">
                {result.recommendation}
              </Tag>
            )}
          </div>
          <p className="mt-0.5 text-slate-600 md:mt-1">{roleTitle}</p>
          <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>
      <div className="mt-4 print:hidden md:mt-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-ink">
            {stats.assessed} of {stats.total} fields answered
          </span>
          <span className="text-slate-500">{pct}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {stats.gaps === 0 && stats.checks === 0 && (
            <Tag tone="green">
              <CircleCheck className="size-3.5" aria-hidden /> Every field backed by your notes
            </Tag>
          )}
          {stats.gaps > 0 && (
            <Tag tone="amber">
              <Info className="size-3.5" aria-hidden /> {stats.gaps} not assessed
            </Tag>
          )}
          {stats.checks > 0 && (
            <Tag tone="red">
              <Info className="size-3.5" aria-hidden /> {stats.checks} {stats.checks === 1 ? "needs" : "need"} your check
            </Tag>
          )}
          {extra}
        </div>
      </div>
    </div>
  );
}
