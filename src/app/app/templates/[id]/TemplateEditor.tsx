"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BottomBar, ErrorNote, inputClass, primaryButton } from "@/components/ui";
import type { TemplateField, TemplateStructure } from "@/lib/types";

const TYPE_LABELS: Record<TemplateField["type"], string> = {
  rating: "Rating",
  text: "Text",
  yes_no: "Yes / no",
  recommendation: "Recommendation",
};

const newFieldId = (label: string) =>
  `${label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30) || "field"}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;

export function TemplateEditor({
  id,
  initialName,
  initial,
  roleId,
}: {
  id: string;
  initialName: string;
  initial: TemplateStructure;
  roleId: string | null;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [tpl, setTpl] = useState<TemplateStructure>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fieldCount = tpl.sections.reduce((n, s) => n + s.fields.length, 0);

  const setField = (si: number, fi: number, patch: Partial<TemplateField>) =>
    setTpl({
      ...tpl,
      sections: tpl.sections.map((s, i) =>
        i !== si ? s : { ...s, fields: s.fields.map((f, j) => (j === fi ? { ...f, ...patch } : f)) },
      ),
    });

  const removeField = (si: number, fi: number) =>
    setTpl({
      ...tpl,
      sections: tpl.sections
        .map((s, i) => (i !== si ? s : { ...s, fields: s.fields.filter((_, j) => j !== fi) }))
        .filter((s) => s.fields.length > 0),
    });

  const addField = (si: number) =>
    setTpl({
      ...tpl,
      sections: tpl.sections.map((s, i) =>
        i !== si
          ? s
          : {
              ...s,
              fields: [...s.fields, { id: newFieldId("field"), label: "", type: "rating", guidance: "", options: [] }],
            },
      ),
    });

  async function save() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/templates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, structure: { ...tpl, name } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not save. Try again.");
      router.push(roleId ? `/app/roles/${roleId}` : "/app");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 space-y-5">
      <p className="text-sm text-slate-600">
        We found {tpl.sections.length} {tpl.sections.length === 1 ? "section" : "sections"}, {fieldCount}{" "}
        {fieldCount === 1 ? "field" : "fields"}.
      </p>

      <label className="block">
        <span className="text-sm text-slate-600">Sheet name</span>
        <input className={`${inputClass} mt-1`} value={name} onChange={(e) => setName(e.target.value)} />
      </label>

      <div className="flex items-end gap-3">
        <label className="block">
          <span className="text-sm text-slate-600">Rating scale from</span>
          <input
            type="number"
            className={`${inputClass} mt-1 w-20`}
            value={tpl.scale.min}
            onChange={(e) => setTpl({ ...tpl, scale: { ...tpl.scale, min: Number(e.target.value), labels: [] } })}
          />
        </label>
        <label className="block">
          <span className="text-sm text-slate-600">to</span>
          <input
            type="number"
            className={`${inputClass} mt-1 w-20`}
            value={tpl.scale.max}
            onChange={(e) => setTpl({ ...tpl, scale: { ...tpl.scale, max: Number(e.target.value), labels: [] } })}
          />
        </label>
      </div>
      {tpl.scale.labels.length > 0 && (
        <p className="-mt-3 text-xs text-slate-500">Scale labels: {tpl.scale.labels.join(" · ")}</p>
      )}

      {tpl.sections.map((section, si) => (
        <section key={si} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            className="w-full border-b border-transparent text-sm font-semibold uppercase tracking-wide text-slate-500 focus:border-slate-300 focus:outline-none"
            value={section.title}
            aria-label="Section title"
            onChange={(e) =>
              setTpl({
                ...tpl,
                sections: tpl.sections.map((s, i) => (i === si ? { ...s, title: e.target.value } : s)),
              })
            }
          />
          <ul className="mt-2 space-y-3">
            {section.fields.map((field, fi) => (
              <li key={field.id} className="flex items-start gap-2">
                <div className="flex-1 space-y-1.5">
                  <input
                    className={inputClass}
                    value={field.label}
                    placeholder="Field label"
                    aria-label="Field label"
                    onChange={(e) => setField(si, fi, { label: e.target.value })}
                  />
                  <select
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-sm text-slate-700"
                    value={field.type}
                    aria-label="Field type"
                    onChange={(e) => {
                      const type = e.target.value as TemplateField["type"];
                      setField(si, fi, {
                        type,
                        options:
                          type === "recommendation" && field.options.length === 0
                            ? ["Strong hire", "Hire", "No hire", "Strong no hire"]
                            : field.options,
                      });
                    }}
                  >
                    {Object.entries(TYPE_LABELS).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                  {field.type === "recommendation" && (
                    <input
                      className={`${inputClass} text-sm`}
                      value={field.options.join(", ")}
                      aria-label="Recommendation options, comma separated"
                      onChange={(e) =>
                        setField(si, fi, {
                          options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean),
                        })
                      }
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeField(si, fi)}
                  className="mt-2 px-2 text-slate-400 hover:text-red-600"
                  aria-label={`Remove ${field.label || "field"}`}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => addField(si)} className="mt-3 text-sm font-medium text-accent">
            + Add field
          </button>
        </section>
      ))}

      <ErrorNote message={error} />

      <BottomBar>
        <button className={primaryButton} onClick={save} disabled={busy || fieldCount === 0}>
          {busy ? "Saving…" : "Save sheet"}
        </button>
      </BottomBar>
    </div>
  );
}
