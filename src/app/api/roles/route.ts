import { NextResponse } from "next/server";
import { readJobDescription, readTemplate, templateFromJobDescription } from "@/lib/ai";
import { fail, handleError } from "@/lib/http";
import { getUser } from "@/lib/supabase/server";
import { readInput } from "@/lib/uploads";

export const maxDuration = 120;

// Creates a role. A new template (uploaded, or built from the job description)
// comes back unconfirmed, and the client sends the user to the confirm screen.
export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);

  try {
    const form = await request.formData();
    const title = String(form.get("title") ?? "").trim().slice(0, 120);
    if (!title) return fail("Add a role title.");

    const mode = String(form.get("template_mode") ?? "");
    if (!["saved", "upload", "skip", "none"].includes(mode)) return fail("Choose a template option.");

    const jdInput = await readInput(form, "jd");
    const jdText = jdInput ? await readJobDescription(jdInput) : "";

    let templateId: string | null = null;
    let needsConfirm = false;

    if (mode === "none") {
      // The sheet is picked in the next step of "New debrief".
    } else if (mode === "saved") {
      const id = String(form.get("template_id") ?? "");
      const { data: tpl } = await supabase.from("templates").select("id").eq("id", id).maybeSingle();
      if (!tpl) return fail("That saved template was not found. Pick another one.");
      templateId = tpl.id;
    } else {
      let structure;
      if (mode === "upload") {
        const tplInput = await readInput(form, "tpl");
        if (!tplInput) return fail("Upload your evaluation sheet, or paste its text.");
        structure = await readTemplate(tplInput);
        if (structure.sections.every((s) => s.fields.length === 0)) {
          return fail(
            "We couldn't find an evaluation sheet in that file. Try a clearer image or paste the text.",
            422,
          );
        }
      } else {
        if (!jdText) return fail("Add a job description so we can suggest criteria.");
        structure = await templateFromJobDescription(title, jdText);
      }
      const { data: tpl, error } = await supabase
        .from("templates")
        .insert({
          name: structure.name || `${title} sheet`,
          structure,
          source: mode === "upload" ? "upload" : "job_description",
        })
        .select("id")
        .single();
      if (error || !tpl) throw error ?? new Error("template insert failed");
      templateId = tpl.id;
      needsConfirm = true;
    }

    const { data: role, error } = await supabase
      .from("roles")
      .insert({ title, jd_text: jdText, template_id: templateId })
      .select("id")
      .single();
    if (error || !role) throw error ?? new Error("role insert failed");

    return NextResponse.json({ roleId: role.id, jdText, confirmTemplateId: needsConfirm ? templateId : null });
  } catch (error) {
    return handleError(error);
  }
}
