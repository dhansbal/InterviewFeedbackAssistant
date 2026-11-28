"use client";

import type { CheckedField, EvaluationResult, TemplateField, TemplateStructure } from "@/lib/types";
import { Tag, inputClass } from "./ui";

type Props = {
  template: TemplateStructure;
  result: EvaluationResult;
  /** Omit for the read-only shared view. */
  onChange?: (result: EvaluationResult) => void;
};

function scaleLabel(template: TemplateStructure, rating: number) {
  const i = rating - template.scale.min;
  const label = template.scale.labels[i];
  return label ? `${rating} · ${label}` : `${rating}/${template.scale.max}`;
}

/** The filled evaluation sheet, laid out in the template's own sections. */
export function SheetView({ template, result, onChange }: Props) {
  const editable = Boolean(onChange);
  const byId = new Map(result.fields.map((f) => [f.field_id, f]));

  const update = (fieldId: string, patch: Partial<CheckedField>) => {
    if (!onChange) return;
    onChange({
      ...result,
      fields: result.fields.map((f) =>
        f.field_id === fieldId ? { ...f, ...patch, edited: true, needs_check: false } : f,
      ),
    });
  };

  const scalePoints = Array.from(
    { length: template.scale.max - template.scale.min + 1 },
    (_, i) => template.scale.min + i,
  );

  const renderField = (tf: TemplateField) => {
    const f = byId.get(tf.id);
    if (!f) return null;
    const notAssessed = !f.assessed && !f.edited;
    return (
      <div key={tf.id} className="border-t border-slate-100 py-3 first:border-t-0 print:break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <p className="font-medium text-slate-900">{tf.label}</p>
          {notAssessed ? (
            <Tag tone="amber">Not assessed</Tag>
          ) : f.needs_check ? (
            <Tag tone="red">Needs your check</Tag>
          ) : tf.type === "rating" && f.rating !== null && !editable ? (
            <span className="shrink-0 font-semibold">{scaleLabel(template, f.rating)}</span>
          ) : null}
        </div>

        {tf.type === "rating" && editable && (
          <div className="mt-2 flex flex-wrap gap-1.5 print:hidden" role="radiogroup" aria-label={`${tf.label} rating`}>
            {scalePoints.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={f.rating === p}
                onClick={() => update(tf.id, { rating: p, assessed: true })}
                className={`min-w-11 rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
                  f.rating === p
                    ? "border-accent bg-accent text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
                title={template.scale.labels[p - template.scale.min] || undefined}
              >
                {p}
              </button>
            ))}
          </div>
        )}
        {tf.type === "rating" && editable && f.rating !== null && (
          <p className="mt-1 hidden text-sm font-semibold print:block">{scaleLabel(template, f.rating)}</p>
        )}

        {(tf.type === "yes_no" || tf.type === "recommendation") &&
          (editable ? (
            <select
              className={`${inputClass} mt-2`}
              value={f.choice ?? ""}
              onChange={(e) => update(tf.id, { choice: e.target.value || null, assessed: Boolean(e.target.value) })}
            >
              <option value="">Not answered</option>
              {(tf.type === "yes_no" ? ["Yes", "No"] : tf.options).map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : (
            f.choice && <p className="mt-1 font-semibold">{f.choice}</p>
          ))}

        {tf.type === "text" &&
          (editable ? (
            <textarea
              className={`${inputClass} mt-2 min-h-20 print:hidden`}
              value={f.text ?? ""}
              placeholder="Not covered in your notes"
              onChange={(e) => update(tf.id, { text: e.target.value || null, assessed: Boolean(e.target.value) })}
            />
          ) : (
            f.text && <p className="mt-1 whitespace-pre-wrap text-slate-800">{f.text}</p>
          ))}
        {tf.type === "text" && editable && f.text && (
          <p className="mt-1 hidden whitespace-pre-wrap print:block">{f.text}</p>
        )}

        {f.evidence.length > 0 && (
          <ul className="mt-2 space-y-1">
            {f.evidence.map((q, i) => (
              <li key={i} className="text-sm italic text-slate-500">
                &ldquo;{q}&rdquo;
              </li>
            ))}
          </ul>
        )}
        {f.needs_check && (
          <p className="mt-1 text-xs text-red-700 print:hidden">
            We couldn&apos;t match this to your notes. Confirm or change it.
          </p>
        )}
        {notAssessed && tf.guidance && (
          <p className="mt-1 text-xs text-slate-500 print:hidden">Next time, cover: {tf.guidance}</p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {template.sections.map((section) => (
        <section key={section.title} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 shadow-sm print:shadow-none">
          <h2 className="pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{section.title}</h2>
          {section.fields.map(renderField)}
        </section>
      ))}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:break-inside-avoid print:shadow-none">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Summary</h2>
        {editable ? (
          <>
            <textarea
              className={`${inputClass} mt-2 min-h-24 print:hidden`}
              value={result.summary}
              onChange={(e) => onChange!({ ...result, summary: e.target.value })}
            />
            <p className="mt-2 hidden whitespace-pre-wrap print:block">{result.summary}</p>
          </>
        ) : (
          <p className="mt-2 whitespace-pre-wrap text-slate-800">{result.summary}</p>
        )}
      </section>
    </div>
  );
}

/** Plain-text version for pasting into an ATS, email or chat. */
export function sheetAsText(
  heading: string,
  template: TemplateStructure,
  result: EvaluationResult,
): string {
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
      for (const q of f.evidence) lines.push(`    "${q}"`);
    }
    lines.push("");
  }
  lines.push("SUMMARY", result.summary);
  return lines.join("\n");
}
