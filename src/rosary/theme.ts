import { readKey, writeKey } from "./kv";
// Light/dark theme preference. The palette itself lives in CSS custom
// properties (see index.css); this module only decides which one is active by
// toggling `data-theme` on <html>. Persisted under its own localStorage key
// (kept in sync with the anti-FOUC script in index.html), defaulting to the OS
// setting until the user picks explicitly — mirrors the locale preference.

export type Theme = "light" | "dark";

const THEME_STORAGE_KEY = "ruzenec_theme";

export function systemTheme(): Theme {
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function loadSavedTheme(): Theme | null {
  const t = readKey(THEME_STORAGE_KEY);
  return t === "light" || t === "dark" ? t : null;
}

export function saveTheme(theme: Theme): void {
  writeKey(THEME_STORAGE_KEY, theme);
}

// Sets data-theme on <html>; the browser bar's colour follows from the look
// as well (look.ts, `applyBarColor`), which `Rosary` applies beside this.
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

// Saved preference wins; otherwise follow the OS.
export const resolveTheme = (): Theme => loadSavedTheme() ?? systemTheme();

// Colour arithmetic for the accents (the sets' colours, "#rrggbb").
type Rgb = [number, number, number];
const parseHex = (hex: string): Rgb | null => {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex);
  if (!m) return null;
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = ([r, g, b]: Rgb): string => `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
const mixTo = (c: Rgb, to: number, amt: number): Rgb => c.map((v) => Math.round(v + (to - v) * amt)) as Rgb;
const luminance = (c: Rgb): number => {
  const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};
const WHITE: Rgb = [255, 255, 255];
// The ink of the light accents' fills: near-black, not pure black.
const DARK_INK = "#111111";

// WCAG contrast ratio of two "#rrggbb" colours (1 when one isn't one).
export function contrast(a: string, b: string): number {
  const x = parseHex(a), y = parseHex(b);
  return x && y ? ratio(x, y) : 1;
}

// An accent as *text* (a highlighted mystery clause, the label chip, a badge,
// the resume line). Light theme: the light accents (the Glorious mysteries'
// yellow, the golds) are darkened just enough to read on the page (WCAG AA,
// 4.5:1, with a margin for the tinted pills and toggles on the Papír paper,
// which take a tenth off). Dark theme:
// the deep ones (red, green) read poorly on the dark card, so every accent is
// lightened toward white. Solid fills — header, active bead, buttons,
// progress — keep the raw accent (see onAccent for the ink on them).
export function accentText(accent: string, theme: Theme): string {
  const c = parseHex(accent);
  if (!c) return accent;
  if (theme === "dark") return toHex(mixTo(c, 255, 0.42));
  if (ratio(c, WHITE) >= 5.5) return accent;
  let amt = 0;
  while (amt < 1 && ratio(mixTo(c, 0, amt), WHITE) < 5.5) amt += 0.02;
  return toHex(mixTo(c, 0, amt));
}

// The ink for text and symbols on a solid fill of the accent (the Základ
// header, the Next button, a filled toggle): white, or near-black on the
// light accents, whichever reads better.
export function onAccent(accent: string): string {
  const c = parseHex(accent);
  if (!c) return "#ffffff";
  return ratio(c, WHITE) >= ratio(c, parseHex(DARK_INK)!) ? "#ffffff" : DARK_INK;
}
