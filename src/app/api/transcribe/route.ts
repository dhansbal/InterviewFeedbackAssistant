import { NextResponse } from "next/server";
import { transcribe } from "@/lib/ai";
import { fail, handleError } from "@/lib/http";
import { metered } from "@/lib/budget";
import { getUser } from "@/lib/supabase/server";
import { MAX_UPLOAD_BYTES } from "@/lib/types";

export const maxDuration = 60;

// Voice note in, text out. The interviewer reviews the text before the sheet is filled.
export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);

  try {
    const form = await request.formData();
    const audio = form.get("audio");
    if (!(audio instanceof File) || audio.size === 0) return fail("We didn't get a recording. Record again.");
    if (audio.size > MAX_UPLOAD_BYTES) return fail("The recording is too large. Keep it under 3 minutes.");
    const transcript = await metered(supabase, () => transcribe(audio));
    if (!transcript) return fail("We couldn't hear anything. Check your microphone and record again.", 422);
    return NextResponse.json({ transcript });
  } catch (error) {
    return handleError(error);
  }
}
