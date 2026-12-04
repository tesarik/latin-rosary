import { useState } from "react";
import type { TextHit } from "./textSearch";
import { MissalArt } from "./MissalArt";
import { menuEntry, type GroupIconName, type MenuSection } from "./menu";
import { STRINGS, type Locale } from "./i18n";
import type { PrayerSetKey } from "./navigation";
import { accentText, type Theme } from "./theme";
import ResumeLine, { type ResumeInfo } from "./ResumeLine";
import { PlanIcon } from "./PlansScreen";
import { STAR_PATH } from "./StarIcon";
import { CAPTION, CARD, RUBRIC_CAPS, SERIF, headingSize, nameFont, ui } from "./fonts";
import { currentLook, iconBg, ink } from "./look";
import { cardHover } from "./menuStyles";

// The start screen's building blocks, shared by its tabs: the collapsible
// groups of prayers and their rows, the set buttons, the pills and symbols.

// Small accent pill after a prayer's name: the mysteries prayed today, or the
// Marian antiphon of the season.
export function Badge({ label, color: raw, theme }: { label: string; color: string; theme: Theme }) {
  const color = ink(raw);
  // In the missal a pill is just a red word, as a rubric would be.
  const missal = currentLook() === "missal";
  return (
    <span style={{
      display: "inline-block",
      marginLeft: 8,
      padding: missal ? 0 : "2px 8px",
      borderRadius: 10,
      background: missal ? "transparent" : color + "1f",
      color: accentText(color, theme),
      fontFamily: "Arial, sans-serif",
      fontSize: ui(11),
      fontWeight: 700,
      letterSpacing: 0.4,
      textTransform: "uppercase",
      verticalAlign: "middle",
    }}>
      {label}
    </span>
  );
}

// The symbol in a group header, drawn in the group's colour on a 20×20 grid
// in the same thin-line style as the tiles' icons.

// The symbol in a group header, drawn in the group's colour on a 20×20 grid
// in the same thin-line style as the tiles' icons.
export function GroupIcon({ name, color }: { name: GroupIconName; color: string }) {
  const line = { stroke: color, strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  const shape = (() => {
    switch (name) {
      case "calendar":
        return <>
          <rect x="3" y="4.5" width="14" height="12.5" rx="2" {...line} />
          <line x1="3" y1="8.5" x2="17" y2="8.5" {...line} />
          <line x1="7" y1="2.5" x2="7" y2="6" {...line} />
          <line x1="13" y1="2.5" x2="13" y2="6" {...line} />
          <circle cx="10" cy="12.75" r="1.4" fill={color} />
        </>;
      case "sun":
        // The daily prayers: the sun, for morning and evening.
        return <>
          <circle cx="10" cy="10" r="3.6" {...line} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line key={deg} x1="10" y1="3" x2="10" y2="4.6" {...line} transform={`rotate(${deg} 10 10)`} />
          ))}
        </>;
      case "marian":
        // The Marian M.
        return <text x="10" y="16.5" textAnchor="middle" fontFamily="'EB Garamond', Georgia, serif" fontSize="20" fontWeight="600" fill={color}>M</text>;
      case "ihs":
        // The Holy Name's monogram, for the Mass.
        return <text x="10" y="14.8" textAnchor="middle" fontFamily="'EB Garamond', Georgia, serif" fontSize="13.5" fontWeight="600" letterSpacing="0" fill={color}>IHS</text>;
      case "monstrance":
        // A monstrance: the Host in its rays, on a stem.
        return <>
          <circle cx="10" cy="8" r="2.8" {...line} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line key={deg} x1="10" y1="2" x2="10" y2="3.6" {...line} transform={`rotate(${deg} 10 8)`} />
          ))}
          <line x1="10" y1="14" x2="10" y2="17.5" {...line} />
          <line x1="6.5" y1="17.5" x2="13.5" y2="17.5" {...line} />
        </>;
      case "list":
        return <>
          <circle cx="4" cy="6" r="1" fill={color} />
          <circle cx="4" cy="10" r="1" fill={color} />
          <circle cx="4" cy="14" r="1" fill={color} />
          <line x1="8" y1="6" x2="16" y2="6" {...line} />
          <line x1="8" y1="10" x2="16" y2="10" {...line} />
          <line x1="8" y1="14" x2="16" y2="14" {...line} />
        </>;
      case "cross":
        return <>
          <line x1="10" y1="2.5" x2="10" y2="17.5" {...line} />
          <line x1="5.5" y1="7" x2="14.5" y2="7" {...line} />
        </>;
      case "heart":
        return <path d="M10 16.5 C4 12.2 2.6 9 4.2 6.6 C5.9 4.2 8.6 4.8 10 7 C11.4 4.8 14.1 4.2 15.8 6.6 C17.4 9 16 12.2 10 16.5 Z" {...line} />;
      case "star":
        return <path d={STAR_PATH} {...line} />;
    }
  })();
  return <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">{shape}</svg>;
}

// A mystery set's or the chaplet's picture: one of the paintings in public/icons (rendered from
// art/menu-icons by scripts/render-menu-icons.py), 96 px drawn at 40.


// Groups left open, by title. Opening a prayer unmounts the menu, so a group's
// own state would reset; this keeps it open for the return, for the session.
// A group that starts open (the Favourites) is tracked by closing instead.
const openGroups = new Set<string>();
const closedGroups = new Set<string>();

// Collapsible group: a card whose header rolls down small links to prayers,
// section by section in menu.ts's order (a section's heading, if it has one,
// as a small caption). Tapping a link starts that set. Every row shows the
// Latin name with its name in the UI language as a muted subtitle — the same
// two-line shape the prayer-plan tile uses. The "in season" card is one too,
// closed like the rest until tapped.
export function CollapsiblePrayers({ title, subtitle, icon, color: rawAccent, sections, onStart, resume, badges = {}, notes = {}, startOpen = false, art, theme, locale }: {
  title: string;
  subtitle: string;
  icon: GroupIconName;
  color: string;
  sections: readonly MenuSection[];
  onStart: (key: PrayerSetKey) => void;
  resume: ResumeInfo;
  // Per-row pill after the name, and an extra muted line under it.
  badges?: Record<string, string>;
  notes?: Record<string, string>;
  // Open unless closed this session, rather than closed unless opened.
  startOpen?: boolean;
  // The engraving heading the open group in the Misál look (MissalArt.tsx).
  art?: string;
  theme: Theme;
  locale: Locale;
}) {
  const accent = ink(rawAccent);
  const missal = currentLook() === "missal";
  const keys = sections.flatMap((s) => s.keys);
  // A group holding an unfinished set starts open, so its place is visible; so
  // does one left open before a prayer was opened from it (openGroups).
  const [open, setOpen] = useState(() =>
    startOpen ? !closedGroups.has(title) : openGroups.has(title) || keys.some((k) => Object.hasOwn(resume, k)));
  const toggle = () => setOpen((o) => {
    if (o) { openGroups.delete(title); closedGroups.add(title); } else { openGroups.add(title); closedGroups.delete(title); }
    return !o;
  });

  return (
    <div style={{
      ...CARD,
      overflow: "hidden",
    }}>
      <button
        onClick={toggle}
        aria-expanded={open}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px var(--card-px)",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <div style={{
          width: "var(--icon-box)", height: 40, borderRadius: 12, background: iconBg(accent),
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <GroupIcon name={icon} color={accent} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...nameFont(23), fontWeight: 600, lineHeight: 1.15, color: "var(--text-strong)" }}>
            {title}
          </div>
          <div style={{ ...CAPTION, marginTop: 2 }}>
            {subtitle}
          </div>
        </div>
        <span aria-hidden="true" style={{
          fontSize: ui(14),
          color: "var(--text-muted)",
          transform: open ? "rotate(180deg)" : "none",
          transition: "transform 0.2s ease",
        }}>▾</span>
      </button>

      {open && (
        <div style={{ borderTop: "1px solid var(--border)", padding: "4px 0", animation: "rolldown 0.22s ease" }}>
          {missal && art && <MissalArt name={art} style={{ padding: "10px var(--card-px) 6px" }} />}
          <PrayerRows sections={sections} onStart={onStart} resume={resume} badges={badges} notes={notes} theme={theme} locale={locale} />
        </div>
      )}
    </div>
  );
}

// The rows of prayers, section by section (a section's heading, if it has one,
// as a small caption), a rule between two rows: the body of an open group, and
// the search's results.
// The search's hits in the prayers' text, under a heading of their own: each
// prayer's name, and the stretch of its text with the words found in bold;
// a tap opens it on the step the words are on.

// The rows of prayers, section by section (a section's heading, if it has one,
// as a small caption), a rule between two rows: the body of an open group, and
// the search's results.
// The search's hits in the prayers' text, under a heading of their own: each
// prayer's name, and the stretch of its text with the words found in bold;
// a tap opens it on the step the words are on.
export function TextHitRows({ hits, ruled, onStartAt, locale }: { hits: TextHit[]; ruled: boolean; onStartAt: (key: PrayerSetKey, step: number) => void; locale: Locale }) {
  const t = STRINGS[locale];
  return (
    <div>
      {ruled && <div aria-hidden="true" style={{ height: 1, background: "var(--divider)" }} />}
      <div style={{ ...RUBRIC_CAPS, padding: `${ruled ? 18 : 8}px var(--card-px) 4px`, fontSize: headingSize(15) }}>{t.searchInText}</div>
      {hits.map((hit, j) => {
        const val = menuEntry(hit.key);
        return (
          <div key={hit.key}>
            {j > 0 && <div aria-hidden="true" style={{ height: 1, background: "var(--divider)" }} />}
            <button
              onClick={() => onStartAt(hit.key, hit.step)}
              aria-label={t.startPrayerAria(val.nameTr[locale])}
              style={{
                width: "100%", display: "block", textAlign: "left",
                padding: "8px var(--card-px)", background: "transparent", border: "none", cursor: "pointer",
                fontFamily: "Arial, sans-serif", color: "var(--text)",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-hover)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <div style={{ ...nameFont(19), fontWeight: 500, color: "var(--text-strong)", lineHeight: 1.2 }}>{val.name}</div>
              <div lang={hit.tr ? locale : undefined} style={{ fontFamily: SERIF, fontSize: ui(16), lineHeight: 1.3, color: "var(--text-soft)", marginTop: 2 }}>
                {marked(hit.snippet, hit.marks)}
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
}

// A snippet with its marked stretches in bold (overlapping ones merged).

// A snippet with its marked stretches in bold (overlapping ones merged).
function marked(text: string, marks: [number, number][]): React.ReactNode {
  const merged: [number, number][] = [];
  for (const [a, b] of marks) {
    const last = merged.at(-1);
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }
  const out: React.ReactNode[] = [];
  let at = 0;
  merged.forEach(([a, b], i) => {
    if (a > at) out.push(text.slice(at, a));
    out.push(<b key={i} style={{ fontWeight: 700, color: "var(--text-strong)" }}>{text.slice(a, b)}</b>);
    at = b;
  });
  if (at < text.length) out.push(text.slice(at));
  return out;
}


export function PrayerRows({ sections, onStart, resume, badges = {}, notes = {}, indent, theme, locale }: {
  sections: readonly MenuSection[];
  // The rows' left padding: under a group's symbol, or flush in the search.
  indent?: string;
  onStart: (key: PrayerSetKey) => void;
  resume: ResumeInfo;
  badges?: Record<string, string>;
  notes?: Record<string, string>;
  theme: Theme;
  locale: Locale;
}) {
  // Under a group's header the rows line up with its title: past the
  // symbol's box (16 + box + 12), narrower in the missal (index.css).
  const pad = indent ?? "calc(var(--card-px) + 12px + var(--icon-box))";
  const t = STRINGS[locale];
  return (
    <>
      {sections.map((section, i) => (
        <div key={section.heading ?? i}>
          {/* A rule across the card between two sections, and room above a
              section's heading, so it reads as a new section rather than as
              the last row's caption. */}
          {i > 0 && <div aria-hidden="true" style={{ height: 1, background: "var(--divider)" }} />}
          {section.art && currentLook() === "missal" && (
            <MissalArt name={section.art} style={{ padding: "16px var(--card-px) 0" }} />
          )}
          {section.heading && (
            <div style={{
              ...RUBRIC_CAPS,
              padding: `${i > 0 ? 18 : 8}px var(--card-px) 4px ${pad}`,
              fontSize: headingSize(15),
            }}>{section.heading}</div>
          )}
          {section.keys.map((key, j) => { const val = menuEntry(key); return (
          <div key={key}>
          {/* A rule between two prayers, across the whole card. */}
          {j > 0 && <div aria-hidden="true" style={{ height: 1, background: "var(--divider)" }} />}
          <button
            onClick={() => onStart(key)}
            aria-label={t.startPrayerAria(val.nameTr[locale])}
            style={{
              width: "100%",
              display: "block",
              textAlign: "left",
              padding: `8px var(--card-px) 8px ${pad}`,
              background: "transparent",
              border: "none",
              cursor: "pointer",
              fontFamily: "Arial, sans-serif",
              fontSize: ui(16),
              color: "var(--text)",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
          >
            <div style={{ ...nameFont(19), fontWeight: 500, color: "var(--text-strong)", lineHeight: 1.2 }}>{val.name}{badges[key] && <Badge label={badges[key]} color={val.color} theme={theme} />}</div>
            <div style={{ ...CAPTION, marginTop: 1 }}>
              {val.nameTr[locale]}
            </div>
            {notes[key] && (
              <div style={{ fontSize: ui(12), color: "var(--text-muted)", marginTop: 2, fontStyle: "italic" }}>{notes[key]}</div>
            )}
            <ResumeLine info={resume[key]} color={val.color} theme={theme} locale={locale} />
          </button>
          </div>
          ); })}
        </div>
      ))}
    </>
  );
}



// Shared button used for both rosary mystery sets and the linear prayer block.
// The icon variant tells the rosary buttons apart from the linear ones at a
// glance — circle-with-cross for rosary, plain cross for linear prayers.
export function PrayerSetButton({ name, subtitle, badge, resume, color: rawColor, ariaLabel, icon, image, hero = false, padRight, onClick }: {
  name: string;
  subtitle?: string;
  badge?: React.ReactNode;
  resume?: React.ReactNode;
  color: string;
  ariaLabel: string;
  icon: "rosary" | "cross" | "plan" | "continue";
  // A painting from public/icons, drawn instead of the line icon.
  image?: string;
  // Today's mysteries: a larger painting and name, the first thing to tap.
  hero?: boolean;
  // Room kept on the right for a control laid over the tile (the ×).
  padRight?: number;
  onClick: () => void;
}) {
  const color = ink(rawColor);
  const box: React.CSSProperties = { ...CARD, transition: "all 0.2s ease" };
  const hover = cardHover(color);
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      style={{
        display: "flex",
        alignItems: "center",
        gap: hero ? 14 : 12,
        padding: hero ? "16px var(--card-px)" : "12px var(--card-px)",
        ...(padRight ? { paddingRight: padRight } : {}),
        cursor: "pointer",
        // The full width even when it sits in a wrapper (the unfinished
        // prayer's, beside its ×), so a short name doesn't narrow the card.
        ...box,
        width: "100%",
      }}
      {...hover}
    >
      {image ? <TileImage name={image} size={hero ? 64 : 40} /> : (
        <div style={{
          width: "var(--icon-box)",
          height: 40,
          borderRadius: 12,
          background: iconBg(color),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}>
          {icon === "plan" ? (
            <PlanIcon color={color} />
          ) : icon === "continue" ? (
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7 4.5 L15.5 10 L7 15.5 Z" fill={color} />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              {icon === "rosary" && (
                <circle cx="10" cy="10" r="8" fill="none" stroke={color} strokeWidth="1.5" />
              )}
              <line x1="10" y1={icon === "rosary" ? 5 : 3} x2="10" y2={icon === "rosary" ? 15 : 17} stroke={color} strokeWidth="1.5" strokeLinecap="round" />
              <line x1={icon === "rosary" ? 6 : 5} y1={icon === "rosary" ? 9 : 8} x2={icon === "rosary" ? 14 : 15} y2={icon === "rosary" ? 9 : 8} stroke={color} strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          )}
        </div>
      )}
      <div style={{ textAlign: "left", minWidth: 0 }}>
        {/* The hero's pill stands over its name, which needs the whole width. */}
        {hero && badge && <div style={{ marginLeft: -8, marginBottom: 4 }}>{badge}</div>}
        <div style={{ ...nameFont(hero ? 27 : 23), fontWeight: 600, lineHeight: 1.15, color: "var(--text-strong)" }}>
          {name}{!hero && badge}
        </div>
        {subtitle && (
          <div style={{ ...CAPTION, marginTop: 2 }}>
            {subtitle}
          </div>
        )}
        {resume}
      </div>
    </button>
  );
}

// One of the two other mystery sets, half the width under today's: the
// painting above the name, so the Latin name gets the tile's whole width.

// One of the two other mystery sets, half the width under today's: the
// painting above the name, so the Latin name gets the tile's whole width.
export function CompactSetButton({ name, subtitle, image, color, ariaLabel, resume, onClick }: {
  name: string;
  subtitle: string;
  image: string;
  color: string;
  ariaLabel: string;
  resume?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 8,
        minWidth: 0,
        padding: "12px var(--card-px)",
        textAlign: "left",
        cursor: "pointer",
        ...CARD,
        transition: "all 0.2s ease",
      }}
      {...cardHover(color)}
    >
      <TileImage name={image} />
      <div style={{ minWidth: 0, width: "100%" }}>
        <div style={{ ...nameFont(20), fontWeight: 600, color: "var(--text-strong)", lineHeight: 1.15 }}>{name}</div>
        <div style={{ ...CAPTION, marginTop: 2 }}>{subtitle}</div>
        {resume}
      </div>
    </button>
  );
}

// The bar at the foot of the start screen: one button per tab, the open one
// in the rubric red. Fixed to the bottom edge, clear of the phone's home bar.

// A mystery set's or the chaplet's picture: one of the paintings in public/icons (rendered from
// art/menu-icons by scripts/render-menu-icons.py), 96 px drawn at 40.
export function TileImage({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}icons/${name}.webp?v=${__ICON_VERSION__}`}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      style={{ display: "block", flexShrink: 0, borderRadius: size * 0.3, objectFit: "cover" }}
    />
  );
}






// A tab's title (the rosary's tab has the app's own instead).
export function TabTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 style={{ ...nameFont(32), fontWeight: 600, lineHeight: 1.1, color: "var(--text-strong)", margin: "4px 0 16px", alignSelf: "center" }}>
      {children}
    </h1>
  );
}
