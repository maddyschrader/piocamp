import { describe, expect, it } from "vitest";
import { hideDemoCamps, showDemoCamps } from "./demo";

describe("showDemoCamps", () => {
  it.each([
    [undefined, true],
    ["true", true],
    ["false", false],
    [" FALSE ", false],
  ])("NEXT_PUBLIC_SHOW_DEMO=%s → %s", (env, expected) => expect(showDemoCamps(env)).toBe(expected));
});

describe("hideDemoCamps", () => {
  const fakeQuery = () => {
    const calls: Array<[string, boolean]> = [];
    const q = { calls, eq: (c: string, v: boolean) => (calls.push([c, v]), q) };
    return q;
  };
  it("filters out demo camps when they're switched off", () => {
    const q = hideDemoCamps(fakeQuery(), "is_demo", false);
    expect(q.calls).toEqual([["is_demo", false]]);
  });
  it("leaves the query alone when they're on", () => {
    const q = hideDemoCamps(fakeQuery(), "is_demo", true);
    expect(q.calls).toEqual([]);
  });
});
