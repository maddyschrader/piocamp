import { describe, expect, it } from "vitest";
import { HOLIDAY_WEEK, SUMMER_2027_WEEKS } from "../demo-data";
import { buildSessions } from "./sessions";

const base = {
  scheduleType: "full_day" as const,
  startTime: "09:00",
  endTime: "15:00",
  capacity: 10,
  waitlistCapacity: 0,
  price: 375,
  earlyBirdPrice: 340,
};

describe("SUMMER_2027_WEEKS", () => {
  it("are all Mondays", () => {
    for (const w of SUMMER_2027_WEEKS) expect(new Date(`${w}T00:00:00Z`).getUTCDay()).toBe(1);
  });
});

describe("buildSessions", () => {
  it("makes Mon–Fri weekly sessions", () => {
    const [s] = buildSessions({ ...base, weeks: ["2027-06-07"] }, HOLIDAY_WEEK);
    expect(s).toEqual({
      name: "Week of Jun 7",
      start_date: "2027-06-07",
      end_date: "2027-06-11",
      days_of_week: [1, 2, 3, 4, 5],
      price_cents: 37500,
      early_bird_price_cents: 34000,
    });
  });

  it("shortens the July 5 holiday week to Tue–Fri at 80% price", () => {
    const [s] = buildSessions({ ...base, weeks: ["2027-07-05"] }, HOLIDAY_WEEK);
    expect(s.start_date).toBe("2027-07-06");
    expect(s.days_of_week).toEqual([2, 3, 4, 5]);
    expect(s.price_cents).toBe(30000);
    expect(s.early_bird_price_cents).toBe(27200);
    expect(s.name).toContain("no camp July 5");
  });

  it("makes two-week sessions", () => {
    const [s] = buildSessions({ ...base, weeks: ["2027-06-28"], weeksPerSession: 2 }, HOLIDAY_WEEK);
    expect(s).toMatchObject({
      name: "Jun 28–Jul 9 (2 weeks)",
      start_date: "2027-06-28",
      end_date: "2027-07-09",
      price_cents: 37500,
    });
  });

  it("starts overnight sessions the Sunday before", () => {
    const [s] = buildSessions(
      { ...base, scheduleType: "overnight", weeks: ["2027-07-12"], earlyBirdPrice: undefined },
      HOLIDAY_WEEK,
    );
    expect(s).toMatchObject({
      name: "Overnight: Jul 11–16",
      start_date: "2027-07-11",
      end_date: "2027-07-16",
      early_bird_price_cents: null,
    });
  });
});
