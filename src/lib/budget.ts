import { AsyncLocalStorage } from "node:async_hooks";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Daily AI spend cap per user account, in US dollars. Resets at midnight IST. */
export const DAILY_LIMIT_USD = Number(process.env.AI_DAILY_LIMIT_USD) || 5;
const TIME_ZONE = "Asia/Kolkata";

/** Thrown when the user has used up today's AI budget. */
export class BudgetError extends Error {}

type Meter = { cost: number };
const meters = new AsyncLocalStorage<Meter>();

/** Adds the estimated cost of one AI call to the request being metered, if any. */
export function addCost(usd: number) {
  const meter = meters.getStore();
  if (meter && Number.isFinite(usd) && usd > 0) meter.cost += usd;
}

/** Today's date in IST, as YYYY-MM-DD. */
export function todayIst(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

/** Time left until the next midnight IST, e.g. "6 h 24 min". */
function untilReset(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const mins = Math.max(1, 24 * 60 - (hour * 60 + minute));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
}

export function limitMessage() {
  return `You've used today's AI limit of $${DAILY_LIMIT_USD} for this account. It resets at midnight IST, in about ${untilReset()}. You can still view, edit, export and share evaluations.`;
}

/** Estimated AI spend so far today, in US dollars. */
export async function spentToday(supabase: SupabaseClient): Promise<number> {
  const { data, error } = await supabase.from("ai_usage").select("cost_usd").eq("day", todayIst()).maybeSingle();
  if (error) {
    // Fail open if the usage table is unavailable, so a metering problem never blocks interviews.
    console.error("ai_usage read failed", error.message);
    return 0;
  }
  return Number(data?.cost_usd ?? 0);
}

export async function budgetStatus(supabase: SupabaseClient) {
  const spent = await spentToday(supabase);
  return { spent, limit: DAILY_LIMIT_USD, exhausted: spent >= DAILY_LIMIT_USD, message: limitMessage() };
}

/**
 * Runs AI work for the signed-in user under the daily cap: refuses up front once the
 * cap is reached, and records the estimated cost of every AI call made inside `work`,
 * even when the work fails part-way.
 */
export async function metered<T>(supabase: SupabaseClient, work: () => Promise<T>): Promise<T> {
  if ((await spentToday(supabase)) >= DAILY_LIMIT_USD) throw new BudgetError(limitMessage());
  const meter: Meter = { cost: 0 };
  try {
    return await meters.run(meter, work);
  } finally {
    if (meter.cost > 0) {
      const { error } = await supabase.rpc("add_ai_usage", { cost: Number(meter.cost.toFixed(6)) });
      if (error) console.error("ai_usage write failed", error.message);
    }
  }
}
