import { NextResponse } from "next/server";
import { readTemplate, skillsFromJobDescription } from "@/lib/ai";
import { skillSet } from "@/lib/library";
import { fail, handleError } from "@/lib/http";
import { metered } from "@/lib/budget";
import { getUser } from "@/lib/supabase/server";
import { readInput } from "@/lib/uploads";

export const maxDuration = 120;

// Adds an evaluation template read from an upload, or a role's skills:
// suggested from its job description, or typed one skill per line.
export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);

  try {
    const form = await request.formData();
    const mode = String(form.get("mode") ?? "");
    let structure;
    let source: "upload" | "skills";

    if (mode === "upload") {
      const input = await readInput(form, "tpl");
      if (!input) return fail("Upload your evaluation sheet, or paste its text.");
      structure = await metered(supabase, () => readTemplate(input));
      if (structure.sections.every((s) => s.fields.length === 0)) {
        return fail("We couldn't find an evaluation sheet in that file. Try a clearer image or paste the text.", 422);
      }
      source = "upload";
    } else if (mode === "suggest") {
      const roleId = String(form.get("role_id") ?? "");
      const { data: role } = await supabase.from("roles").select("title, jd_text").eq("id", roleId).maybeSingle();
      if (!role) return fail("Pick a role first.", 404);
      if (!role.jd_text.trim()) return fail("Add a job description to the role so we can suggest skills.");
      structure = await metered(supabase, () => skillsFromJobDescription(role.title, role.jd_text));
      source = "skills";
    } else if (mode === "skills") {
      const name = String(form.get("name") ?? "").trim();
      const lines = String(form.get("skills") ?? "")
        .split("\n")
        .map((l) => l.replace(/^[-•*\d.)\s]+/, "").trim())
        .filter(Boolean)
        .slice(0, 20);
      if (!name) return fail("Give the skill set a name, such as the role.");
      if (!lines.length) return fail("Add at least one skill, one per line.");
      const used = new Set<string>();
      const skills = lines.map((line): [string, string, string] => {
        const [label, ...rest] = line.split(/\s+[–—-]\s+|:\s+/);
        let id = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "skill";
        while (used.has(id)) id += "_2";
        used.add(id);
        return [id, label.slice(0, 80), rest.join(" ").slice(0, 200)];
      });
      structure = skillSet(name.slice(0, 80), skills);
      source = "skills";
    } else {
      return fail("Choose how to add the evaluation sheet.");
    }

    const name = (structure.name || "Evaluation sheet").slice(0, 80);
    const { data: tpl, error } = await supabase
      .from("templates")
      .insert({ name, structure: { ...structure, name }, source, confirmed: true })
      .select("id, name, structure")
      .single();
    if (error || !tpl) throw error ?? new Error("template insert failed");

    // Skills belong to a role: link them when the request names one.
    const linkRole = String(form.get("role_id") ?? "");
    if (source === "skills" && linkRole) {
      await supabase.from("roles").update({ template_id: tpl.id }).eq("id", linkRole);
    }
    return NextResponse.json({ template: tpl });
  } catch (error) {
    return handleError(error);
  }
}
