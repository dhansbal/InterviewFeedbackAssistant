import type { SupabaseClient } from "@supabase/supabase-js";
import { libraryRoles, libraryTemplates } from "./library";

/**
 * Adds any ready-made sheet or role the account doesn't have yet (matched by
 * name), so every account starts with roles, job descriptions and sheets to
 * pick from. Existing rows are never changed.
 */
export async function ensureLibrary(supabase: SupabaseClient) {
  try {
    const [{ data: tpls }, { data: roles }] = await Promise.all([
      supabase.from("templates").select("id, name"),
      supabase.from("roles").select("title"),
    ]);
    if (!tpls || !roles) return;

    const byName = new Map(tpls.map((t) => [t.name, t.id as string]));
    const missingTpls = libraryTemplates.filter((t) => !byName.has(t.name));
    if (missingTpls.length) {
      const { data: inserted } = await supabase
        .from("templates")
        .insert(missingTpls.map((t) => ({ name: t.name, structure: t, source: "library", confirmed: true })))
        .select("id, name");
      for (const t of inserted ?? []) byName.set(t.name, t.id);
    }

    const titles = new Set(roles.map((r) => r.title));
    const missingRoles = libraryRoles.filter((r) => !titles.has(r.title));
    if (missingRoles.length) {
      await supabase
        .from("roles")
        .insert(missingRoles.map((r) => ({ title: r.title, jd_text: r.jd, template_id: byName.get(r.template) ?? null })));
    }
  } catch (error) {
    // The library is a convenience; the app works without it.
    console.error("library seed failed", error);
  }
}
