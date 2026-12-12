import { useId } from "react";
import { STRINGS, type Locale } from "./i18n";
import { CARD, ui } from "./fonts";
import { MISSAL_RED, currentLook } from "./look";
import LookPicker from "./LookPicker";
import { SwitchRow, type PrayerSettings } from "./SettingsMenu";
import { UI_SCALES, type UiScale } from "./uiScale";
import BackupCard from "./BackupCard";
import ReminderCard from "./ReminderCard";
import { TabTitle } from "./MenuParts";
import { COLUMN, sectionHeading } from "./menuStyles";

// The app's text size in three steps (uiScale.ts), drawn like the look's
// chooser: each step's name at the size it gives.
function UiScalePicker({ scale, onChange, locale }: { scale: UiScale; onChange: (s: UiScale) => void; locale: Locale }) {
  const t = STRINGS[locale];
  const labelId = useId();
  return (
    <div>
      <div id={labelId} style={{ fontSize: ui(15), color: "var(--text)", marginBottom: 6, fontFamily: "Arial, sans-serif" }}>{t.uiScaleHeading}</div>
      <div role="radiogroup" aria-labelledby={labelId} style={{
        display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 3, padding: 3,
        borderRadius: 10, border: "1px solid var(--border-strong)",
      }}>
        {([0, 1, 2] as const).map((s) => {
          const on = s === scale;
          return (
            <button
              key={s}
              role="radio"
              aria-checked={on}
              onClick={() => onChange(s)}
              style={{
                minHeight: 36, padding: "0 4px", border: "none", borderRadius: 7, cursor: "pointer",
                background: on ? "var(--text-strong)" : "transparent",
                color: on ? "var(--surface)" : "var(--text)",
                fontFamily: "Arial, sans-serif", fontWeight: 600,
                // Each name at its own step, whatever step is on.
                fontSize: `${14 * UI_SCALES[s]}px`,
                transition: "background 0.2s ease, color 0.2s ease",
              }}
            >
              {t.uiScaleNames[s]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// The muted text links at the foot of the start screen (Help · About).

type Props = {
  // The prayer screen's preferences (the ⋯ settings' too).
  settings: PrayerSettings;
  // The app's own text size (uiScale.ts), only here.
  uiScale: UiScale;
  onUiScale: (s: UiScale) => void;
  locale: Locale;
};

// The start screen's Nastavení tab: the look, the app's text size and dark
// mode; the prayer screen's lasting switches (the same as a prayer's ⋯
// settings — the text size and the rosary's fruit and verse are only there,
// beside what they change); the daily reminder; the backup.
export default function SettingsTab({ settings, uiScale, onUiScale, locale }: Props) {
  const t = STRINGS[locale];
  // The switches in the app's own red (the tab bar's), not a prayer's colour.
  const switchColor = currentLook() === "missal" ? MISSAL_RED : "var(--rubric)";
  return (<>
      <TabTitle>{t.settingsHeading}</TabTitle>
      <div style={COLUMN}>
        {/* The look and the prayer screen's lasting preferences, the same
            as a prayer's ⋯ settings. The text size and the rosary's fruit
            and verse are only there, beside what they change. */}
        <h2 style={{ ...sectionHeading, margin: "4px var(--heading-indent) 0" }}>{t.settingsLookHeading}</h2>
        <div style={{ ...CARD, padding: "6px 0" }}>
          <div style={{ padding: "8px 14px 10px" }}>
            <LookPicker look={settings.look} onChange={settings.onLook} locale={locale} />
          </div>
          <div style={{ padding: "10px 14px 12px", borderTop: "1px solid var(--border)" }}>
            <UiScalePicker scale={uiScale} onChange={onUiScale} locale={locale} />
          </div>
          <SwitchRow label={t.settingsDarkMode} checked={settings.theme === "dark"} onChange={settings.onToggleTheme} color={switchColor} />
        </div>

        <h2 style={{ ...sectionHeading, margin: "12px var(--heading-indent) 0" }}>{t.settingsPrayerHeading}</h2>
        <div style={{ ...CARD, padding: "6px 0" }}>
          <SwitchRow label={t.settingsInterlinear} checked={settings.interlinear} onChange={() => settings.onInterlinear(!settings.interlinear)} color={switchColor} ruled={false} />
          <SwitchRow label={t.settingsDim} checked={settings.dim} onChange={() => settings.onDim(!settings.dim)} color={switchColor} />
          <SwitchRow label={t.settingsVibrate} checked={settings.vibrate} onChange={() => settings.onVibrate(!settings.vibrate)} color={switchColor} />
        </div>

        {/* A daily reminder, as an event in the user's own calendar. */}
        <h2 style={{ ...sectionHeading, margin: "12px var(--heading-indent) 0" }}>{t.reminderHeading}</h2>
        <ReminderCard locale={locale} theme={settings.theme} />

        {/* Everything kept in this browser, to a file and back. */}
        <h2 style={{ ...sectionHeading, margin: "12px var(--heading-indent) 0" }}>{t.backupHeading}</h2>
        <BackupCard locale={locale} theme={settings.theme} />
      </div>
  </>);
}
