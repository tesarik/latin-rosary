import { MissalArt } from "./MissalArt";
import { FAVORITES_COLOR, FAVORITES_ICON, type MenuKey } from "./menu";
import { STRINGS, type Locale } from "./i18n";
import type { PrayerSetKey } from "./navigation";
import type { Theme } from "./theme";
import type { ResumeInfo } from "./ResumeLine";
import { PLAN_COLOR } from "./plans";
import { CAPTION, CARD, nameFont } from "./fonts";
import { iconBg, ink } from "./look";
import { CollapsiblePrayers, GroupIcon, PrayerSetButton, TabTitle } from "./MenuParts";
import { COLUMN, seasonMarks } from "./menuStyles";

type Props = {
  onStart: (key: PrayerSetKey) => void;
  resume: ResumeInfo;
  // The starred prayers, in the order they were starred.
  favorites: readonly MenuKey[];
  onOpenPlans: () => void;
  planCount: number;
  missal: boolean;
  theme: Theme;
  locale: Locale;
};

// The start screen's Moje tab: the starred prayers and the prayer plans.
export default function MineTab({ onStart, resume, favorites, onOpenPlans, planCount, missal, theme, locale }: Props) {
  const t = STRINGS[locale];
  const { badges: seasonBadges, notes: angelusNote } = seasonMarks(locale, new Date());
  return (<>
      <TabTitle>{t.myPrayersHeading}</TabTitle>
      <div style={COLUMN}>
        {missal && <MissalArt name="maria" style={{ padding: "0 var(--card-px)", marginBottom: 6 }} />}

          {/* The prayers starred in the prayer header, open from the start;
            each is also in its own group below. */}
        {/* With none starred, the same card's header, saying how to star one,
            so the hint sits in the list like every other entry. */}
        {favorites.length === 0 && (
          <div style={{ ...CARD, display: "flex", alignItems: "center", gap: 12, padding: "12px var(--card-px)" }}>
            <div style={{
              width: "var(--icon-box)", height: 40, borderRadius: 12, background: iconBg(ink(FAVORITES_COLOR)),
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}>
              <GroupIcon name={FAVORITES_ICON} color={ink(FAVORITES_COLOR)} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...nameFont(23), fontWeight: 600, lineHeight: 1.15, color: "var(--text-strong)" }}>
                {t.favoritesHeading}
              </div>
              <div style={{ ...CAPTION, marginTop: 2 }}>{t.favoritesEmpty}</div>
            </div>
          </div>
        )}
        {favorites.length > 0 && (
          <CollapsiblePrayers
            title={t.favoritesHeading}
            subtitle={t.favoritesSubtitle}
            icon={FAVORITES_ICON}
            color={FAVORITES_COLOR}
            sections={[{ keys: favorites }]}
            onStart={onStart}
            resume={resume}
            badges={seasonBadges}
            notes={angelusNote}
            startOpen
            theme={theme}
            locale={locale}
          />
        )}

        <PrayerSetButton
          name={t.plansTitle}
          subtitle={planCount > 0 ? t.plansCount(planCount) : t.plansTileHint}
          color={PLAN_COLOR}
          ariaLabel={t.plansOpenAria}
          icon="plan"
          onClick={onOpenPlans}
        />


      </div>
  </>);
}
