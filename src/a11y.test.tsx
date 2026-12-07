// @vitest-environment jsdom
// Accessibility checks with axe-core on every screen and dialog: names on
// buttons and fields, valid ARIA, unique ids, landmarks and headings. jsdom
// lays nothing out, so axe cannot measure colour contrast here; that, and
// what a screen reader actually says, still need a real browser.
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import Rosary from "./Rosary";
import { STRINGS } from "./rosary/i18n";
import { preloadDeferred } from "./rosary/deferred";

const t = STRINGS.en;

// The violations on the page, as "rule: element" lines (empty when clean).
async function violations(): Promise<string[]> {
  const result = await axe.run(document.body, {
    rules: { "color-contrast": { enabled: false } },
  });
  return result.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 120)}`));
}

// The Settings tab, the plans and the dialogs load in chunks of their own.
beforeAll(() => preloadDeferred("now"));

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("ruzenec_locale", "en");
  localStorage.setItem("ruzenec_hint_seen", "1");
  Element.prototype.scrollTo = () => {};
  window.scrollTo = () => {};
});
afterEach(() => {
  cleanup();
  location.hash = "";
});

const tab = (name: string) => fireEvent.click(screen.getByRole("button", { name: new RegExp(name) }));

describe("accessibility", () => {
  for (const look of ["base", "paper", "missal"] as const) {
    it(`the start screen's tabs in the ${look} look`, async () => {
      localStorage.setItem("ruzenec_look", look);
      render(<Rosary />);
      for (const name of [t.tabRosary, t.tabPrayers, t.tabMine, t.settingsHeading]) {
        tab(name);
        expect(await violations(), name).toEqual([]);
      }
    });
  }

  it("the help and about dialogs", async () => {
    render(<Rosary />);
    fireEvent.click(screen.getByRole("button", { name: t.helpTitle }));
    expect(await violations(), "help").toEqual([]);
    fireEvent.click(screen.getAllByRole("button", { name: t.aboutClose })[0]!);
    fireEvent.click(screen.getByRole("button", { name: t.aboutTitle }));
    expect(await violations(), "about").toEqual([]);
  });

  it("the plans screen and the plan editor", async () => {
    render(<Rosary />);
    tab(t.tabMine);
    fireEvent.click(screen.getByRole("button", { name: t.plansOpenAria }));
    expect(await violations(), "plans").toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(t.planNew) }));
    expect(await violations(), "editor").toEqual([]);
  });

  for (const key of ["radostny", "psalterium", "misericordia", "loreto", "sanctorum", "brigit", "salve_regina"]) {
    it(`the prayer screen: ${key}`, async () => {
      location.hash = `#pray=${key}`;
      render(<Rosary />);
      expect(await violations(), "first step").toEqual([]);
      fireEvent.keyDown(document.body, { key: "ArrowRight" });
      expect(await violations(), "second step").toEqual([]);
    });
  }

  it("the prayer screen's ⋯ settings and the translation under the Latin", async () => {
    location.hash = "#pray=radostny";
    render(<Rosary />);
    fireEvent.click(screen.getByRole("button", { name: t.settingsAria }));
    expect(await violations(), "settings").toEqual([]);
    fireEvent.click(screen.getByRole("switch", { name: t.settingsInterlinear }));
    expect(await violations(), "interlinear").toEqual([]);
  });
});
