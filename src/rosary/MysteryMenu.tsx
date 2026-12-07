import { useLayoutEffect, useState } from "react";
import { MissalArt } from "./MissalArt";
import type { MenuKey } from "./menu";
import { STRINGS, type Locale } from "./i18n";
import type { PrayerSetKey } from "./navigation";
import type { Theme } from "./theme";
import type { ResumeInfo } from "./ResumeLine";
import AboutDialog from "./AboutDialog";
import HelpDialog from "./HelpDialog";
import { ui } from "./fonts";
import type { PrayerSettings } from "./SettingsMenu";
import type { UiScale } from "./uiScale";
import { TabBar, ThemeToggle, LanguagePicker, type MenuTab } from "./MenuChrome";
import { footerLink } from "./menuStyles";
import RosaryTab from "./RosaryTab";
import PrayersTab from "./PrayersTab";
import MineTab from "./MineTab";
import SettingsTab from "./SettingsTab";

type Props = {
  onStart: (key: PrayerSetKey) => void;
  // Open a prayer on a given step (a hit of the search in the prayers' text).
  onStartAt: (key: PrayerSetKey, step: number) => void;
  resume: ResumeInfo;
  // The most recently prayed unfinished set, offered first.
  continueWith: { key: PrayerSetKey; name: string; color: string; step: number; total: number } | null;
  // Forget the unfinished prayer's place (the tile's ×).
  onDiscard: (key: PrayerSetKey) => void;
  onOpenPlans: () => void;
  planCount: number;
  // The starred prayers, in the order they were starred.
  favorites: readonly MenuKey[];
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  theme: Theme;
  onToggleTheme: () => void;
  // The prayer screen's preferences (the ⋯ settings' too), for the
  // Nastavení tab.
  settings: PrayerSettings;
  // The app's own text size (uiScale.ts), only here.
  uiScale: UiScale;
  onUiScale: (s: UiScale) => void;
  // The first-run welcome card, and closing it.
  showWelcome: boolean;
  onDismissWelcome: () => void;
  // After a rosary is finished: what is traditionally prayed next, offered at
  // the top of the Růženec tab until a prayer is opened or the card closed.
  afterRosary?: boolean;
  onDismissAfterRosary?: () => void;
};

// The start screen's four tabs (the bar at the bottom): the rosary and the
// chaplet; the other prayers with the search; the user's own, favourites and
// plans; the settings. Which one is open, and how far each was scrolled, are
// kept across the menu's unmounting (opening a prayer or the plans replaces
// it), so coming back lands where you left. The scroll is recorded on every
// scroll while the menu is mounted: when it unmounts, the listener is gone
// before the shorter page clamps the scroll to the top.
let menuTab: MenuTab = "rosary";
const menuScroll: Record<MenuTab, number> = { rosary: 0, prayers: 0, mine: 0, settings: 0 };

export default function MysteryMenu({ onStart, onStartAt, resume, continueWith, onDiscard, onOpenPlans, planCount, favorites, locale, onLocaleChange, theme, onToggleTheme, settings, uiScale, onUiScale, showWelcome, onDismissWelcome, afterRosary = false, onDismissAfterRosary }: Props) {
  // The Misál look's red star above the footer.
  const missal = settings.look === "missal";
  const t = STRINGS[locale];
  const [aboutOpen, setAboutOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [tab, setTab] = useState<MenuTab>(menuTab);
  const selectTab = (next: MenuTab) => {
    if (next === tab) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    menuTab = next;
    setTab(next);
  };

  // On a tab's first paint — back from a prayer, or switched to — scroll to
  // where it was left (the groups left open are open again, so the page is as
  // tall), then keep recording.
  useLayoutEffect(() => {
    window.scrollTo({ top: menuScroll[tab], behavior: "instant" });
    const record = () => { menuScroll[tab] = window.scrollY; };
    window.addEventListener("scroll", record, { passive: true });
    return () => window.removeEventListener("scroll", record);
  }, [tab]);


  return (
    <main style={{
      minHeight: "100vh",
      background: "var(--bg)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      fontFamily: "Arial, sans-serif",
      padding: "24px 24px calc(96px + env(safe-area-inset-bottom, 0px))",
      position: "relative",
    }}>
      {/* Light/dark and the language, in the top corners of every tab. */}
      <ThemeToggle theme={theme} onToggle={onToggleTheme} locale={locale} />
      <LanguagePicker locale={locale} onChange={onLocaleChange} />

      {tab === "rosary" && (
        <RosaryTab
          onStart={onStart}
          resume={resume}
          continueWith={continueWith}
          onDiscard={onDiscard}
          showWelcome={showWelcome}
          onDismissWelcome={onDismissWelcome}
          afterRosary={afterRosary}
          onDismissAfterRosary={onDismissAfterRosary}
          onOpenHelp={() => setHelpOpen(true)}
          theme={theme}
          locale={locale}
        />
      )}
      {tab === "prayers" && <PrayersTab onStart={onStart} onStartAt={onStartAt} resume={resume} theme={theme} locale={locale} />}
      {tab === "mine" && (
        <MineTab onStart={onStart} resume={resume} favorites={favorites} onOpenPlans={onOpenPlans} planCount={planCount} missal={missal} theme={theme} locale={locale} />
      )}
      {tab === "settings" && <SettingsTab settings={settings} uiScale={uiScale} onUiScale={onUiScale} locale={locale} />}

      {missal && <MissalArt name="stella" width={110} style={{ marginTop: 28 }} />}
      {/* Help and About under every tab, not only the rosary's. */}
      <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 4, color: "var(--text-muted)", fontSize: ui(13) }}>
        <button onClick={() => setHelpOpen(true)} style={footerLink}>{t.helpTitle}</button>
        <span aria-hidden="true">·</span>
        <button onClick={() => setAboutOpen(true)} style={footerLink}>{t.aboutTitle}</button>
      </div>

      <TabBar tab={tab} onChange={selectTab} locale={locale} />

      {aboutOpen && <AboutDialog locale={locale} onClose={() => setAboutOpen(false)} />}
      {helpOpen && <HelpDialog locale={locale} onClose={() => setHelpOpen(false)} />}
    </main>
  );
}
