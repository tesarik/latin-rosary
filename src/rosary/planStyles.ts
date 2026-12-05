import type React from "react";
import { ui } from "./fonts";
import { ink } from "./look";
import { PLAN_COLOR } from "./plans";

// Styles shared by the plan editor and its own-prayer form.

export const addButton = (): React.CSSProperties => ({
  flex: 1,
  padding: "14px 12px",
  borderRadius: 14,
  border: "1.5px dashed var(--border-strong)",
  background: "transparent",
  color: ink(PLAN_COLOR),
  fontFamily: "Arial, sans-serif",
  fontSize: ui(15),
  fontWeight: 600,
  cursor: "pointer",
});

export const fieldStyle: React.CSSProperties = {
  width: "100%",
  padding: "11px 12px",
  borderRadius: 10,
  border: "1px solid var(--border-strong)",
  background: "var(--surface)",
  color: "var(--text-strong)",
  fontFamily: "Arial, sans-serif",
  fontSize: ui(15),
};
