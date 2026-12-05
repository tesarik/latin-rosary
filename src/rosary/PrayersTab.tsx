import { useMemo, useState } from "react";
import { searchTexts } from "./textSearch";
import { useLatin, useTranslation } from "./translations";
import { IN_SEASON_COLOR, IN_SEASON_ART, IN_SEASON_ICON, MENU_GROUPS, searchMenu } from "./menu";
import { STRINGS, type Locale } from "./i18n";
import type { PrayerSetKey } from "./navigation";
import type { Theme } from "./theme";
import type { ResumeInfo } from "./ResumeLine";
import { CARD, ui } from "./fonts";
import { CollapsiblePrayers, PrayerRows, TabTitle, TextHitRows } from "./MenuParts";
import { COLUMN, seasonMarks } from "./menuStyles";

// The search typed on the start screen, kept across the menu's unmounting:
// back from a prayer found by searching, the results are still there.
let menuQuery = "";

type Props = {
  onStart: (key: PrayerSetKey) => void;
  // Open a prayer on a given step (a hit of the search in the prayers' text).
  onStartAt: (key: PrayerSetKey, step: number) => void;
  resume: ResumeInfo;
  theme: Theme;
  locale: Locale;
};

// The start screen's Modlitby tab: the search (by name, then in the prayers'
// own words), the in-season card and one collapsible card per group.
export default function PrayersTab({ onStart, onStartAt, resume, theme, locale }: Props) {
  const t = STRINGS[locale];
  const { seasonal, badges: seasonBadges, notes: angelusNote } = seasonMarks(locale, new Date());
  const [query, setQueryState] = useState(menuQuery);
  const setQuery = (q: string) => { menuQuery = q; setQueryState(q); };
  const searching = query.trim() !== "";
  const found = searching ? searchMenu(query) : [];
  // The search in the prayers' own words, below the names found; the
  // translation joins in once its table has loaded.
  const latin = useLatin();
  const table = useTranslation(locale);
  const textHits = useMemo(
    () => (searching ? searchTexts(query, locale, { latin, table }, searchMenu(query)) : []),
    [searching, query, locale, latin, table],
  );
  return (<>
      <TabTitle>{t.tabPrayersTitle}</TabTitle>
      <div style={COLUMN}>

          {/* Search every listed prayer by its Latin or translated name; while
            there is a query, its results stand in for the cards below. */}
        <div role="search" style={{ position: "relative", marginBottom: "calc(8px - var(--card-gap))" /* keep it off the missal's first rule */ }}>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" style={{ stroke: "var(--text-muted)" }} strokeWidth="2" />
            <line x1="12.6" y1="12.6" x2="17" y2="17" style={{ stroke: "var(--text-muted)" }} strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") setQuery(""); }}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            style={{
              width: "100%",
              height: 48,
              padding: "0 44px 0 42px",
              border: "1px solid var(--border-strong)",
              borderRadius: 14,
              background: "var(--surface)",
              color: "var(--text-strong)",
              fontFamily: "Arial, sans-serif",
              fontSize: ui(16),
              outlineColor: "var(--text-muted)",
              WebkitAppearance: "none",
              appearance: "none",
            }}
          />
          {searching && (
            <button
              onClick={() => setQuery("")}
              aria-label={t.searchClear}
              title={t.searchClear}
              style={{
                position: "absolute", right: 4, top: 4, width: 40, height: 40,
                border: "none", background: "transparent", borderRadius: 10,
                color: "var(--text-muted)", fontSize: ui(20), lineHeight: 1, cursor: "pointer",
              }}
            >
              ×
            </button>
          )}
        </div>

        {searching && (
          <div aria-live="polite" style={{
            ...CARD,
            overflow: "hidden",
            padding: "4px 0",
          }}>
            {found.length > 0 && (
              <PrayerRows sections={[{ keys: found }]} onStart={onStart} resume={resume} badges={seasonBadges} notes={angelusNote} indent="var(--card-px)" theme={theme} locale={locale} />
            )}
            {textHits.length > 0 && (
              <TextHitRows hits={textHits} ruled={found.length > 0} onStartAt={onStartAt} locale={locale} />
            )}
            {found.length === 0 && textHits.length === 0 && (
              <div style={{ padding: "12px var(--card-px)", fontSize: ui(14), color: "var(--text-muted)" }}>{t.searchNoResults}</div>
            )}
          </div>
        )}

        {!searching && (<>

        {/* What the day calls for, above the groups and closed like them; each
            prayer is also in its own group further down, with the same pill. */}
        <CollapsiblePrayers
          title={t.inSeasonHeading}
          subtitle={t.inSeasonSubtitle}
          art={IN_SEASON_ART}
          icon={IN_SEASON_ICON}
          color={IN_SEASON_COLOR}
          sections={[{ keys: seasonal }]}
          onStart={onStart}
          resume={resume}
          theme={theme}
          locale={locale}
        />

        {MENU_GROUPS.map((g) => (
          <CollapsiblePrayers
            key={g.key}
            title={g.title}
            subtitle={g.subtitle[locale]}
            icon={g.icon}
            color={g.color}
            sections={g.sections}
            art={g.art}
            onStart={onStart}
            badges={seasonBadges}
            notes={angelusNote}
            resume={resume}
            theme={theme}
            locale={locale}
          />
        ))}
        </>)}

      </div>
  </>);
}
