// The camp's top bar, its pure rules (TOPBAR-FIT, docs/notes/topbar-fit.md): no DOM here, so the tests can read it.
/** A top-bar count, short from 100,000 up (TOPBAR-FIT): 99999 stays whole, 123456 is "123k", 1234567 is "1.2M", 12345678 "12M".
 *  FIX-LATE-GAME: a thousand million is "1B", not "1000M" (and so on: "T" for a million million), so the chip is never more than four
 *  characters wide however absurd the purse. */
export function chipNumber(n: number): string {
  if (n < 100_000) return String(n);
  if (n < 1_000_000) return `${Math.floor(n / 1000)}k`;
  const UNITS = ['M', 'B', 'T'];
  let v = n / 1_000_000;
  let u = 0;
  while (v >= 1000 && u < UNITS.length - 1) {
    v /= 1000;
    u++;
  }
  return v < 10 ? `${Math.floor(v * 10) / 10}${UNITS[u]}` : `${Math.floor(v)}${UNITS[u]}`;
}
