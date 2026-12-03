import { describe, expect, it } from "vitest";
import { accentPalette, brand, contrastRatio } from "./theme";

const AA_TEXT = 4.5;
const AA_UI = 3; // non-text UI: focus rings, input borders that convey state

// Every text-on-background pairing the UI uses.
const textPairs: Array<[string, string, string]> = [
  ["ink on cream", brand.ink, brand.cream],
  ["ink on white", brand.ink, brand.white],
  ["muted on white", brand.muted, brand.white],
  ["muted on cream", brand.muted, brand.cream],
  ["teal link on white", brand.tealText, brand.white],
  ["teal link on cream", brand.tealText, brand.cream],
  ["navy on amber (primary button)", brand.navy, brand.amber],
  ["white on navy (header, secondary button)", brand.white, brand.navy],
  ["teal on navy (links in dark areas)", brand.teal, brand.navy],
  ["amber on navy", brand.amber, brand.navy],
  ["danger text on white", brand.dangerText, brand.white],
  ["success text on white", brand.successText, brand.white],
  ["white on danger text color (destructive button)", brand.white, brand.dangerText],
];

describe("brand contrast (WCAG 2.1 AA)", () => {
  it.each(textPairs)("%s passes 4.5:1", (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("white on amber fails, which is why amber buttons use navy text", () => {
    expect(contrastRatio(brand.white, brand.amber)).toBeLessThan(AA_TEXT);
  });

  it("focus ring (teal text color) is visible on white and cream", () => {
    expect(contrastRatio(brand.tealText, brand.white)).toBeGreaterThanOrEqual(AA_UI);
    expect(contrastRatio(brand.tealText, brand.cream)).toBeGreaterThanOrEqual(AA_UI);
  });
});

describe("accent palette", () => {
  it("has 8 distinct colors", () => {
    expect(accentPalette).toHaveLength(8);
    expect(new Set(accentPalette.map((c) => c.bg)).size).toBe(8);
  });

  it.each(accentPalette.map((c) => [c.name, c.text, c.bg] as const))("%s tag text passes 4.5:1", (_name, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA_TEXT);
  });
});
