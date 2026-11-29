import { roleMeta } from "./library";

export type JdMeta = { department: string; level: string; location: string };

/**
 * Department, level and location for a role. Job descriptions written in the
 * library format carry them on the line under the title
 * ("Engineering · Senior, 5+ years · Bengaluru · Hybrid · Full-time").
 */
export function jdMeta(title: string, jd: string): JdMeta | undefined {
  const known = roleMeta.get(title);
  if (known) return known;
  const line = jd
    .split("\n")
    .slice(0, 3)
    .map((l) => l.trim())
    .find((l) => (l.match(/ · /g) ?? []).length >= 2);
  if (!line) return undefined;
  const parts = line.split(" · ").filter((p) => p !== "Full-time" && p !== "Part-time" && p !== "Contract");
  const [department, level, ...rest] = parts;
  return { department, level: level ?? "", location: rest.join(" · ") };
}

/** A short summary for lists: the first sentence of "About the role", or the first sentence overall. */
export function jdSummary(jd: string): string {
  const lines = jd.split("\n").map((l) => l.trim()).filter(Boolean);
  const about = lines.findIndex((l) => /^about the role$/i.test(l));
  const body = about >= 0 ? lines[about + 1] : lines.find((l, i) => (i > 0 || lines.length === 1) && !l.includes(" · ") && l.length > 40) ?? lines[0];
  if (!body) return "";
  const first = body.match(/^.*?[.!?](\s|$)/)?.[0]?.trim() ?? body;
  return first.length > 160 ? `${first.slice(0, 157)}…` : first;
}
