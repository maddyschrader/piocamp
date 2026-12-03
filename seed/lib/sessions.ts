import type { DemoSessionPlan } from "../demo-data";

export type BuiltSession = {
  name: string;
  start_date: string;
  end_date: string;
  days_of_week: number[];
  price_cents: number;
  early_bird_price_cents: number | null;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function short(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

function range(start: string, end: string): string {
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return sameMonth ? `${short(start)}–${Number(end.slice(8))}` : `${short(start)}–${short(end)}`;
}

/** Whole-dollar price, scaled (used for the short holiday week). */
function cents(dollars: number, scale = 1): number {
  return Math.round(dollars * scale) * 100;
}

/**
 * Expand a weekly plan into sessions.
 *  - Day camps run Mon–Fri. The holiday week (Mon is a holiday) runs Tue–Fri at 80% price.
 *  - Overnight sessions start the Sunday before and end Friday.
 *  - weeksPerSession: 2 makes two-week sessions starting on each listed Monday.
 */
export function buildSessions(plan: DemoSessionPlan, holidayWeek: string): BuiltSession[] {
  const span = plan.weeksPerSession ?? 1;
  return plan.weeks.map((monday) => {
    if (plan.scheduleType === "overnight") {
      const start = addDays(monday, -1);
      const end = addDays(monday, 4);
      return {
        name: `Overnight: ${range(start, end)}`,
        start_date: start,
        end_date: end,
        days_of_week: plan.daysOfWeek ?? [7, 1, 2, 3, 4, 5],
        price_cents: cents(plan.price),
        early_bird_price_cents: plan.earlyBirdPrice ? cents(plan.earlyBirdPrice) : null,
      };
    }
    const end = addDays(monday, 7 * (span - 1) + 4);
    const isHoliday = span === 1 && monday === holidayWeek;
    const scale = isHoliday ? 0.8 : 1;
    const label = span > 1 ? `${range(monday, end)} (${span} weeks)` : `Week of ${short(monday)}`;
    return {
      name: isHoliday ? `${label} (4 days, no camp July 5)` : label,
      start_date: isHoliday ? addDays(monday, 1) : monday,
      end_date: end,
      days_of_week: isHoliday ? [2, 3, 4, 5] : (plan.daysOfWeek ?? [1, 2, 3, 4, 5]),
      price_cents: cents(plan.price, scale),
      early_bird_price_cents: plan.earlyBirdPrice ? cents(plan.earlyBirdPrice, scale) : null,
    };
  });
}
