import type React from "react";
import { STRINGS, type Locale } from "./i18n";
import { accentText, onAccent, type Theme } from "./theme";
import { ui } from "./fonts";

type Props = {
  accentColor: string;
  theme: Theme;
  locale: Locale;
  atStart: boolean;
  atEnd: boolean;
  // The next step's name, under "Next" on its button, so you know where a tap
  // leads (at Mass: which part comes next).
  nextLabel: string | undefined;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
  // The one-time hint above the buttons (prefs.ts hintToShow), if any.
  hint: { text: string; onClose: () => void } | null;
};

const MAIN_BUTTON: React.CSSProperties = {
  borderRadius: 14,
  border: "none",
  color: "white",
  cursor: "pointer",
  fontSize: ui(15),
  fontWeight: 600,
  fontFamily: "Arial, sans-serif",
};

// The foot of the prayer screen: a one-time hint, then Previous and Next (on
// the last step, Finish).
export default function PrayerNav({ accentColor, theme, locale, atStart, atEnd, nextLabel, onPrev, onNext, onFinish, hint }: Props) {
  const t = STRINGS[locale];
  return (
    <>
      {hint && (
        <div role="note" style={{
          margin: "0 14px 2px",
          padding: "8px 8px 8px 14px",
          display: "flex",
          alignItems: "center",
          gap: 10,
          background: "var(--surface)",
          border: "1px solid var(--border-strong)",
          borderRadius: 12,
          fontSize: ui(13),
          lineHeight: 1.35,
          color: "var(--text)",
        }}>
          <span style={{ flex: 1 }}>{hint.text}</span>
          <button
            onClick={hint.onClose}
            style={{
              flexShrink: 0,
              minHeight: 36,
              padding: "0 12px",
              border: "none",
              borderRadius: 10,
              background: accentColor + "18",
              color: accentText(accentColor, theme),
              fontWeight: 600,
              fontSize: ui(13),
              cursor: "pointer",
              fontFamily: "Arial, sans-serif",
            }}
          >
            {t.hintDismiss}
          </button>
        </div>
      )}

      <nav aria-label={t.navAria} style={{
        padding: "10px 16px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        background: "var(--nav-fade)",
      }}>
        <button
          onClick={onPrev}
          disabled={atStart}
          aria-label={t.previousAria}
          style={{
            padding: "14px 32px",
            borderRadius: 14,
            border: "1px solid var(--border-strong)",
            background: "var(--surface)",
            color: atStart ? "var(--border-strong)" : "var(--text-soft)",
            cursor: atStart ? "default" : "pointer",
            fontSize: ui(15),
            fontWeight: 500,
            fontFamily: "Arial, sans-serif",
            transition: "all 0.2s ease",
          }}
        >
          {t.previous}
        </button>

        {!atEnd ? (
          <button
            onClick={onNext}
            aria-label={nextLabel ? t.nextStepAria(nextLabel) : t.nextAria}
            style={{
              ...MAIN_BUTTON,
              minWidth: 0,
              maxWidth: 230,
              padding: nextLabel ? "7px 28px" : "14px 40px",
              background: accentColor,
              color: onAccent(accentColor),
              boxShadow: `0 4px 16px ${accentColor}40`,
              transition: "all 0.2s ease",
            }}
          >
            <div>{t.next}</div>
            {nextLabel && (
              <div style={{ fontSize: ui(12), fontWeight: 400, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {nextLabel}
              </div>
            )}
          </button>
        ) : (
          <button
            onClick={onFinish}
            aria-label={t.finishAria}
            style={{
              ...MAIN_BUTTON,
              padding: "14px 40px",
              background: accentColor,
              color: onAccent(accentColor),
              boxShadow: `0 4px 16px ${accentColor}40`,
            }}
          >
            {/* U+FE0E: the cross as text, in the button's colour — iOS would
                otherwise draw it as a purple emoji tile. */}
            {t.finish} {"\u271D\uFE0E"}
          </button>
        )}
      </nav>
    </>
  );
}
