import { CAPTION, RUBRIC_CAPS, headingSize, nameFont, ui } from "./fonts";
import type { Locale } from "./i18n";
import {
  PLAN_ITEM_GROUPS,
  planItemName,
  planItemNameTr,
  type PlanItemKey,
} from "./plans";

// The prayer catalogue a plan may draw on: the ordinary prayers and the
// litanies, in the same two groups the start screen uses. The rosary and the
// linear devotions are deliberately absent (see plans.ts).
export default function PrayerPicker({ onPick, onClose, closeLabel, locale }: {
  onPick: (key: PlanItemKey) => void;
  onClose: () => void;
  closeLabel: string;
  locale: Locale;
}) {
  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--border-strong)",
      borderRadius: 14,
      overflow: "hidden",
      animation: "rolldown 0.22s ease",
    }}>
      <div style={{ maxHeight: "46vh", overflowY: "auto" }}>
        {PLAN_ITEM_GROUPS.map((group) => (
          <div key={group.title}>
            <div style={{
              ...RUBRIC_CAPS,
              padding: "10px 16px 6px",
              fontSize: headingSize(16),
              background: "var(--surface)",
              position: "sticky",
              top: 0,
            }}>
              {group.title}
            </div>
            {group.keys.map((key) => (
              <button
                key={key}
                onClick={() => onPick(key)}
                style={{
                  width: "100%",
                  display: "block",
                  textAlign: "left",
                  padding: "11px 16px",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  fontFamily: "Arial, sans-serif",
                  fontSize: ui(15),
                  color: "var(--text)",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--surface-hover)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
              >
                <div style={{ ...nameFont(18), fontWeight: 500, color: "var(--text-strong)" }}>{planItemName(key)}</div>
                <div style={{ ...CAPTION, marginTop: 1 }}>
                  {planItemNameTr(key, locale)}
                </div>
              </button>
            ))}
          </div>
        ))}
      </div>
      <button
        onClick={onClose}
        style={{
          width: "100%",
          padding: "11px 16px",
          borderTop: "1px solid var(--border)",
          background: "transparent",
          border: "none",
          color: "var(--text-muted)",
          fontFamily: "Arial, sans-serif",
          fontSize: ui(14),
          cursor: "pointer",
        }}
      >
        {closeLabel}
      </button>
    </div>
  );
}
