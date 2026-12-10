// COMBAT-HUD (docs/notes/combat-hud.md): the fight screen's fixed parts that a passing message (a toast, a quip's bubble) must not cover,
// and the lane under the top ones where a toast shows in a fight. The page only: it reads the DOM, never the battle.

/** HORN-CORNER (docs/notes/horn-corner.md): the War Horn in a fight, on the panel's top edge at the right (the board's bottom-right
 *  corner, its own since HUD-EVEN moved the tactic button to the upper right). */
export const HORN_CORNER = '#panel > .ehFight';

/** The fight's parts kept clear: the top bar, the spell row (orbs, Auto), the boss's bar, a twist's banner, the combo bar,
 *  the tactic button's plaque under the row at the right (HUD-EVEN), the Auto ultimates switch over it (ULT-MOVE), the War Horn over the
 *  hero rows, and the hero rows. */
export const FIGHT_HUD = ['#top', '#hudSpells', '#bossBar', '#twistBanner', '#comboBar', '#tacticBtn', '#ultDock', HORN_CORNER, '#fightHud'];

/** The boxes of those parts that show now (none hidden or empty). */
export function hudBoxes(sels: readonly string[] = FIGHT_HUD): DOMRect[] {
  const out: DOMRect[] = [];
  // (every match, not the first: a toast fading out of the lane and the next coming in are both there for a moment, BOSS-BAR)
  for (const sel of sels)
    for (const e of document.querySelectorAll<HTMLElement>(sel)) {
      if (e.hidden || e.closest('[hidden]')) continue;
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none') out.push(r);
    }
  return out;
}

/** Where a toast's lane starts in a fight: just under the lowest of the top parts (the top bar, the spells, the boss's, twist's and combo
 *  bars, the tactic button's plaque). Undefined outside a fight, where the toast keeps its lane under the top bar. */
export function fightToastTop(): number | undefined {
  if (document.body.dataset.phase !== 'fight') return undefined;
  const half = innerHeight / 2;
  const tops = hudBoxes(['#top', '#hudSpells', '#bossBar', '#twistBanner', '#comboBar', '#tacticBtn']).filter((r) => r.top < half);
  return tops.length ? Math.max(...tops.map((r) => r.bottom)) + 6 : undefined;
}

/** FIRST-FIVE (the release audit's finding 6): the heads of the pages a toast may show over, and what is in them: a title and its Back
 *  button. A toast's lane starts under the lowest of these showing in the top half of the screen (the War Council's title and Back, the
 *  deploy's Formation plate, a sub-page's header), so a toast never covers a title or a way out. */
// (WAR-TABLE-TOAST: the war table's own head, "The War Room · Armies", which a toast covered on the Armies page)
export const PAGE_HEADS = ['#top', '#tacticBtn', '#twistBanner', '#hmTop', '#party > header', '#hmSub > header', '#gacha > header', '#settings > header', '.qlHead', '.ecnGHead', '.wtHead'];

/** Where a toast may start, in CSS px from the top: under every page head showing in the top half, and (in a fight) under the fight's own
 *  top parts too. 0 when nothing is there. */
export function toastFloor(): number {
  const heads = hudBoxes(PAGE_HEADS).filter((r) => r.top < innerHeight / 2);
  const under = heads.length ? Math.max(...heads.map((r) => r.bottom)) + 6 : 0;
  return Math.max(under, fightToastTop() ?? 0);
}
