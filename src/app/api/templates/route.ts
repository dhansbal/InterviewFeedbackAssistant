import { NextResponse } from "next/server";
import { readTemplate, templateFromJobDescription } from "@/lib/ai";
import { fail, handleError } from "@/lib/http";
import { getUser } from "@/lib/supabase/server";
import { readInput } from "@/lib/uploads";

export const maxDuration = 120;

// Adds a new evaluation sheet: read from an upload, or suggested from a role's job description.
export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);

  try {
    const form = await request.formData();
    const mode = String(form.get("mode") ?? "");
    let structure;
    let source: "upload" | "job_description";

    if (mode === "upload") {
      const input = await readInput(form, "tpl");
      if (!input) return fail("Upload your evaluation sheet, or paste its text.");
      structure = await readTemplate(input);
      if (structure.sections.every((s) => s.fields.length === 0)) {
        return fail("We couldn't find an evaluation sheet in that file. Try a clearer image or paste the text.", 422);
      }
      source = "upload";
    } else if (mode === "suggest") {
      const roleId = String(form.get("role_id") ?? "");
      const { data: role } = await supabase.from("roles").select("title, jd_text").eq("id", roleId).maybeSingle();
      if (!role) return fail("Pick a role first.", 404);
      if (!role.jd_text.trim()) return fail("Add a job description to the role so we can suggest criteria.");
      structure = await templateFromJobDescription(role.title, role.jd_text);
      source = "job_description";
    } else {
      return fail("Choose how to add the sheet.");
    }

    const name = (structure.name || "Evaluation sheet").slice(0, 80);
    const { data: tpl, error } = await supabase
      .from("templates")
      .insert({ name, structure: { ...structure, name }, source, confirmed: true })
      .select("id, name, structure")
      .single();
    if (error || !tpl) throw error ?? new Error("template insert failed");
    return NextResponse.json({ template: tpl });
  } catch (error) {
    return handleError(error);
  }
}
