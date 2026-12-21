// @vitest-environment jsdom
// The prayer texts load as chunks of their own (translations.ts). One that
// fails to load (no signal when the app is reopened) must not leave the card
// empty for good: the card says so, and the load is tried again.
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { STRINGS } from "./i18n";

let failNext = true;
vi.mock("./prayers.la", async (importOriginal) => {
  if (failNext) { failNext = false; throw new Error("offline"); }
  return importOriginal();
});

afterEach(cleanup);

it("says the text could not be loaded, then shows it once a retry succeeds", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const { default: PrayerCard } = await import("./PrayerCard");
  const { PRAYER_TYPES } = await import("./prayers");
  render(
    <PrayerCard
      currentPrayer={{ type: PRAYER_TYPES.OUR_FATHER, label: "Pater Noster" }}
      accentColor="#b22222" currentStep={0} totalSteps={1} onClick={() => {}}
      locale="en" language="latin" fontSizeClamp="20px" theme="light"
    />,
  );
  expect(await screen.findByText(STRINGS.en.textNotLoaded)).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
  expect(await screen.findByText(/Pater noster, qui es in cælis/)).toBeTruthy();
  expect(screen.queryByText(STRINGS.en.textNotLoaded)).toBeNull();
  vi.useRealTimers();
});
