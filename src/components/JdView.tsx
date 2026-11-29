import type { ReactNode } from "react";

/** A job description with its headings and bullet lists laid out. */
export function JdView({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = (key: number) => {
    if (list.length) {
      blocks.push(
        <ul key={`l${key}`} className="mt-1.5 list-disc space-y-1 pl-5 marker:text-slate-400">
          {list.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (/^[-•*]\s+/.test(line)) return list.push(line.replace(/^[-•*]\s+/, ""));
    flush(i);
    if (!line) return;
    const isHeading = line.length < 40 && !/[.,;:]$/.test(line) && i > 0 && lines[i + 1]?.trim().match(/^[-•*]|^[A-Z]/) && !line.includes("·");
    // Skip the title line and the "Dept · Level · Location" line; they show above.
    if (i === 0 && lines.length > 2 && line.length < 80) return;
    if ((line.match(/ · /g) ?? []).length >= 2) return;
    blocks.push(
      isHeading ? (
        <h4 key={i} className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500 first:mt-0">
          {line}
        </h4>
      ) : (
        <p key={i} className="mt-1.5">
          {line}
        </p>
      ),
    );
  });
  flush(lines.length);
  return <div className="text-sm leading-relaxed text-slate-700">{blocks}</div>;
}
