import type { EvaluationResult, TemplateStructure } from "./types";

export function scaleLabel(template: TemplateStructure, rating: number) {
  const label = template.scale.labels[rating - template.scale.min];
  return label ? `${rating} · ${label}` : `${rating} / ${template.scale.max}`;
}

/** Low scores read rose, middle amber, high emerald. */
export function scoreTone(template: TemplateStructure, rating: number) {
  const span = Math.max(1, template.scale.max - template.scale.min);
  const ratio = (rating - template.scale.min) / span;
  // 1-4 scale: 1 rose, 2 amber, 3-4 green. 1-5 scale: 1-2 rose, 3 amber, 4-5 green.
  if (ratio < 0.3) return { solid: "bg-rose-500 text-white border-rose-500", soft: "bg-rose-50 text-rose-700 ring-rose-200" };
  if (ratio < 0.55) return { solid: "bg-amber-500 text-white border-amber-500", soft: "bg-amber-50 text-amber-800 ring-amber-200" };
  return { solid: "bg-emerald-500 text-white border-emerald-500", soft: "bg-emerald-50 text-emerald-800 ring-emerald-200" };
}

/** How many fields have an answer, and how many need a look. */
export function sheetStats(result: EvaluationResult) {
  const total = result.fields.length;
  const gaps = result.fields.filter((f) => !f.assessed && !f.edited).length;
  const checks = result.fields.filter((f) => f.needs_check).length;
  return { total, assessed: total - gaps, gaps, checks };
}

/** Tone for an overall recommendation like "Recommended" or "Rejected". */
export function recommendationTone(text: string): "green" | "red" | "amber" | "slate" {
  const t = text.toLowerCase();
  if (/\bno\b|reject|not/.test(t)) return "red";
  if (/recommend|hire|yes|advance|proceed/.test(t)) return "green";
  if (t.trim()) return "amber";
  return "slate";
}

/** Same output on server and browser, e.g. "28 Nov 2026". */
export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}
