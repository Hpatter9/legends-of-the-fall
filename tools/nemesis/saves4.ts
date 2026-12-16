// Saves for the Nemesis War's phase 4 screenshots (`tools/nemesis/shots4.mjs`, docs/samples/nemesis-4/): phase 3's Dark Council, with the
// War's memory of duels: the News tells of a duel won, one lost and one run out of time, and the Fallen of a nemesis slain in single combat.
// An Undead run on Hask's wave (5): Hask is Vengeful against Natsu, so he calls Natsu out by name. And the same wave with Hask Vain and no
// score to settle with the squad, so he calls out any champion (an open challenge).

import { meta as base, run as baseRun } from './saves3';
import { decorate } from '../../src/sim/revenge';
import { FATE_MEETINGS, snapOf, type NewsKind } from '../../src/sim/nemesis';
import type { Run } from '../../src/sim/run';
import { TUTORIALS } from '../../src/tutorialRules';

/** NEMESIS-DEPTH: a nemesis met fewer than `FATE_MEETINGS` times never challenges (fate spares it), and phase 3's Hask had been met once,
 *  so these saves opened no duel after that rule came (DUEL-SHOTS-FIX, docs/notes/duel-shots-fix.md): the challenger has met the squad
 *  that many times here, as a player's nemesis has by the time it calls a champion out. */
function oldFoe(r: Run): Run {
  for (const s of r.nemesis?.members ?? []) s.met = Math.max(s.met ?? 0, FATE_MEETINGS);
  return r;
}

/** DUEL-SHOTS-FIX: every unlock tutorial seen (`Meta.tutorials`), as by a player this far into the War, so no tutorial's card holds the
 *  wave (the trait perks' card on the deploy screen held the duel's challenge back). */
export const seenTutorials = (): string[] => TUTORIALS.map((t) => t.id);

export function meta() {
  const m = base();
  const war = m.war!;
  const news: [number, NewsKind, string][] = [
    [49, 'duel', 'Gash the Gutter falls in single combat to Kwame'],
    [49, 'duel', 'Throg, Ravi’s Bane bests Ravi in single combat'],
    [48, 'duel', 'Sister Ash outlasts Aiko in single combat, and slips away'],
  ];
  war.news = [...news.map(([turn, kind, text]) => ({ turn, kind, text })), ...war.news].slice(0, 40);
  war.fallen.unshift({ id: 90, name: 'Gash', epithet: 'the Gutter', base: 'orcGrunt', army: 'orcs', rank: 'captain', might: 4, by: 'knight', how: 'duel', tier: 1, turn: 49 });
  return m;
}

/** Hask's wave, as phase 3's: he is Vengeful against Natsu (the Archer), so he challenges Natsu by name. */
export const run = (stage = 5) => oldFoe(baseRun(stage));

/** Hask's wave with Hask Vain, Vengeful against nobody and dreading a hero not in the squad: an open challenge. */
export function openRun(stage = 5) {
  const m = meta();
  const hask = m.war!.members.find((n) => n.id === 6)!;
  delete hask.vengeful;
  hask.weak = ['dread:samurai', 'vain'];
  delete m.grudges;
  const r = baseRun(stage);
  r.nemesis = { members: [decorate(m, snapOf(hask), hask)], waves: { [String(stage)]: [6] } };
  return oldFoe(r);
}
