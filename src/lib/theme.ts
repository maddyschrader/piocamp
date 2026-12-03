/**
 * PioCamp design tokens (TypeScript side).
 *
 * The CSS side lives in `src/app/globals.css`; keep the two in sync.
 * Every text/background pairing used in the UI is checked for WCAG 2.1 AA
 * contrast in `src/lib/theme.test.ts`.
 */

export const brand = {
  navy: "#1C2B4A",
  teal: "#1BBCD4",
  /** Teal for text, links and focus rings on light backgrounds. #0E8FA3 (from the spec) fails AA, so this is darker. */
  tealText: "#0A7A8C",
  amber: "#F5A623",
  cream: "#F7F7F3",
  white: "#FFFFFF",
  ink: "#1C2B4A",
  muted: "#5B6577",
  border: "#E3E5EA",
  success: "#2E9E6B",
  successText: "#237A53",
  warning: "#F5A623",
  danger: "#D64545",
  dangerText: "#B83232",
} as const;

export type BrandColor = keyof typeof brand;

/**
 * Eight accessible, distinct colors for camp-type tags and the family calendar
 * (one per child). `text` is the text color that passes 4.5:1 on `bg`.
 * Never rely on color alone: always pair with a label (child name, type name).
 */
export const accentPalette = [
  { name: "navy", bg: "#1C2B4A", text: "#FFFFFF" },
  { name: "teal", bg: "#0A7A8C", text: "#FFFFFF" },
  { name: "amber", bg: "#F5A623", text: "#1C2B4A" },
  { name: "plum", bg: "#7A3E8E", text: "#FFFFFF" },
  { name: "coral", bg: "#B8452A", text: "#FFFFFF" },
  { name: "forest", bg: "#2D6A3E", text: "#FFFFFF" },
  { name: "sky", bg: "#2F64A8", text: "#FFFFFF" },
  { name: "rose", bg: "#A8336A", text: "#FFFFFF" },
] as const;

export type AccentName = (typeof accentPalette)[number]["name"];

export function accentFor(index: number) {
  const n = accentPalette.length;
  return accentPalette[((index % n) + n) % n];
}

/** Camp types from spec section 6.2, each mapped to an accent color. */
export const campTypes = [
  "Sports",
  "STEM/Coding",
  "Arts & Crafts",
  "Music",
  "Theater & Dance",
  "Outdoor & Nature",
  "Academic/Tutoring",
  "Language",
  "Cooking",
  "Faith-based",
  "Specialty/Adventure",
  "Day camp general",
  "Overnight",
] as const;

export type CampType = (typeof campTypes)[number];

export function campTypeColor(type: CampType) {
  return accentFor(campTypes.indexOf(type));
}

// ---- WCAG contrast helpers -------------------------------------------------

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const h = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`Bad hex color: ${hex}`);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
