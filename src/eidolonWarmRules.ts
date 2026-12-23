// EIDOLON-SMOOTH (docs/notes/eidolon-smooth.md): the pictures an Eidolon's call draws from, named ahead, so the page can fetch and decode
// them while the heroes are still being placed. Before, the staged sheets were only fetched, and only when the horn was already full at
// the fight's start: a horn that filled in the fight called with nothing ready (the ground's sigil, cracks and scorch were then left out
// of the call altogether), and every sheet was decoded on the frame it first showed, in the middle of the strike. Pure: the tests read it;
// `eidolonCall.ts` (`warm`) carries it out.
import { RING, STRIKE_FX } from './eidolonFx';
import { glowUrl, STAGED, stageUrl, type StageSheet } from './eidolonStage';
import { EPIC_GROUND, EPIC_SHEETS, EPIC_USES, epicGlowUrl, epicUrl, isEpic, motionStrips, motionUrl } from './eidolonEpicRules';

/** Where a strike's strip is kept (the shared impact ring is a PNG, the rest WebP). */
export const fxUrl = (sheet: string): string => (sheet === RING.sheet ? `eidolons/fx/${sheet}.png` : `eidolons/fx/${sheet}.webp`);

/** The sheets of an Eidolon's call that the page lays as its own pieces (the painted strike's strips, the impact ring, and the staged
 *  show's standing sheets with their glows), each once. An Eidolon the game does not know gives none. */
export function pageSheets(id: string): string[] {
  const look = STRIKE_FX[id];
  if (!look && !isEpic(id)) return [];
  // (Duchess never had a painted strike of the old kind: her call is the new kind alone)
  const urls = look ? [look.pillar, look.burst, look.extra, look.after].map((s) => fxUrl(s.sheet)) : [];
  if (look) urls.push(fxUrl(RING.sheet));
  // (EIDOLON-EPIC: a new call's effect sheets, and their glows)
  if (isEpic(id)) {
    for (const sh of (EPIC_USES[id] ?? []).map((n) => EPIC_SHEETS[n])) {
      urls.push(epicUrl(sh));
      if ('lit' in sh && sh.lit) urls.push(epicGlowUrl(sh));
    }
    // (and the owner's painted motion strips the creature performs from)
    for (const st of motionStrips(id)) urls.push(motionUrl(st));
  }
  const st = STAGED[id];
  if (st) for (const sh of [st.pillar, st.explosion, st.fire, st.smoke, st.embers]) {
    urls.push(stageUrl(sh));
    if (sh.lit) urls.push(glowUrl(sh));
  }
  return [...new Set(urls)];
}

/** The sheets laid on the board's own ground (the sigil, the cracks and the scorch), which the board's renderer loads. */
export function groundSheets(id: string): StageSheet[] {
  const st = STAGED[id];
  // (EIDOLON-EPIC: a new call lays only its ground's scorch, perhaps another's: Aurelan's smoulders as Askel's does)
  if (isEpic(id)) {
    const g = EPIC_GROUND[id];
    return g ? [g] : [];
  }
  return st ? [st.sigil, st.scorch, st.cracks] : [];
}

/** Whether the warming is still to do for this Eidolon: once for each, and again only when another is chosen. */
export const warmDue = (chosen: string | null | undefined, warmed: string | null): chosen is string => !!chosen && chosen !== warmed;

/** EIDOLON-HORN (docs/notes/eidolon-horn.md): the horn's fan may call any bound Eidolon, so the warming is kept per Eidolon: due once for
 *  each, however many have been warmed before it. */
export const warmDueOf = (id: string | null | undefined, warmed: ReadonlySet<string>): id is string => !!id && !warmed.has(id);

/** EIDOLON-HORN: what is fetched for every bound Eidolon as a board is first seen, cheaply: its portrait on the fan's node (small). The
 *  chosen one is warmed in full as before; the rest of a node's sheets the moment the fan opens. */
export const nodeSheet = (id: string): string => `eidolons/${id}-card.webp`;
