// A Roman numeral, as Latin prayer books number decades, stations and
// mysteries (1 → "I", 14 → "XIV"). Enough for the app's counts (up to 39).
export function roman(n: number): string {
  const tens = ["", "X", "XX", "XXX"][Math.floor(n / 10)] ?? "";
  const units = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][n % 10]!;
  return tens + units;
}
