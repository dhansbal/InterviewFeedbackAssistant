export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel request bodies are capped at 4.5 MB
export const ACCEPTED_FILE_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "text/plain",
  "text/markdown",
];

export const MAX_UPLOAD_LABEL = "4 MB";

/** Human-readable size, e.g. "820 KB" or "2.4 MB". */
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Short type label for a file, from its MIME type or extension. */
export function fileTypeLabel(file: { type: string; name: string }) {
  const byMime: Record<string, string> = {
    "application/pdf": "PDF",
    "image/png": "PNG",
    "image/jpeg": "JPG",
    "image/webp": "WEBP",
    "image/gif": "GIF",
    "text/plain": "TXT",
    "text/markdown": "MD",
  };
  return byMime[file.type] ?? (file.name.split(".").pop()?.toUpperCase().slice(0, 5) || "FILE");
}

/** Why a file can't be used, or null if it's fine. */
export function fileProblem(file: File): string | null {
  if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
    return `${fileTypeLabel(file)} files aren't supported. Use a PDF, PNG, JPG or text file, or paste the text.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `This file is ${formatBytes(file.size)}; the limit is ${MAX_UPLOAD_LABEL}. Use a smaller file or paste the text.`;
  }
  return null;
}
