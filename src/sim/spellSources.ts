// Where the king's spells come from, now that crowns no longer buy them: the everyday ones are taught by the Mage Tower as
// it rises, the grand ones are earned by a milestone of the game (an army cleared, a wave of the Last Stand), and any spell
// not yet known can turn up as a scroll in a gold or Mythic chest, so an unlucky or slow player still has a way in.
// `grantSpells` is called when a save loads, after a fight settles and when a build stands, and teaches every spell whose
// source is met (a save that already owns one keeps it). Pure rules: no Pixi, no DOM.

import { armyCleared } from './armies';
import type { Meta } from './meta';
import { mixSeed, Rng } from './rng';
import { SCHOOLS, schoolsOfSpell, STARTING_SCHOOLS } from './schools';
import { SPELL_IDS, SPELLS, STARTER_SPELLS, type SpellId } from './spells';

/** KING-FIRST 1: the Mage Tower level each place in a starting school's ten needs (the first two, 0, are its king's own: `KINGS_OWN`; the
 *  tower's seven levels open the rest, a row at a time: docs/design/king-first.md section 3). The king's level joins the gate in phase 3. */
export const TOWER_ROW: readonly number[] = [0, 0, 1, 1, 2, 3, 4, 5, 6, 7];
/** The other five schools' spells keep the levels they had until their kings are earned (phase 5). */
const OLD_TOWER: Readonly<Partial<Record<SpellId, number>>> = {
  hex: 2, chain: 2, blink: 2, poison: 3, frost: 3, renewal: 4,
  icewall: 1, gale: 1, snare: 1, shatter: 2, foresight: 2, bonewall: 2, thunderclap: 3, mirage: 3, drain: 3, charm: 4, raisedead: 4,
};
/** The Mage Tower level that teaches each spell. */
export const TOWER_SPELLS: Readonly<Partial<Record<SpellId, number>>> = {
  ...OLD_TOWER,
  ...Object.fromEntries(STARTING_SCHOOLS.flatMap((k) => SCHOOLS[k].spells.map((id, i) => [id, TOWER_ROW[i]] as const).filter(([id, lvl]) => lvl > 0 && !STARTER_SPELLS.includes(id)))),
};
/** KING-FIRST 1: a starting school's first two (its Basic and its Ward): its king knows them from the start (`fitSchool`), and no tower or
 *  milestone teaches them to anyone else. */
export const KINGS_OWN: ReadonlySet<SpellId> = new Set(STARTING_SCHOOLS.flatMap((k) => SCHOOLS[k].spells.slice(0, 2)).filter((id) => !STARTER_SPELLS.includes(id)));

export interface SpellMilestone {
  /** The end of the line "Earned when you …". */
  line: string;
  met(m: Meta): boolean;
  /** How far on it is, for the ones that count up. */
  meter?(m: Meta): { now: number; need: number };
}

// (the names are written out: this module is read while `meta.ts` loads, before the armies are)
const clearOf = (army: string, name: string): SpellMilestone => ({ line: `clear the ${name}`, met: (m) => armyCleared(m, army) });
/** The grand spells, each earned by the thing it suits. */
export const MILESTONE_SPELLS: Readonly<Partial<Record<SpellId, SpellMilestone>>> = {
  resurrect: clearOf('undead', 'Undead Legion'),
  wolves: clearOf('beasts', 'Beast Packs'),
  deepfreeze: clearOf('ogres', 'Ogre Clans'),
  // (KING-FIRST 1: Meteor Shower, Earthquake and Bulwark are taught by the tower now, in their schools' rows)
};

/** The chance a chest holds a spell scroll (one spell not yet known, picked from its own side stream); other chests hold none. */
export const SCROLL_CHANCE: Readonly<Record<string, number>> = { gold: 0.3, mythic: 0.6 };
/** The salt of a chest's scroll stream (mixed with the chest's own seed). */
export const SCROLL_SALT = 0x5c2011;

/** Whether the spell's own source (the tower or a milestone) has been met. Scrolls aside. */
export function sourceMet(m: Meta, id: SpellId): boolean {
  if (STARTER_SPELLS.includes(id)) return true;
  const lvl = TOWER_SPELLS[id];
  if (lvl !== undefined) return m.castle.mageTower >= lvl;
  return MILESTONE_SPELLS[id]?.met(m) ?? false;
}

/** Teach every spell whose source is met and that is not owned yet. Returns the spells learnt (in book order). */
export function grantSpells(m: Meta): SpellId[] {
  const learnt: SpellId[] = [];
  for (const id of SPELL_IDS) {
    if (m.spellbook.owned.includes(id) || !sourceMet(m, id)) continue;
    m.spellbook.owned.push(id);
    learnt.push(id);
  }
  return learnt;
}

/** The spell scroll a chest holds, or null: drawn from a side stream of its seed, among the spells this save does not know yet. */
export function rollScroll(m: Meta, seed: number, kind: string): SpellId | null {
  const chance = SCROLL_CHANCE[kind] ?? 0;
  if (!chance) return null;
  const rng = new Rng(mixSeed(seed, SCROLL_SALT));
  if (!rng.chance(chance)) return null;
  const unknown = SPELL_IDS.filter((id) => !m.spellbook.owned.includes(id));
  return unknown.length ? rng.pick(unknown) : null;
}

/** What the spellbook shows on a spell not yet known: where it comes from, a bar for one that counts up, and an order for the book (the tower's first, by level, then the milestones). */
export interface SpellLock {
  line: string;
  now: number;
  need: number;
  rank: number;
}
export function spellLock(m: Meta, id: SpellId): SpellLock | null {
  if (m.spellbook.owned.includes(id)) return null;
  const lvl = TOWER_SPELLS[id];
  if (lvl !== undefined) return { line: `Taught by the Mage Tower at level ${lvl}`, now: Math.min(lvl, m.castle.mageTower), need: lvl, rank: lvl };
  const ms = MILESTONE_SPELLS[id];
  if (ms) {
    const meter = ms.meter?.(m);
    return { line: `Earned when you ${ms.line}`, now: meter?.now ?? 0, need: meter?.need ?? 0, rank: 10 + SPELL_IDS.indexOf(id) };
  }
  if (KINGS_OWN.has(id)) return { line: `Known from the start to the ${schoolsOfSpell(id).map((s) => s.name).join(' or ')} king`, now: 0, need: 0, rank: 0 };
  return { line: 'Found as a scroll in gold chests', now: 0, need: 0, rank: 99 };
}

/** The words of a scroll's reveal line. */
export const scrollWords = (id: SpellId): string => `Spell scroll: ${SPELLS[id].name}`;

// every spell beyond the starting three has a source
for (const id of SPELL_IDS)
  if (!STARTER_SPELLS.includes(id) && TOWER_SPELLS[id] === undefined && !MILESTONE_SPELLS[id] && !KINGS_OWN.has(id)) throw new Error(`The spell ${id} has no source`);
