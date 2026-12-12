import type React from "react";
import { STRINGS, type Locale } from "./i18n";
import { headerStyles, type Look } from "./look";
import { onAccent, type Theme } from "./theme";
import { ui } from "./fonts";
import SettingsMenu, { type PrayerSettings } from "./SettingsMenu";
import LanguageToggle from "./LanguageToggle";
import StarIcon from "./StarIcon";
import type { PrayerSetKind } from "./navigation";

type Props = {
  name: string;
  kind: PrayerSetKind;
  accentColor: string;
  theme: Theme;
  look: Look;
  locale: Locale;
  currentStep: number;
  // Of the rosary's progress bar, 0–100.
  progressPct: number;
  onExit: () => void;
  onRestart: () => void;
  // The favourites star, for a prayer the menu's groups list (else null).
  star: { starred: boolean; onToggle: () => void } | null;
  settings: PrayerSettings;
  showMeditation: boolean;
  showTranslation: boolean;
  onShowTranslation: (on: boolean) => void;
  // Opens the note on where a less familiar prayer comes from (else null).
  onNote: (() => void) | null;
};

const BUTTON: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  width: 44,
  height: 40,
  padding: 0,
  border: "none",
  borderRadius: 10,
  cursor: "pointer",
};

// The prayer screen's header, in the look's manner (look.ts): on the paper
// with a rule of the set's colour and tinted buttons (Papír), a red double
// rule and outlined buttons (Misál), or a solid bar of the set's colour
// (Základ). Two rows: the controls on top (back + restart left; the star, the
// ⋯ settings and the language right), the set's name across the full width
// below, so a long litany name never has to squeeze between buttons. The
// rosary's progress bar is its rule.
export default function PrayerHeader({
  name, kind, accentColor, theme, look, locale, currentStep, progressPct,
  onExit, onRestart, star, settings, showMeditation, showTranslation, onShowTranslation, onNote,
}: Props) {
  const t = STRINGS[locale];
  const hs = headerStyles(accentColor, theme, kind !== "rosary");
  return (
    <header style={{ position: "sticky", top: 0, zIndex: 10 }}>
      <div style={{ ...hs.bar, padding: "10px 14px 12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            onClick={onExit}
            aria-label={t.exitToMenuAria}
            title={t.exitToMenuAria}
            style={{ ...BUTTON, ...hs.button, fontSize: ui(18), fontFamily: "Arial, sans-serif" }}
          >
            ←
          </button>
          {/* Restart: with progress kept across visits, this is the way back
              to the first step. Hidden on step 0, where it would do nothing. */}
          {currentStep > 0 && (
            <button
              onClick={onRestart}
              aria-label={t.restartAria}
              title={t.restartAria}
              style={{ ...BUTTON, ...hs.button }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <path d="M3 3v6h6" />
              </svg>
            </button>
          )}
          <div style={{ flex: 1 }} />
          {star && (
            <button
              onClick={star.onToggle}
              aria-label={star.starred ? t.favoriteRemove : t.favoriteAdd}
              aria-pressed={star.starred}
              title={star.starred ? t.favoriteRemove : t.favoriteAdd}
              style={{ ...BUTTON, ...(star.starred ? hs.buttonOn : hs.button) }}
            >
              <StarIcon filled={star.starred} size={18} />
            </button>
          )}
          <SettingsMenu {...settings} showMeditation={showMeditation} accentColor={accentColor} locale={locale} />
          <LanguageToggle translation={showTranslation} onChange={onShowTranslation} accentColor={accentColor} theme={theme} locale={locale} />
        </div>
        <div style={{ marginTop: 8, textAlign: "center", ...hs.name, fontWeight: 600 }}>
          {name}
          {/* A less familiar prayer's ⓘ: where its text comes from (notes.ts). */}
          {onNote && (
            <button
              onClick={onNote}
              aria-label={t.prayerNoteAria}
              title={t.prayerNoteAria}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                verticalAlign: "middle",
                width: 34,
                height: 34,
                margin: "-7px -8px -7px 2px",
                padding: 0,
                border: "none",
                background: "transparent",
                color: "inherit",
                cursor: "pointer",
              }}
            >
              {/* A filled disc with a Garamond i cut out of it, the header
                  showing through: the bar's ink on Základ's coloured bar, the rubric
                  red on the paper. */}
              <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden="true">
                <mask id="prayer-note-i">
                  <rect width="20" height="20" fill="white" />
                  <text x="10" y="15.2" textAnchor="middle" fontFamily="'EB Garamond', serif" fontWeight="600" fontSize="16" fill="black">i</text>
                </mask>
                <circle cx="10" cy="10" r="9.5" mask="url(#prayer-note-i)" style={{ fill: look === "base" ? onAccent(accentColor) : "var(--rubric)" }} />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Progress bar — only the rosary has a sequence long enough to
          warrant one; linear sets use the section stepper instead. */}
      {kind === "rosary" && (
        <div style={{ height: 7, background: "var(--track)" }}>
          <div style={{
            height: "100%",
            width: `${progressPct}%`,
            background: accentColor,
            transition: "width 0.3s ease",
          }} />
        </div>
      )}
    </header>
  );
}
