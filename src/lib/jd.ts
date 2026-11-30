/** A short summary for lists: the first sentence of "About the role", or the first sentence overall. */
export function jdSummary(jd: string): string {
  const lines = jd.split("\n").map((l) => l.trim()).filter(Boolean);
  const about = lines.findIndex((l) => /^about the role$/i.test(l));
  const body = about >= 0 ? lines[about + 1] : lines.find((l, i) => (i > 0 || lines.length === 1) && !l.includes(" · ") && l.length > 40) ?? lines[0];
  if (!body) return "";
  const first = body.match(/^.*?[.!?](\s|$)/)?.[0]?.trim() ?? body;
  return first.length > 160 ? `${first.slice(0, 157)}…` : first;
}
