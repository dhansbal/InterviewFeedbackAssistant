import type { SupabaseClient } from "@supabase/supabase-js";
import { baseTemplates, legacyTemplateNames, libraryRoles, matchSkillSet, TECHNICAL_TEMPLATE, withoutRetiredFields } from "./library";
import type { TemplateStructure } from "./types";

/**
 * Gives the account the ready-made templates, skills, roles and job
 * descriptions it doesn't have yet (matched by name). A role holds its JD and
 * its skills (roles.template_id points at the role's skill set); a role with no
 * skills is linked to the ready-made skill set that fits its title. Job
 * descriptions are only replaced on unused roles that still have an earlier
 * ready-made sheet.
 */
export async function ensureLibrary(supabase: SupabaseClient) {
  try {
    const [{ data: tpls }, { data: roles }] = await Promise.all([
      supabase.from("templates").select("id, name, source, structure"),
      supabase.from("roles").select("id, title, template_id, evaluations(count)"),
    ]);
    if (!tpls || !roles) return;

    // The ready-made Technical template no longer has the primary/secondary
    // technology self and panel ratings: take them out of copies made earlier.
    for (const t of tpls) {
      if (t.source !== "library" || t.name !== TECHNICAL_TEMPLATE.name) continue;
      const next = withoutRetiredFields(t.structure as TemplateStructure);
      if (next) await supabase.from("templates").update({ structure: next }).eq("id", t.id);
    }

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

    const skillIds = new Set(tpls.filter((t) => t.source === "skills").map((t) => t.id as string));
    for (const r of libraryRoles) {
      const id = byName.get(r.skills.name);
      if (id) skillIds.add(id);
    }
    const skillSets = [...byName].filter(([, id]) => skillIds.has(id)).map(([name, id]) => ({ name, id }));
    const byTitle = new Map(roles.map((r) => [r.title as string, r]));
    const newRoles = [];
    for (const lib of libraryRoles) {
      const existing = byTitle.get(lib.title);
      if (!existing) {
        newRoles.push({ title: lib.title, jd_text: lib.jd, template_id: byName.get(lib.skills.name) ?? null });
        continue;
      }
      const used = ((existing.evaluations as unknown as { count: number }[])?.[0]?.count ?? 0) > 0;
      if (!used && existing.template_id && legacyIds.has(existing.template_id)) {
        await supabase.from("roles").update({ jd_text: lib.jd }).eq("id", existing.id);
      }
    }
    if (newRoles.length) await supabase.from("roles").insert(newRoles);

    // Every role holds skills, not a template: link the skill set that fits.
    for (const r of roles) {
      if (r.template_id && skillIds.has(r.template_id)) continue;
      const match = matchSkillSet(r.title as string, skillSets);
      if (!match && !r.template_id) continue;
      await supabase.from("roles").update({ template_id: match?.id ?? null }).eq("id", r.id);
      r.template_id = match?.id ?? null;
    }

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
