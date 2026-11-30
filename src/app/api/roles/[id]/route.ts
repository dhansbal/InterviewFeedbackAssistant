import { NextResponse } from "next/server";
import { readJobDescription } from "@/lib/ai";
import { fail, handleError } from "@/lib/http";
import { metered } from "@/lib/budget";
import { getUser } from "@/lib/supabase/server";
import { readInput } from "@/lib/uploads";

export const maxDuration = 60;

// Adds or replaces a role's job description (uploaded file or pasted text).
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);
  const { id } = await params;

  try {
    const form = await request.formData();
    const jdInput = await readInput(form, "jd");
    if (!jdInput) return fail("Upload the job description, or paste its text.");
    const jdText = (jdInput.kind === "text" ? jdInput.text : await metered(supabase, () => readJobDescription(jdInput))).trim();
    if (!jdText) return fail("We couldn't read a job description in that file. Try a clearer file or paste the text.", 422);

    const { data, error } = await supabase.from("roles").update({ jd_text: jdText }).eq("id", id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return fail("Role not found.", 404);
    return NextResponse.json({ jdText });
  } catch (error) {
    return handleError(error);
  }
}
