import { NextResponse } from "next/server";
import { AiError } from "./ai";
import { UploadError } from "./uploads";

export const fail = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });

/** Maps known errors to a message the user can act on; logs the rest. */
export function handleError(error: unknown) {
  if (error instanceof AiError) return fail(error.message, 502);
  if (error instanceof UploadError) return fail(error.message, 400);
  console.error(error);
  return fail("Something went wrong on our side. Try again.", 500);
}
