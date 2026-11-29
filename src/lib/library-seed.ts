import type { SupabaseClient } from "@supabase/supabase-js";
import { TECHNICAL_TEMPLATE, baseTemplates, legacyTemplateNames, libraryRoles } from "./library";

/**
 * Gives the account the ready-made templates, skill sets, roles and job
 * descriptions it doesn't have yet (matched by name). Earlier ready-made
 * sheets are swapped for the Technical template when nobody has used the role;
 * anything the user made, or any role with evaluations, is never changed.
 */
export async function ensureLibrary(supabase: SupabaseClient) {
  try {
    const [{ data: tpls }, { data: roles }] = await Promise.all([
      supabase.from("templates").select("id, name, source"),
      supabase.from("roles").select("id, title, template_id, evaluations(count)"),
    ]);
    if (!tpls || !roles) return;

    const byName = new Map(tpls.map((t) => [t.name as string, t.id as string]));
    const legacyIds = new Set(tpls.filter((t) => t.source === "library" && legacyTemplateNames.includes(t.name)).map((t) => t.id as string));

    const missing = [
      ...baseTemplates.filter((t) => !byName.has(t.name)).map((t) => ({ name: t.name, structure: t, source: "library", confirmed: true })),
      ...libraryRoles.filter((r) => !byName.has(r.skills.name)).map((r) => ({ name: r.skills.name, structure: r.skills, source: "skills", confirmed: true })),
    ];
    if (missing.length) {
      const { data: inserted } = await supabase.from("templates").insert(missing).select("id, name");
      for (const t of inserted ?? []) byName.set(t.name, t.id);
    }

    const technicalId = byName.get(TECHNICAL_TEMPLATE.name) ?? null;
    const byTitle = new Map(roles.map((r) => [r.title as string, r]));
    const newRoles = [];
    for (const lib of libraryRoles) {
      const existing = byTitle.get(lib.title);
      if (!existing) {
        newRoles.push({ title: lib.title, jd_text: lib.jd, template_id: technicalId });
        continue;
      }
      const used = ((existing.evaluations as unknown as { count: number }[])?.[0]?.count ?? 0) > 0;
      if (!used && existing.template_id && legacyIds.has(existing.template_id)) {
        await supabase.from("roles").update({ jd_text: lib.jd, template_id: technicalId }).eq("id", existing.id);
        existing.template_id = technicalId;
      }
    }
    if (newRoles.length) await supabase.from("roles").insert(newRoles);

    // Remove earlier ready-made sheets that no role uses any more. Evaluations
    // keep their own copy of the sheet, so they are not affected.
    const stillUsed = new Set(roles.map((r) => r.template_id));
    const unused = [...legacyIds].filter((id) => !stillUsed.has(id));
    if (unused.length) await supabase.from("templates").delete().in("id", unused);
  } catch (error) {
    // The library is a convenience; the app works without it.
    console.error("library seed failed", error);
  }
}
