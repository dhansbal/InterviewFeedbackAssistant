import { ACCEPTED_FILE_TYPES, MAX_UPLOAD_BYTES, type UploadedInput } from "./types";

export class UploadError extends Error {}

/**
 * Reads one input from a form: an uploaded file under `${prefix}_file`,
 * or pasted text under `${prefix}_text`. Returns null when neither was given.
 */
export async function readInput(form: FormData, prefix: string): Promise<UploadedInput | null> {
  const file = form.get(`${prefix}_file`);
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new UploadError(`${file.name} is over 4 MB. Use a smaller file or paste the text.`);
    }
    if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
      throw new UploadError(
        `${file.name} is not a supported type. Use a PDF, PNG, JPG or text file, or paste the text.`,
      );
    }
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    return { kind: "file", mediaType: file.type, base64, name: file.name };
  }
  const text = form.get(`${prefix}_text`);
  if (typeof text === "string" && text.trim().length > 0) {
    return { kind: "text", text: text.trim().slice(0, 50000) };
  }
  return null;
}
