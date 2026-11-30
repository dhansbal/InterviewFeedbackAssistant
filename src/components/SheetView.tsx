"use client";

import { Info, Plus, Quote } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { CheckedField, EvaluationResult, TemplateField, TemplateStructure } from "@/lib/types";
import { scaleLabel, scoreTone } from "@/lib/scores";
import { Tag, inputClass } from "./ui";

type Props = {
  template: TemplateStructure;
  result: EvaluationResult;
  /** Omit for read-only views. */
  onChange?: (result: EvaluationResult) => void;
  /** Hide the summary block when the page shows it elsewhere. */
  showSummary?: boolean;
  /** Read-only views: offer to switch to editing a field that wasn't assessed. */
  onRequestEdit?: () => void;
  /** Inline AI "Refine" control under a written answer (target is a field_id or "summary"). */
  renderRefine?: (target: string, label: string) => ReactNode;
  /** A mic to record a voice note for one field and fill its text. */
  renderDictate?: (fieldId: string, label: string, compact?: boolean) => ReactNode;
};

export function SheetView({ template, result, onChange, showSummary = true, onRequestEdit, renderRefine, renderDictate }: Props) {
  const editable = Boolean(onChange);
  const [openNotes, setOpenNotes] = useState<Set<string>>(() => new Set());
  const byId = new Map(result.fields.map((f) => [f.field_id, f]));

  const update = (fieldId: string, patch: Partial<CheckedField>) => {
    if (!onChange) return;
    onChange({
      ...result,
      fields: result.fields.map((f) => (f.field_id === fieldId ? { ...f, ...patch, edited: true, needs_check: false } : f)),
    });
  };

  const points = Array.from({ length: template.scale.max - template.scale.min + 1 }, (_, i) => template.scale.min + i);

  const renderField = (tf: TemplateField) => {
    const f = byId.get(tf.id);
    if (!f) return null;
    const notAssessed = !f.assessed && !f.edited;

    return (
      <div key={tf.id} className="py-3 first:pt-1 last:pb-1 md:py-4 md:first:pt-1 md:last:pb-1 print:break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold text-ink">{tf.label}</p>
            {tf.guidance && editable && <p className="mt-0.5 text-sm text-slate-500 print:hidden">{tf.guidance}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {notAssessed && <Tag tone="amber">Not assessed</Tag>}
            {notAssessed && !editable && onRequestEdit && (
              <button type="button" onClick={onRequestEdit} className="rounded-full px-2 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 print:hidden">
                Add
              </button>
            )}
            {f.needs_check && <Tag tone="red">Needs your check</Tag>}
            {tf.type === "rating" && f.rating !== null && (
              <span
                className={`${editable ? "hidden print:inline-flex" : "inline-flex"} rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${scoreTone(template, f.rating).soft}`}
              >
                {scaleLabel(template, f.rating)}
              </span>
            )}
          </div>
        </div>

        {tf.type === "rating" && editable && (
          <div className="mt-3 flex flex-wrap gap-2 print:hidden" role="radiogroup" aria-label={`${tf.label} rating`}>
            {points.map((p) => {
              const on = f.rating === p;
              return (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => update(tf.id, { rating: p, assessed: true })}
                  title={template.scale.labels[p - template.scale.min] || undefined}
                  className={`h-10 min-w-10 rounded-xl border px-3 text-sm font-semibold transition md:h-9 ${
                    on ? `${scoreTone(template, p).solid} shadow-sm` : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </button>
              );
            })}
            {f.rating !== null && template.scale.labels[f.rating - template.scale.min] && (
              <span className="self-center text-sm text-slate-500">{template.scale.labels[f.rating - template.scale.min]}</span>
            )}
          </div>
        )}

        {(tf.type === "yes_no" || tf.type === "recommendation") &&
          (editable ? (
            <div className="mt-3 flex flex-wrap gap-2 print:hidden" role="radiogroup" aria-label={tf.label}>
              {(tf.type === "yes_no" ? ["Yes", "No"] : tf.options).map((o) => {
                const on = f.choice === o;
                return (
                  <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => update(tf.id, { choice: on ? null : o, assessed: !on })}
                    className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                      on ? "border-blue-600 bg-blue-600 text-white shadow-sm" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          ) : (
            f.choice && <p className="mt-2 font-semibold text-ink">{f.choice}</p>
          ))}
        {(tf.type === "yes_no" || tf.type === "recommendation") && editable && f.choice && (
          <p className="mt-1 hidden font-semibold print:block">{f.choice}</p>
        )}

        {tf.type === "text" &&
          (editable ? (
            <>
              <textarea
                className={`${inputClass} mt-3 min-h-24 text-[15px] print:hidden`}
                value={f.text ?? ""}
                placeholder={renderDictate ? "Not covered in your notes. Type it, or tap Record and say it." : "Not covered in your notes. Add it here if you remember."}
                onChange={(e) => update(tf.id, { text: e.target.value || null, assessed: Boolean(e.target.value) })}
                aria-label={tf.label}
              />
              {renderDictate && !f.text && <div className="mt-1.5 flex justify-end">{renderDictate(tf.id, tf.label)}</div>}
              {f.text && <p className="mt-1 hidden whitespace-pre-wrap print:block">{f.text}</p>}
            </>
          ) : (
            f.text ? (
              <p className="mt-2 whitespace-pre-wrap text-slate-800">{f.text}</p>
            ) : (
              renderDictate && <div className="mt-2">{renderDictate(tf.id, tf.label)}</div>
            )
          ))}

        {tf.type !== "text" &&
          (editable && !notAssessed && !f.text && !openNotes.has(tf.id) ? (
            <button
              type="button"
              onClick={() => setOpenNotes(new Set(openNotes).add(tf.id))}
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 print:hidden"
            >
              <Plus className="size-3.5" aria-hidden /> Add a note
            </button>
          ) : editable ? (
            <>
              <div className="mt-3 flex items-start gap-2 print:hidden">
                <input
                  className={`${inputClass} min-w-0 flex-1 py-2 text-sm`}
                  value={f.text ?? ""}
                  placeholder={notAssessed ? "Missed it in your notes? Add what you remember" : "Add a note (optional)"}
                  onChange={(e) => update(tf.id, { text: e.target.value || null, assessed: Boolean(e.target.value) || f.rating !== null || f.choice !== null })}
                  aria-label={`${tf.label} note`}
                />
                {renderDictate && !f.text && <span className="pt-1.5">{renderDictate(tf.id, tf.label, true)}</span>}
              </div>
              {f.text && <p className="mt-1 hidden text-sm print:block">{f.text}</p>}
            </>
          ) : (
            f.text && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{f.text}</p>
          ))}

        {f.text && renderRefine?.(tf.id, tf.label)}

        {f.evidence.length > 0 && (
          <ul className="mt-2 space-y-1.5 md:mt-3">
            {f.evidence.map((q, i) => (
              <li key={i} className="flex gap-2 border-l-2 border-blue-200 py-0.5 pl-2.5 text-[13px] text-slate-600 md:rounded-lg md:border-l-0 md:bg-slate-50 md:px-3 md:py-2 md:text-sm print:bg-transparent print:px-0">
                <Quote className="mt-0.5 hidden size-3.5 shrink-0 text-blue-400 md:block print:block" aria-hidden />
                <span className="italic">{q}</span>
              </li>
            ))}
          </ul>
        )}
        {f.needs_check && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-700 print:hidden">
            <Info className="size-3.5" aria-hidden /> We couldn&apos;t match this to your notes. Confirm or change it.
          </p>
        )}
        {notAssessed && editable && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700 print:hidden">
            <Info className="size-3.5" aria-hidden /> Not in your notes. Rate it now, or leave it for the next interviewer to probe.
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3 md:space-y-4">
      {template.sections.map((section) => (
        <section
          key={section.title}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,27,45,0.04)] md:px-6 md:py-4 print:break-inside-auto print:shadow-none"
        >
          <h2 className="border-b border-slate-100 pb-2.5 text-xs md:pb-3 font-semibold uppercase tracking-wider text-slate-500">
            {section.title}
          </h2>
          <div className="divide-y divide-slate-100">{section.fields.map(renderField)}</div>
        </section>
      ))}

      {showSummary && (
        <section className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm md:p-6 print:break-inside-avoid print:shadow-none">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Summary</h2>
          {editable ? (
            <>
              <textarea
                className={`${inputClass} mt-3 min-h-28 text-[15px] print:hidden`}
                value={result.summary}
                onChange={(e) => onChange!({ ...result, summary: e.target.value })}
                aria-label="Summary"
              />
              <p className="mt-2 hidden whitespace-pre-wrap print:block">{result.summary}</p>
            </>
          ) : (
            <p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-800">{result.summary}</p>
          )}
          {result.summary && renderRefine?.("summary", "Summary")}
        </section>
      )}
    </div>
  );
}

/** Plain-text version for pasting into an ATS, email or chat. */
export function sheetAsText(heading: string, template: TemplateStructure, result: EvaluationResult): string {
  const byId = new Map(result.fields.map((f) => [f.field_id, f]));
  const lines = [heading, `Recommendation: ${result.recommendation}`, ""];
  for (const s of template.sections) {
    lines.push(s.title.toUpperCase());
    for (const tf of s.fields) {
      const f = byId.get(tf.id);
      if (!f) continue;
      let answer = "Not assessed";
      if (tf.type === "rating" && f.rating !== null) answer = scaleLabel(template, f.rating);
      else if ((tf.type === "yes_no" || tf.type === "recommendation") && f.choice) answer = f.choice;
      else if (tf.type === "text" && f.text) answer = f.text;
      lines.push(`- ${tf.label}: ${answer}`);
      if (tf.type !== "text" && f.text) lines.push(`    Note: ${f.text}`);
      for (const q of f.evidence) lines.push(`    "${q}"`);
    }
    lines.push("");
  }
  lines.push("SUMMARY", result.summary);
  return lines.join("\n");
}
