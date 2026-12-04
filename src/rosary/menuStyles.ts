import type React from "react";
import { CARD, RUBRIC_CAPS, headingSize, ui } from "./fonts";
import { currentLook, ink } from "./look";
import { STRINGS, type Locale } from "./i18n";
import { inSeason } from "./menu";
import { seasonOf } from "./liturgy";

// The start screen's shared styles and helpers (the components are in
// MenuParts.tsx).

// A card's hover, in the look's manner: Základ lifts it, Papír rules it in
// the set's colour, Misál shades the page behind it. Leaving puts the look's
// own box back (the tokens, not a remembered value).
export function cardHover(raw: string) {
  const color = ink(raw);
  const look = currentLook();
  return {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      const st = e.currentTarget.style;
      if (look === "missal") { st.background = "var(--surface-hover)"; return; }
      st.borderColor = color;
      if (look === "base") { st.transform = "translateY(-2px)"; st.boxShadow = "0 4px 16px rgba(0,0,0,0.08)"; }
    },
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
      const st = e.currentTarget.style;
      st.background = CARD.background;
      st.border = CARD.border;
      st.borderBottom = CARD.borderBottom;
      st.boxShadow = CARD.boxShadow;
      st.transform = "";
    },
  };
}

// The muted text links at the foot of the start screen (Help · About).
export const footerLink: React.CSSProperties = {
  background: "transparent",
  border: "none",
  color: "var(--text-muted)",
  fontFamily: "Arial, sans-serif",
  fontSize: ui(13),
  cursor: "pointer",
  padding: 8,
  minHeight: 40,
};

// Small uppercase heading over a group of start-screen rows.
export const sectionHeading: React.CSSProperties = {
  ...RUBRIC_CAPS,
  fontSize: headingSize(18),
  // A little air above the first entry where the cards have no gap (the
  // missal, index.css).
  paddingBottom: "calc(8px - var(--card-gap))",
  margin: "16px var(--heading-indent) 0",
};

// The column the cards of every tab stand in. The gap between cards is none
// in the missal, where each entry runs from its rule to the next one (so a
// hovered entry is shaded rule to rule).
export const COLUMN: React.CSSProperties = { width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: "var(--card-gap)" };

// Today's place in the calendar, for the prayer lists: what is in season
// (the Marian antiphon, a feast's sequence, November's prayers for the dead),
// each with a "now" pill, and in Eastertide a note that the Regína Cæli
// replaces the Angelus.
export function seasonMarks(locale: Locale, now: Date) {
  const t = STRINGS[locale];
  const seasonal = inSeason(now);
  const badges: Record<string, string> = Object.fromEntries(seasonal.map((k) => [k, t.seasonBadge]));
  const notes: Record<string, string> = seasonOf(now) === "easter" ? { angelus: t.angelusEastertide } : {};
  return { seasonal, badges, notes };
}
