import { describe, expect, it } from "vitest";
import { commissionCents } from "./commission";

describe("commissionCents", () => {
  it.each([
    [37500, 10, 3750],
    [37500, 7.5, 2813], // 2812.5 rounds up
    [29900, 10, 2990],
    [1, 10, 0],
    [5, 10, 1], // 0.5 rounds up
    [0, 10, 0],
    [12345, 0, 0],
    [12345, 100, 12345],
    [33333, 12.25, 4083],
  ])("%i cents at %d%% → %i", (amount, pct, expected) => {
    expect(commissionCents(amount, pct)).toBe(expected);
  });

  it("rejects bad input", () => {
    expect(() => commissionCents(-1, 10)).toThrow(RangeError);
    expect(() => commissionCents(10.5, 10)).toThrow(RangeError);
    expect(() => commissionCents(100, 101)).toThrow(RangeError);
    expect(() => commissionCents(100, Number.NaN)).toThrow(RangeError);
  });
});
