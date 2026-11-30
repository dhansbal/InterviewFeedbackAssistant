import { NextResponse } from "next/server";
import { readJobDescription, skillsFromJobDescription } from "@/lib/ai";
import { fail, handleError } from "@/lib/http";
import { metered } from "@/lib/budget";
import { getUser } from "@/lib/supabase/server";
import { readInput } from "@/lib/uploads";

export const maxDuration = 120;

// Creates a role from its title and job description. A role holds only its
// JD and its skills; the skills are suggested from the JD and can be edited.
export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);

  try {
    const form = await request.formData();
    const title = String(form.get("title") ?? "").trim().slice(0, 120);
    if (!title) return fail("Add a role title.");

    const jdInput = await readInput(form, "jd");
    const jdText = !jdInput ? "" : jdInput.kind === "text" ? jdInput.text : await metered(supabase, () => readJobDescription(jdInput));

    let skillsId: string | null = null;
    let skillsStructure = null;
    if (jdText) {
      try {
        const skills = await metered(supabase, () => skillsFromJobDescription(title, jdText));
        const { data } = await supabase
          .from("templates")
          .insert({ name: skills.name, structure: skills, source: "skills", confirmed: true })
          .select("id")
          .single();
        skillsId = data?.id ?? null;
        skillsStructure = skills;
      } catch (error) {
        // Skills can be added on the role later; the role is still useful.
        console.error("skills from JD failed", error);
      }
    }

    const { data: role, error } = await supabase
      .from("roles")
      .insert({ title, jd_text: jdText, template_id: skillsId })
      .select("id")
      .single();
    if (error || !role) throw error ?? new Error("role insert failed");

    return NextResponse.json({ roleId: role.id, jdText, skills: skillsId ? { id: skillsId, name: skillsStructure?.name, structure: skillsStructure } : null });
  } catch (error) {
    return handleError(error);
  }
}
