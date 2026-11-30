import { NextResponse } from "next/server";
import { fillSheet, transcribe } from "@/lib/ai";
import { fail, handleError } from "@/lib/http";
import { TECHNICAL_TEMPLATE, composeSheet } from "@/lib/library";
import { metered } from "@/lib/budget";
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
    const label = String(form.get("candidate_label") ?? "").trim().slice(0, 80);
    if (!label) return fail("Add the candidate's name.");

    const { data: role } = await supabase
      .from("roles")
      .select("id, jd_text, template_id")
      .eq("id", roleId)
      .maybeSingle();
    if (!role) return fail("Role not found.", 404);

    // The template picked for this round, plus the role's skills, which fill
    // the template's "Skills and rating" section.
    const pickedId = String(form.get("template_id") ?? "");
    const round = String(form.get("round") ?? "").trim().slice(0, 30) || null;
    const { data: picked } = pickedId
      ? await supabase.from("templates").select("structure").eq("id", pickedId).maybeSingle()
      : await supabase.from("templates").select("structure").eq("name", TECHNICAL_TEMPLATE.name).limit(1).maybeSingle();
    const base = TemplateStructure.safeParse(picked?.structure);
    if (!base.success) return fail("Pick an evaluation template first.");

    const skillsId = String(form.get("skills_id") ?? "") || role.template_id;
    let skills = null;
    if (skillsId) {
      const { data: row } = await supabase.from("templates").select("structure, source").eq("id", skillsId).maybeSingle();
      const parsed = TemplateStructure.safeParse(row?.structure);
      if (row?.source === "skills" && parsed.success) skills = parsed.data;
    }
    const template = { data: composeSheet(base.data, skills, round) };
    if (!template.data.sections.length) return fail("This evaluation sheet has nothing to fill. Pick skills or another template.");

    let transcript = "";
    const audio = form.get("audio");
    if (audio instanceof File && audio.size > 0) {
      if (audio.size > MAX_UPLOAD_BYTES) return fail("The recording is too large. Keep it under 3 minutes.");
      transcript = await metered(supabase, () => transcribe(audio));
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

    const result = await metered(supabase, () => fillSheet(template.data, role.jd_text, transcript));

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

    return NextResponse.json({ id: evaluation.id });
  } catch (error) {
    return handleError(error);
  }
}
