"use client";

import { Check, Plus, Trash } from "lucide-react";
import { useRouter } from "next/navigation";
import { startNavProgress } from "@/components/pending";
import { useState } from "react";
import { ActionBar, Card, ErrorNote, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import { SKILLS_SECTION } from "@/lib/library";
import type { TemplateField, TemplateStructure } from "@/lib/types";

const TYPE_LABELS: Record<TemplateField["type"], string> = {
  rating: "Rating",
  text: "Text",
  yes_no: "Yes / no",
  recommendation: "Recommendation",
};

const TYPE_STYLES: Record<TemplateField["type"], string> = {
  rating: "bg-blue-50 text-blue-700",
  text: "bg-slate-100 text-slate-700",
  yes_no: "bg-sky-50 text-sky-700",
  recommendation: "bg-emerald-50 text-emerald-700",
};

const newFieldId = () => `field_${Math.random().toString(36).slice(2, 8)}`;

export function TemplateEditor({
  id,
  initialName,
  initial,
  roleId,
  next = null,
  deletable = false,
}: {
  id: string;
  initialName: string;
  initial: TemplateStructure;
  roleId: string | null;
  next?: string | null;
  /** Custom templates can be deleted; pre-defined ones can't. */
  deletable?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [tpl, setTpl] = useState<TemplateStructure>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fields = tpl.sections.flatMap((s) => s.fields);
  const counts = fields.reduce<Record<string, number>>((acc, f) => ({ ...acc, [f.type]: (acc[f.type] ?? 0) + 1 }), {});

  const setSections = (sections: TemplateStructure["sections"]) => setTpl({ ...tpl, sections });
  const setField = (si: number, fi: number, patch: Partial<TemplateField>) =>
    setSections(tpl.sections.map((s, i) => (i !== si ? s : { ...s, fields: s.fields.map((f, j) => (j === fi ? { ...f, ...patch } : f)) })));
  const removeField = (si: number, fi: number) =>
    setSections(
      tpl.sections.map((s, i) => (i !== si ? s : { ...s, fields: s.fields.filter((_, j) => j !== fi) })).filter((s) => s.fields.length > 0 || s.title === SKILLS_SECTION),
    );
  const addField = (si: number) =>
    setSections(
      tpl.sections.map((s, i) =>
        i !== si ? s : { ...s, fields: [...s.fields, { id: newFieldId(), label: "", type: "rating", guidance: "", options: [] }] },
      ),
    );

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
      startNavProgress();
      router.push(next ?? (roleId ? `/app/roles/${roleId}` : "/app"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Try again.");
      setBusy(false);
    }
  }

  async function remove() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not delete. Try again.");
      startNavProgress();
      router.push("/app/sheets");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete. Try again.");
      setBusy(false);
      setConfirmDelete(false);
    }
  }

  const deleteBlock = deletable && (
    <Card className="!p-4">
      {confirmDelete ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-700">Delete &ldquo;{name || initialName}&rdquo;? Evaluations already filled with it keep their copy.</p>
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setConfirmDelete(false)} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
              onClick={remove}
              disabled={busy}
            >
              <Trash className="size-4" aria-hidden /> {busy ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-600 hover:underline" onClick={() => setConfirmDelete(true)}>
          <Trash className="size-4" aria-hidden /> Delete this template
        </button>
      )}
    </Card>
  );

  const saveButton = (
    <button className={`${primaryButton} lg:!w-full`} onClick={save} disabled={busy || fields.length === 0}>
      <Check className="size-4" aria-hidden /> {busy ? "Saving…" : "Looks right, save evaluation sheet"}
    </button>
  );

  return (
    <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <div className="space-y-3 md:space-y-5">
        {tpl.sections.map((section, si) => (
          <Card key={si} className="!p-0">
            <div className="border-b border-slate-100 px-4 py-2.5 md:px-6 md:py-3">
              <input
                className="w-full rounded-md bg-transparent py-1 text-xs font-semibold uppercase tracking-wider text-slate-500 focus:bg-slate-50 focus:px-2 focus:outline-none"
                value={section.title}
                aria-label="Section title"
                onChange={(e) => setSections(tpl.sections.map((s, i) => (i === si ? { ...s, title: e.target.value } : s)))}
              />
            </div>
            {section.title === SKILLS_SECTION && section.fields.length === 0 && (
              <p className="px-5 py-4 text-sm text-slate-500 md:px-6">The skills you pick in each debrief are rated here.</p>
            )}
            <ul className="divide-y divide-slate-100">
              {section.fields.map((field, fi) => (
                <li key={field.id} className="px-4 py-3 md:px-6 md:py-4">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <input
                        className={`${inputClass} py-2.5`}
                        value={field.label}
                        placeholder="Field label, e.g. Problem solving"
                        aria-label="Field label"
                        onChange={(e) => setField(si, fi, { label: e.target.value })}
                      />
                      <div className="grid grid-cols-4 gap-1 sm:flex sm:flex-wrap sm:gap-1.5" role="radiogroup" aria-label="Field type">
                        {(Object.keys(TYPE_LABELS) as TemplateField["type"][]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            role="radio"
                            aria-checked={field.type === t}
                            onClick={() =>
                              setField(si, fi, {
                                type: t,
                                options:
                                  t === "recommendation" && field.options.length === 0
                                    ? ["Recommended", "Rejected"]
                                    : field.options,
                              })
                            }
                            className={`rounded-full px-1 py-1 text-xs font-medium transition sm:px-3 ${
                              field.type === t ? `${TYPE_STYLES[t]} ring-1 ring-inset ring-current` : "text-slate-500 hover:bg-slate-100"
                            }`}
                          >
                            {t === "recommendation" ? (
                              <>
                                <span className="sm:hidden">Decision</span>
                                <span className="hidden sm:inline">{TYPE_LABELS[t]}</span>
                              </>
                            ) : (
                              TYPE_LABELS[t]
                            )}
                          </button>
                        ))}
                      </div>
                      {field.type === "recommendation" && (
                        <input
                          className={`${inputClass} py-2 text-sm`}
                          value={field.options.join(", ")}
                          aria-label="Recommendation options, comma separated"
                          placeholder="Options, comma separated"
                          onChange={(e) => setField(si, fi, { options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean) })}
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeField(si, fi)}
                      className="mt-1.5 rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Remove ${field.label || "field"}`}
                    >
                      <Trash className="size-4" aria-hidden />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-100 px-5 py-3 md:px-6">
              <button type="button" onClick={() => addField(si)} className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline">
                <Plus className="size-4" aria-hidden /> Add field
              </button>
            </div>
          </Card>
        ))}
        <ErrorNote message={error} />
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Evaluation sheet name</span>
            <input className={`${inputClass} mt-2`} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="mt-5">
            <span className="text-sm font-medium text-slate-700">Rating scale</span>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="number"
                className={`${inputClass} w-20 text-center`}
                value={tpl.scale.min}
                aria-label="Lowest rating"
                onChange={(e) => setTpl({ ...tpl, scale: { ...tpl.scale, min: Number(e.target.value), labels: [] } })}
              />
              <span className="text-slate-400">to</span>
              <input
                type="number"
                className={`${inputClass} w-20 text-center`}
                value={tpl.scale.max}
                aria-label="Highest rating"
                onChange={(e) => setTpl({ ...tpl, scale: { ...tpl.scale, max: Number(e.target.value), labels: [] } })}
              />
            </div>
            {tpl.scale.labels.length > 0 && (
              <ol className="mt-3 space-y-1 text-sm text-slate-600">
                {tpl.scale.labels.map((l, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="w-5 font-semibold text-slate-400">{tpl.scale.min + i}</span> {l}
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="mt-5 border-t border-slate-100 pt-4 text-sm text-slate-600">
            <p className="font-medium text-ink">
              {tpl.sections.length} {tpl.sections.length === 1 ? "section" : "sections"}, {fields.length} {fields.length === 1 ? "field" : "fields"}
            </p>
            <p className="mt-1">
              {Object.entries(counts)
                .map(([t, n]) => `${n} ${TYPE_LABELS[t as TemplateField["type"]].toLowerCase()}`)
                .join(" · ")}
            </p>
          </div>
        </Card>
        <div className="hidden lg:block">{saveButton}</div>
        {deleteBlock}
      </aside>

      <div className="lg:hidden">
        <ActionBar>{saveButton}</ActionBar>
      </div>
    </div>
  );
}
