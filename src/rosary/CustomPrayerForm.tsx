import { useState } from "react";
import { ui } from "./fonts";
import { ink } from "./look";
import { STRINGS, type Locale } from "./i18n";
import {
  MAX_CUSTOM_TEXT,
  MAX_CUSTOM_TITLE,
  PLAN_COLOR,
  type CustomPrayer,
} from "./plans";
import { addButton, fieldStyle } from "./planStyles";

// Write or edit a plan's own prayer: a title, its text, and an optional second
// version for the language button. Shown as plain text when prayed — never as
// markup — so anything typed (or received in a shared link) is safe.
export default function CustomPrayerForm({ initial, onSave, onCancel, locale }: {
  initial: Omit<CustomPrayer, "id"> & { id?: string };
  onSave: (form: Omit<CustomPrayer, "id"> & { id?: string }) => void;
  onCancel: () => void;
  locale: Locale;
}) {
  const t = STRINGS[locale];
  const [form, setForm] = useState(initial);
  const ready = form.title.trim() !== "" && form.text.trim() !== "";
  const label = (text: string) => (
    <span style={{ display: "block", margin: "0 0 4px", fontSize: ui(13), color: "var(--text-soft)" }}>{text}</span>
  );
  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--border-strong)",
      borderRadius: 14,
      padding: 14,
      display: "flex",
      flexDirection: "column",
      gap: 12,
      animation: "rolldown 0.22s ease",
    }}>
      <label>
        {label(t.planCustomTitle)}
        <input
          value={form.title}
          maxLength={MAX_CUSTOM_TITLE}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          style={fieldStyle}
        />
      </label>
      <label>
        {label(t.planCustomText)}
        <textarea
          value={form.text}
          maxLength={MAX_CUSTOM_TEXT}
          rows={6}
          onChange={(e) => setForm({ ...form, text: e.target.value })}
          style={{ ...fieldStyle, resize: "vertical", lineHeight: 1.45 }}
        />
      </label>
      <label>
        {label(t.planCustomTextTr)}
        <textarea
          value={form.textTr ?? ""}
          maxLength={MAX_CUSTOM_TEXT}
          rows={4}
          onChange={(e) => setForm({ ...form, textTr: e.target.value })}
          style={{ ...fieldStyle, resize: "vertical", lineHeight: 1.45 }}
        />
        <span style={{ display: "block", marginTop: 4, fontSize: ui(12), color: "var(--text-muted)" }}>{t.planCustomTextTrHint}</span>
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onCancel} style={{ ...addButton(), border: "1px solid var(--border-strong)", color: "var(--text-soft)" }}>
          {t.planCancel}
        </button>
        <button
          onClick={() => ready && onSave(form)}
          disabled={!ready}
          style={{
            ...addButton(),
            border: "none",
            background: ready ? ink(PLAN_COLOR) : "var(--border-strong)",
            color: "white",
            cursor: ready ? "pointer" : "default",
          }}
        >
          {initial.id ? t.planSave : t.planCustomAddToPlan}
        </button>
      </div>
    </div>
  );
}
