import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import * as z from "zod";
import { fail, handleError } from "@/lib/http";
import { getUser } from "@/lib/supabase/server";
import { FilledField } from "@/lib/types";

const Result = z.object({
  fields: z.array(FilledField.extend({ needs_check: z.boolean(), edited: z.boolean() })),
  summary: z.string().max(4000),
  recommendation: z.string().max(200),
  original: z.object({ summary: z.string().max(8000).optional(), texts: z.record(z.string(), z.string().max(8000).nullable()) }).optional(),
  refinements: z.array(z.object({ target: z.string().max(100), instruction: z.string().max(500), reply: z.string().max(2000), at: z.string().max(40) })).max(40).optional(),
});

const Body = z.object({
  result: Result.optional(),
  share: z.boolean().optional(),
});

// Saves the interviewer's edits, or turns the read-only share link on or off.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getUser();
  if (!user) return fail("Please sign in again.", 401);
  const { id } = await params;

  try {
    const body = Body.safeParse(await request.json());
    if (!body.success) return fail("Those changes could not be saved.");

    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.data.result) update.result = body.data.result;
    if (body.data.share !== undefined) {
      update.share_token = body.data.share ? randomBytes(18).toString("base64url") : null;
    }

    const { data, error } = await supabase
      .from("evaluations")
      .update(update)
      .eq("id", id)
      .select("share_token")
      .maybeSingle();
    if (error) throw error;
    if (!data) return fail("Evaluation not found.", 404);
    return NextResponse.json({ shareToken: data.share_token });
  } catch (error) {
    return handleError(error);
  }
}
