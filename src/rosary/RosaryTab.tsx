import { MYSTERIES, type MysteryKey } from "./prayers";
import { CHAPLETS, FULL_ROSARY } from "./sets";
import type { MenuKey } from "./menu";
import { formToOpen, loadFormFull } from "./forms";
import { STRINGS, type Locale } from "./i18n";
import type { PrayerSetKey } from "./navigation";
import type { Theme } from "./theme";
import { mysteriesOfDay } from "./liturgy";
import ResumeLine, { type ResumeInfo } from "./ResumeLine";
import { CAPTION, CARD, nameFont, ui } from "./fonts";
import { Badge, CompactSetButton, PrayerRows, PrayerSetButton } from "./MenuParts";
import { COLUMN, footerLink, sectionHeading } from "./menuStyles";

// What is traditionally prayed after the rosary, offered once it is finished:
// the Litany of Loreto, the prayer to St. Joseph (Leo XIII prescribed it after
// the rosary in October) and St. Michael's.
const AFTER_ROSARY: readonly MenuKey[] = ["loreto", "ad_te_ioseph", "sancte_michael"];

// The welcome card's text with the header's language switch ("La | Cz",
// "La | En") drawn as a small chip, as it looks in the header.
function withKeys(text: string): React.ReactNode {
  const m = /La \| (Cz|En)/.exec(text);
  if (!m) return text;
  return (<>
    {text.slice(0, m.index)}
    <span style={{
      display: "inline-block", padding: "0 6px", borderRadius: 6, border: "1px solid var(--border-strong)",
      fontSize: ui(12), fontWeight: 700, lineHeight: "18px", color: "var(--text-strong)", whiteSpace: "nowrap",
    }}>{m[0]}</span>
    {text.slice(m.index + m[0].length)}
  </>);
}


type Props = {
  onStart: (key: PrayerSetKey) => void;
  resume: ResumeInfo;
  // The most recently prayed unfinished set, offered first.
  continueWith: { key: PrayerSetKey; name: string; color: string; step: number; total: number } | null;
  // Forget the unfinished prayer's place (the tile's ×).
  onDiscard: (key: PrayerSetKey) => void;
  // The first-run welcome card, and closing it.
  showWelcome: boolean;
  onDismissWelcome: () => void;
  // After a rosary is finished: what is traditionally prayed next.
  afterRosary: boolean;
  onDismissAfterRosary?: () => void;
  onOpenHelp: () => void;
  theme: Theme;
  locale: Locale;
};

// The start screen's Růženec tab: the heart and the app's name, the cards of
// the moment (Deo grátias after a rosary, the welcome, the unfinished prayer),
// then the mystery sets — today's first and larger — the Marian psalter and
// the Chaplet of Divine Mercy.
export default function RosaryTab({ onStart, resume, continueWith, onDiscard, showWelcome, onDismissWelcome, afterRosary, onDismissAfterRosary, onOpenHelp, theme, locale }: Props) {
  const t = STRINGS[locale];
  // Today's mysteries lead, larger; the other two sit side by side under them.
  const todaysMysteries = mysteriesOfDay(new Date());
  const otherMysteries = (Object.keys(MYSTERIES) as MysteryKey[]).filter((k) => k !== todaysMysteries);
  const chaplet = formToOpen("chaplet", loadFormFull("chaplet"), Object.keys(resume));
  const chapletEntry = CHAPLETS[chaplet];
  return (<>

      {/* The Immaculate Heart, cut out of the app icon's blue field (192 px, sharp at 2× density). */}
      <img
        src={`${import.meta.env.BASE_URL}heart-192.webp?v=${__ICON_VERSION__}`}
        alt=""
        aria-hidden="true"
        width={88}
        height={88}
        style={{ marginBottom: 16 }}
      />

      <h1 style={{
        ...nameFont(40),
        fontWeight: 600,
        lineHeight: 1.1,
        color: "var(--text-strong)",
        marginBottom: 2,
      }}>
        {t.appTitle}
      </h1>
      <div style={{ ...CAPTION, fontSize: "calc(var(--caption-size) * 1.3)", marginBottom: 16 }}>
        {t.appSubtitle}
      </div>

      <div style={COLUMN}>
        {/* The last unfinished prayer, one tap away — otherwise it may sit
            inside a collapsed group (a litany) or in the plans screen. Its own
            row further down still shows its place too. */}
        {/* Just finished a rosary: Deo grátias, and what follows it — the
            Litany of Loreto, the prayer to St. Joseph, St. Michael. */}
        {afterRosary && (
          <section aria-labelledby="after-title" style={{ ...CARD, overflow: "hidden", padding: "4px 0 4px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "10px var(--card-px) 6px" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 id="after-title" style={{ ...nameFont(22), fontWeight: 600, margin: 0, lineHeight: 1.15, color: "var(--text-strong)" }}>Deo grátias</h2>
                <div style={{ ...CAPTION, marginTop: 2 }}>{t.afterRosarySubtitle}</div>
              </div>
              <button
                onClick={onDismissAfterRosary}
                aria-label={t.afterRosaryClose}
                title={t.afterRosaryClose}
                style={{ width: 40, height: 40, marginRight: -8, border: "none", borderRadius: 10, padding: 0, background: "transparent", color: "var(--text-muted)", fontSize: ui(24), lineHeight: 1, cursor: "pointer" }}
              >×</button>
            </div>
            <PrayerRows sections={[{ keys: AFTER_ROSARY }]} onStart={onStart} resume={resume} indent="var(--card-px)" theme={theme} locale={locale} />
          </section>
        )}
        {/* First launch: what the app offers and where, in three lines,
            until closed or a prayer is opened. */}
        {showWelcome && !continueWith && (
          <section aria-labelledby="welcome-title" style={{ ...CARD, padding: "16px var(--card-px) 10px" }}>
            <h2 id="welcome-title" style={{ ...nameFont(24), fontWeight: 600, margin: 0, lineHeight: 1.15, color: "var(--text-strong)" }}>{t.welcomeTitle}</h2>
            <div style={{ ...CAPTION, marginTop: 2 }}>{t.welcomeSubtitle}</div>
            {/* Three numbered points: a short lead, the detail under it. */}
            <ol style={{ listStyle: "none", margin: "14px 0 0", padding: 0, display: "flex", flexDirection: "column", gap: 12 }}>
              {t.welcomePoints.map(([lead, text], i) => (
                <li key={lead} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span aria-hidden="true" style={{
                    flexShrink: 0, width: 26, height: 26, marginTop: 1, borderRadius: "50%",
                    border: "1.5px solid var(--rubric)", color: "var(--rubric)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    ...nameFont(15), fontWeight: 600,
                  }}>{i + 1}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: "Arial, sans-serif", fontSize: ui(15), fontWeight: 700, lineHeight: 1.3, color: "var(--text-strong)" }}>{lead}</div>
                    <div style={{ fontFamily: "Arial, sans-serif", fontSize: ui(14), lineHeight: 1.45, color: "var(--text-soft)", marginTop: 2 }}>{withKeys(text)}</div>
                  </div>
                </li>
              ))}
            </ol>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 14, paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
              <button onClick={onOpenHelp} style={{ ...footerLink, paddingLeft: 0 }}>{t.welcomeMore}</button>
              <button
                onClick={onDismissWelcome}
                style={{
                  minHeight: 40, padding: "0 20px", borderRadius: 10, cursor: "pointer",
                  border: "none", background: "var(--rubric)",
                  color: "var(--surface)", fontWeight: 700, fontSize: ui(14), fontFamily: "Arial, sans-serif",
                }}
              >{t.welcomeDismiss}</button>
            </div>
          </section>
        )}
        {continueWith && (
          <>
            <h2 style={{ ...sectionHeading, margin: "4px var(--heading-indent) 0" }}>{t.continueHeading}</h2>
            {/* The × sits beside the tile's button, not in it (a button
                can't hold another); the button keeps room for it. */}
            <div style={{ position: "relative" }}>
              <PrayerSetButton
                name={continueWith.name}
                resume={<ResumeLine info={continueWith} color={continueWith.color} theme={theme} locale={locale} />}
                color={continueWith.color}
                ariaLabel={`${continueWith.name}, ${t.resumeAt(continueWith.step, continueWith.total)}`}
                icon="continue"
                padRight={52}
                onClick={() => onStart(continueWith.key)}
              />
              <button
                onClick={() => onDiscard(continueWith.key)}
                aria-label={t.discardAria(continueWith.name)}
                title={t.discardAria(continueWith.name)}
                style={{
                  position: "absolute", top: "50%", right: 8, transform: "translateY(-50%)",
                  width: 40, height: 40, border: "none", borderRadius: 10, padding: 0,
                  background: "transparent", color: "var(--text-muted)",
                  fontSize: ui(24), lineHeight: 1, cursor: "pointer",
                }}
              >
                ×
              </button>
            </div>
          </>
        )}
        {/* The rosary under its own heading, so the unfinished prayer or the
            welcome above it doesn't run into it (in the missal, whose entries
            run rule to rule, they would read as one list). */}
        {(continueWith || showWelcome || afterRosary) && (
          <h2 style={{ ...sectionHeading, margin: "12px var(--heading-indent) 0" }}>{t.rosaryHeading}</h2>
        )}
        {(() => {
          const val = MYSTERIES[todaysMysteries];
          return (
            <PrayerSetButton
              name={val.name}
              subtitle={val.nameTr[locale]}
              badge={<Badge label={t.todayBadge} color={val.color} theme={theme} />}
              color={val.color}
              ariaLabel={`${t.startRosaryAria(val.nameTr[locale])}, ${t.todayBadge}`}
              icon="rosary"
              image={todaysMysteries}
              hero
              resume={<ResumeLine info={resume[todaysMysteries]} color={val.color} theme={theme} locale={locale} />}
              onClick={() => onStart(todaysMysteries)}
            />
          );
        })()}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {otherMysteries.map((key) => {
            const val = MYSTERIES[key];
            return (
              <CompactSetButton
                key={key}
                name={val.name}
                subtitle={val.nameTr[locale]}
                image={key}
                color={val.color}
                ariaLabel={t.startRosaryAria(val.nameTr[locale])}
                resume={<ResumeLine info={resume[key]} color={val.color} theme={theme} locale={locale} />}
                onClick={() => onStart(key)}
              />
            );
          })}
        </div>

        {/* All fifteen decades in one prayer, the Marian psalter. */}
        <PrayerSetButton
          name={FULL_ROSARY.psalterium.name}
          subtitle={FULL_ROSARY.psalterium.nameTr[locale]}
          color={FULL_ROSARY.psalterium.color}
          ariaLabel={t.startPrayerAria(FULL_ROSARY.psalterium.nameTr[locale])}
          icon="rosary"
          image="psalterium"
          hero
          resume={<ResumeLine info={resume.psalterium} color={FULL_ROSARY.psalterium.color} theme={theme} locale={locale} />}
          onClick={() => onStart("psalterium")}
        />

        <PrayerSetButton
          name={chapletEntry.name}
          subtitle={chapletEntry.nameTr[locale]}
          color={chapletEntry.color}
          ariaLabel={t.startPrayerAria(chapletEntry.nameTr[locale])}
          icon="rosary"
          image="misericordia"
          resume={<ResumeLine info={resume[chaplet]} color={chapletEntry.color} theme={theme} locale={locale} />}
          onClick={() => onStart(chaplet)}
        />
      </div>
  </>);
}
