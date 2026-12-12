import { describe, expect, it } from "vitest";
import { accentText, contrast, onAccent } from "./theme";
import { MYSTERIES } from "./prayers";
import { BRIGIT_SHORT, CHAPLETS, FULL_ROSARY, LITANIES, ORDINARY_PRAYERS, OTHER_PRAYER_SETS } from "./sets";
import { FAVORITES_COLOR, MENU_GROUPS } from "./menu";
import { PLAN_COLOR } from "./plans";

// Every accent the app paints with: the sets', the menu groups', the plans'.
const ACCENTS = [...new Set([
  ...[MYSTERIES, FULL_ROSARY, CHAPLETS, BRIGIT_SHORT, OTHER_PRAYER_SETS, ORDINARY_PRAYERS, LITANIES]
    .flatMap((r) => Object.values(r).map((e) => e.color)),
  ...MENU_GROUPS.map((g) => g.color),
  FAVORITES_COLOR, PLAN_COLOR,
])];

describe("the accents' contrast (WCAG AA)", () => {
  it("covers the light accents", () => {
    expect(ACCENTS).toContain("#F9A825");
    expect(ACCENTS.length).toBeGreaterThan(10);
  });

  it.each(ACCENTS)("%s as text reads on the light page", (accent) => {
    expect(contrast(accentText(accent, "light"), "#ffffff")).toBeGreaterThanOrEqual(5.5);
  });

  it.each(ACCENTS)("%s keeps its own colour as text when it already reads", (accent) => {
    if (contrast(accent, "#ffffff") >= 5.5) expect(accentText(accent, "light")).toBe(accent);
  });

  it.each(ACCENTS)("%s as a fill carries legible ink", (accent) => {
    expect(contrast(onAccent(accent), accent)).toBeGreaterThanOrEqual(4.5);
  });

  it("puts dark ink on the Glorious mysteries' yellow, white on the deep accents", () => {
    expect(onAccent("#F9A825")).toBe("#111111");
    expect(onAccent("#2E7D32")).toBe("#ffffff");
  });

  it("lightens every accent as text in the dark theme, as before", () => {
    expect(accentText("#2E7D32", "dark")).toBe("#86b488");
  });
});
