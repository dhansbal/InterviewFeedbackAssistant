import { NextResponse } from "next/server";
import { fillSheet, transcribe } from "@/lib/ai";
import { fail, handleError } from "@/lib/http";
import { getUser } from "@/lib/supabase/server";
import { MAX_UPLOAD_BYTES, TemplateStructure } from "@/lib/types";

export const maxDuration = 120;

const MIN_WORDS = 12;

// Voice note (or typed notes) in, filled evaluation sheet out.
export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);

  try {
    const form = await request.formData();
    const roleId = String(form.get("role_id") ?? "");
    const label = String(form.get("candidate_label") ?? "").trim().slice(0, 40);
    if (!label) return fail("Add the candidate's initials.");

    const { data: role } = await supabase
      .from("roles")
      .select("id, jd_text, template_id, templates(structure)")
      .eq("id", roleId)
      .maybeSingle();
    if (!role) return fail("Role not found.", 404);

    // The sheet picked for this debrief, or the role's own sheet.
    const pickedId = String(form.get("template_id") ?? "");
    let tplStructure: unknown;
    if (pickedId) {
      const { data: picked } = await supabase.from("templates").select("structure").eq("id", pickedId).maybeSingle();
      if (!picked) return fail("That evaluation sheet was not found. Pick another one.", 404);
      tplStructure = picked.structure;
    } else {
      const tplRow = Array.isArray(role.templates) ? role.templates[0] : role.templates;
      tplStructure = tplRow?.structure;
    }
    const template = TemplateStructure.safeParse(tplStructure);
    if (!template.success) return fail("Pick an evaluation sheet first.");

    let transcript = "";
    const audio = form.get("audio");
    if (audio instanceof File && audio.size > 0) {
      if (audio.size > MAX_UPLOAD_BYTES) return fail("The recording is too large. Keep it under 3 minutes.");
      transcript = await transcribe(audio);
    } else {
      transcript = String(form.get("notes_text") ?? "").trim().slice(0, 20000);
    }

    const words = transcript.split(/\s+/).filter(Boolean).length;
    if (words < MIN_WORDS) {
      return fail(
        transcript
          ? "That note is too short to fill the sheet. Talk through each criterion you assessed."
          : "We couldn't hear anything. Check your microphone and record again.",
        422,
      );
    }

    const result = await fillSheet(template.data, role.jd_text, transcript);

    const { data: evaluation, error } = await supabase
      .from("evaluations")
      .insert({
        role_id: role.id,
        candidate_label: label,
        transcript,
        template_snapshot: template.data,
        result,
      })
      .select("id")
      .single();
    if (error || !evaluation) throw error ?? new Error("evaluation insert failed");

    // Remember the sheet so it's picked by default for this role next time.
    if (pickedId && pickedId !== role.template_id) {
      await supabase.from("roles").update({ template_id: pickedId }).eq("id", role.id);
    }

    return NextResponse.json({ id: evaluation.id });
  } catch (error) {
    return handleError(error);
  }
}
