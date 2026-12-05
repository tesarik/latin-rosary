import { useEffect, useRef, useState } from "react";
import { STRINGS, SUPPORTED_LOCALES, type Locale } from "./i18n";
import type { Theme } from "./theme";
import Flag from "./Flag";
import ThemeIcon from "./ThemeIcon";
import { STAR_PATH } from "./StarIcon";
import { ui } from "./fonts";

// The start screen's chrome: the theme toggle and the language picker in its
// top corners, and the tab bar at its foot.

// Sun/moon toggle in the top-left of every start-screen tab, mirroring the
// language picker top-right. Shows the icon for the theme you'd switch TO.
export function ThemeToggle({ theme, onToggle, locale }: { theme: Theme; onToggle: () => void; locale: Locale }) {
  const t = STRINGS[locale];
  const dark = theme === "dark";
  return (
    <button
      onClick={onToggle}
      aria-label={t.themeToggleAria}
      aria-pressed={dark}
      style={{
        position: "absolute",
        top: 16,
        left: 16,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 40,
        height: 40,
        borderRadius: 10,
        border: "1px solid var(--border-strong)",
        background: "var(--surface)",
        color: "var(--text-soft)",
        cursor: "pointer",
      }}
    >
      <ThemeIcon dark={dark} />
    </button>
  );
}

// Custom flag dropdown. Native <select> can't render SVG inside <option>, so
// this is a button + listbox pattern with outside-click + Escape to close.
// Closed, it shows only the current language's flag (a square button like the
// theme toggle); the list names each language beside its flag.

// Custom flag dropdown. Native <select> can't render SVG inside <option>, so
// this is a button + listbox pattern with outside-click + Escape to close.
// Closed, it shows only the current language's flag (a square button like the
// theme toggle); the list names each language beside its flag.
export function LanguagePicker({ locale, onChange }: { locale: Locale; onChange: (l: Locale) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const t = STRINGS[locale];

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} style={{ position: "absolute", top: 16, right: 16 }}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.languagePickerAria}: ${t.localeName}`}
        title={t.localeName}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 40,
          height: 40,
          padding: 0,
          borderRadius: 10,
          border: "1px solid var(--border-strong)",
          background: "var(--surface)",
          cursor: "pointer",
        }}
      >
        <Flag locale={locale} />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t.languagePickerAria}
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            right: 0,
            minWidth: 170,
            margin: 0,
            padding: 4,
            listStyle: "none",
            background: "var(--surface)",
            border: "1px solid var(--border-strong)",
            borderRadius: 10,
            boxShadow: "0 6px 24px rgba(0,0,0,0.12)",
            zIndex: 20,
          }}
        >
          {SUPPORTED_LOCALES.map((code) => {
            const active = code === locale;
            return (
              <li key={code}>
                <button
                  role="option"
                  aria-selected={active}
                  onClick={() => { onChange(code); setOpen(false); }}
                  lang={code}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 10px",
                    border: "none",
                    borderRadius: 6,
                    background: active ? "var(--surface-hover)" : "transparent",
                    color: "var(--text-strong)",
                    fontFamily: "Arial, sans-serif",
                    fontSize: ui(14),
                    fontWeight: active ? 600 : 500,
                    cursor: active ? "default" : "pointer",
                    textAlign: "left",
                  }}
                  onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "var(--surface-hover)"; }}
                  onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
                >
                  <Flag locale={code} />
                  <span>{STRINGS[code].localeName}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// Small accent pill after a prayer's name: the mysteries prayed today, or the
// Marian antiphon of the season.

// Which tab of the start screen is open.
export type MenuTab = "rosary" | "prayers" | "mine" | "settings";

// The bar at the foot of the start screen: one button per tab, the open one
// in the rubric red. Fixed to the bottom edge, clear of the phone's home bar.
export function TabBar({ tab, onChange, locale }: { tab: MenuTab; onChange: (tab: MenuTab) => void; locale: Locale }) {
  const t = STRINGS[locale];
  const tabs: { key: MenuTab; label: string; icon: React.ReactNode }[] = [
    { key: "rosary", label: t.tabRosary, icon: (
      <>
        <circle cx="12" cy="9" r="6" />
        <line x1="12" y1="15" x2="12" y2="22" />
        <line x1="9" y1="18.5" x2="15" y2="18.5" />
      </>
    ) },
    { key: "prayers", label: t.tabPrayers, icon: <path d="M4 6h16M4 12h16M4 18h16" /> },
    { key: "mine", label: t.tabMine, icon: <path d={STAR_PATH} transform="scale(1.2)" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /> },
    { key: "settings", label: t.settingsHeading, icon: (
      <>
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
        <circle cx="12" cy="12" r="6.5" />
      </>
    ) },
  ];
  return (
    <nav aria-label={t.tabsAria} style={{
      position: "fixed",
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 20,
      display: "flex",
      justifyContent: "center",
      background: "var(--surface)",
      borderTop: "1px solid var(--border-strong)",
      paddingBottom: "env(safe-area-inset-bottom, 0px)",
    }}>
      <div style={{ width: "100%", maxWidth: 420, display: "grid", gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
        {tabs.map(({ key, label, icon }) => {
          const on = key === tab;
          return (
            <button
              key={key}
              onClick={() => onChange(key)}
              aria-current={on ? "page" : undefined}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 3,
                minHeight: 56,
                padding: "8px 4px 6px",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                fontFamily: "Arial, sans-serif",
                fontSize: ui(12),
                fontWeight: on ? 700 : 400,
                color: on ? "var(--rubric)" : "var(--text-muted)",
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={on ? 2 : 1.6} strokeLinecap="round">
                {icon}
              </svg>
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// The app's text size in three steps (uiScale.ts), drawn like the look's
// chooser: each step's name at the size it gives.
