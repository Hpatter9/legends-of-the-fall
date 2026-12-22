// KING-FIRST 3 (docs/design/king-first.md section 5; docs/notes/king-first-3.md): the king's skill tree, Diablo 4 style. Each king (each school)
// has its own tree, spent from the crown's points (`kingPoints`, the level shared by every king, and an old save's refunded marks). A spell's
// nodes: Learn (one point; its king's first two are free), ranks 2 to 5 (a point each), its Enhancement (a point, from rank 2: its rider), and
// later its split (a choice of two, `s`, kept in the save already). Between them six passives of three ranks, opened by the points spent, and at
// the end one Key Passive of two. A spell can be learnt only when the king's level and the Mage Tower both reach its row. Three slots hold the
// spells the fight carries, all open from the start, swapped at will out of a fight.
//
// Pure rules: no Pixi, no DOM, no randomness. The page passes the week's key for the free respec (its clock), as it does elsewhere.

import type { Battle } from './battle';
import type { Meta } from './meta';
import { kingLevel, kingPoints } from './king';
import { SCHOOLS, schoolOf, type SchoolId } from './schools';
import { TOWER_ROW } from './spellSources';
import { noMods, SPELLS, TREE_RANK_MAX, type KingFx, type KingMods, type SpellId } from './spells';

/** The king level each place in a school's ten needs (with the Mage Tower's row, `TOWER_ROW`). */
export const KING_ROW: readonly number[] = [1, 1, 3, 5, 8, 11, 14, 18, 22, 26];
/** The slots a fight carries. */
export const KING_SLOTS = 3;
/** The places in a school whose spells its king knows from the start, free. */
export const FREE_PLACES = 2;

/** One spell's nodes: its rank (1 once learnt), its Enhancement, and (later) its split. */
export interface SpellNode {
  r: number;
  e?: true;
  s?: 'a' | 'b';
  /** KING-FIRST 9: the passive chosen for it (1 to 3), if any (`spellPassives.ts`). */
  p?: 1 | 2 | 3;
  /** FIX-PAID 2: an old save knew this spell before the tree, so it is learnt free: no point is owed for it, a reset keeps it and it cannot
   *  be given back (as the king's first two). */
  f?: true;
  /** FIX-PAID 2: its Enhancement came free with an old save's rank 3 (no point owed, kept through a reset). */
  fe?: true;
}
/** One king's tree. */
export interface KingTree {
  nodes: Partial<Record<SpellId, SpellNode>>;
  passives: Record<string, number>;
  key?: string;
  /** The three slots (spell ids, in cast order). */
  slots: SpellId[];
}

/* -------------------------------------------------------------- the passives */

type ModKind = 'harm' | 'ward' | 'cool' | 'basicCool' | 'basicMana' | 'start';
/** What one rank of each kind of passive adds. */
export const MOD_STEP: Readonly<Record<ModKind, number>> = { harm: 0.05, ward: 0.05, cool: 0.03, basicCool: 0.3, basicMana: 0.2, start: 0.5 };
export interface Passive {
  id: string;
  name: string;
  kind: ModKind;
  /** The points spent in the tree it needs. */
  need: number;
}
export interface KeyPassive {
  id: string;
  name: string;
  text: string;
  mods: Partial<KingMods>;
}
export const PASSIVE_RANKS = 3;
/** The points spent that open each pair of passives, and the Key Passive. */
export const PASSIVE_NEED: readonly number[] = [0, 0, 6, 6, 14, 14];
export const KEY_NEED = 24;

const passives = (school: string, names: readonly [string, ModKind][]): Passive[] => names.map(([name, kind], i) => ({ id: `${school}:${kind}`, name, kind, need: PASSIVE_NEED[i] }));
/** Each school's six passives (the three starting schools now; the others with their kings). */
export const PASSIVES: Readonly<Partial<Record<SchoolId, Passive[]>>> = {
  iron_stag: passives('iron_stag', [['Drillmaster', 'basicCool'], ['Quartermaster', 'basicMana'], ['Oathbound', 'cool'], ['Iron Will', 'ward'], ['Steel Edge', 'harm'], ['Muster', 'start']]),
  ash_empress: passives('ash_empress', [['Kindling', 'basicCool'], ['Bellows', 'basicMana'], ['Wildfire', 'harm'], ['Quick Flame', 'cool'], ['Warm Hearth', 'ward'], ['Banked Coals', 'start']]),
  sun_viper: passives('sun_viper', [['Glint', 'basicCool'], ['Shed Skin', 'basicMana'], ['Noon Light', 'ward'], ['Sidewinder', 'cool'], ['Twin Fangs', 'harm'], ['Dawn Chorus', 'start']]),
  // (KING-FIRST 5: the other five)
  frost_witch: passives('frost_witch', [['Sharp Frost', 'basicCool'], ['Meltwater', 'basicMana'], ['Hoarfrost', 'harm'], ['Long Night', 'cool'], ['Winter Coat', 'ward'], ['Cold Hearth', 'start']]),
  storm_corsair: passives('storm_corsair', [['Quick Fuse', 'basicCool'], ['Trade Wind', 'basicMana'], ['High Voltage', 'harm'], ['Fair Winds', 'cool'], ['Calm Waters', 'ward'], ['Charged Air', 'start']]),
  rose_duchess: passives('rose_duchess', [['Sharp Thorns', 'basicCool'], ['Nectar', 'basicMana'], ['Bitter Root', 'harm'], ['Quick Bloom', 'cool'], ['Rose Garden', 'ward'], ['Perfume', 'start']]),
  moon_oracle: passives('moon_oracle', [['Twinkle', 'basicCool'], ['Moonwell', 'basicMana'], ['Starfire', 'harm'], ['Waning Moon', 'cool'], ['Moonlight', 'ward'], ['Night Sky', 'start']]),
  gilded_necromancer: passives('gilded_necromancer', [['Rattle', 'basicCool'], ['Soul Tithe', 'basicMana'], ['Grave Chill', 'harm'], ['Restless', 'cool'], ['Gilded Bones', 'ward'], ['Old Debts', 'start']]),
};
/** Each school's two Key Passives (one of them may be taken). */
export const KEYS: Readonly<Partial<Record<SchoolId, KeyPassive[]>>> = {
  iron_stag: [
    { id: 'iron_stag:tempered', name: 'Steel Tempered', text: 'Every third spell you pay for costs no mana', mods: { thirdFree: true } },
    // (FIX-PAID: it said "shields and rallies"; a rally's share is fixed, as its card says, and the share reaches the shields alone)
    { id: 'iron_stag:oldGuard', name: 'The Old Guard Holds', text: 'Your shields are 20% stronger', mods: { ward: 0.2 } },
  ],
  ash_empress: [
    { id: 'ash_empress:pyre', name: 'Endless Pyre', text: 'Every third spell you pay for costs no mana', mods: { thirdFree: true } },
    { id: 'ash_empress:conflagration', name: 'Conflagration', text: 'Your fire strikes 20% harder', mods: { harm: 0.2 } },
  ],
  sun_viper: [
    { id: 'sun_viper:zenith', name: 'Zenith', text: 'Every third spell you pay for costs no mana', mods: { thirdFree: true } },
    { id: 'sun_viper:serpentSun', name: 'The Serpent Sun', text: 'Your heals and wards are 20% stronger', mods: { ward: 0.2 } },
  ],
  frost_witch: [
    { id: 'frost_witch:footnotes', name: 'Annotated Footnotes', text: 'Every third spell you pay for costs no mana', mods: { thirdFree: true } },
    { id: 'frost_witch:deepWinter', name: 'Deep Winter', text: 'Your frost strikes 20% harder', mods: { harm: 0.2 } },
  ],
  storm_corsair: [
    { id: 'storm_corsair:luckyCoin', name: 'Lucky Coin', text: 'Every third spell you pay for costs no mana', mods: { thirdFree: true } },
    { id: 'storm_corsair:maelstrom', name: 'Maelstrom', text: 'Your lightning strikes 20% harder', mods: { harm: 0.2 } },
  ],
  rose_duchess: [
    { id: 'rose_duchess:scheme', name: 'The Long Scheme', text: 'Every third spell you pay for costs no mana', mods: { thirdFree: true } },
    { id: 'rose_duchess:thornCrown', name: 'Crown of Thorns', text: 'Your thorns and poisons strike 20% harder', mods: { harm: 0.2 } },
  ],
  moon_oracle: [
    { id: 'moon_oracle:dreams', name: 'Written in Dreams', text: 'Every third spell you pay for costs no mana', mods: { thirdFree: true } },
    { id: 'moon_oracle:fullMoon', name: 'Full Moon', text: 'Your heals and wards are 20% stronger', mods: { ward: 0.2 } },
  ],
  gilded_necromancer: [
    { id: 'gilded_necromancer:toll', name: 'The Toll Collected', text: 'Every third spell you pay for costs no mana', mods: { thirdFree: true } },
    { id: 'gilded_necromancer:legion', name: 'Gilded Legion', text: 'Your dark magic strikes 20% harder', mods: { harm: 0.2 } },
  ],
};
/** Gilded Bones, the one ward passive that grows summons and not heals and shields. */
export const RISEN_PASSIVE = 'gilded_necromancer:ward';
/** What a passive's next rank does, in words. */
export function passiveWords(p: Passive): string {
  // (FIX-PAID 2: Gilded Bones has a line of its own: the Death school has no heal or shield for a ward share to grow; it grows what the
  // school raises instead: the wraiths, grave warriors and champions of Raise Dead, Army of the Dead and Grave Echo, and the wolves of
  // Call the Wolves: `risen` in `spells.ts`. Not Resurrect: a hero rises with the share of health its card says.)
  if (p.id === RISEN_PASSIVE) return 'the dead you raise and the wolves you call 5% stronger a rank';
  switch (p.kind) {
    case 'harm': return 'harm spells 5% stronger a rank';
    // (FIX-PAID: it said "heals, shields and buffs"; no buff grows with it: a haste, a rally or a guard is a fixed share, as its card says)
    case 'ward': return 'heals and shields 5% stronger a rank';
    case 'cool': return 'every cooldown 3% shorter a rank';
    case 'basicCool': return 'Basics cool 0.3s sooner a rank';
    case 'basicMana': return 'Basics give 0.2 more mana back a rank';
    case 'start': return 'half a mana more at a fight\'s start a rank';
  }
}

/* -------------------------------------------------------------- the trees in the save */

/** The tree of this school in the save, made (with its king's first two learnt and slotted) when first asked for. Changes `m`. */
export function treeOf(m: Pick<Meta, 'king'>, schoolId: string | undefined): KingTree {
  const s = schoolOf(schoolId);
  const k = (m.king ??= { xp: 0 });
  const trees = (k.trees ??= {});
  let t = trees[s.id];
  if (!t) {
    t = { nodes: {}, passives: {}, slots: [] };
    for (const id of s.spells.slice(0, FREE_PLACES)) {
      t.nodes[id] = { r: 1 };
      t.slots.push(id);
    }
    trees[s.id] = t;
  }
  return t;
}

/** The place of a spell in its school (0 to 9), or -1. */
const placeIn = (schoolId: SchoolId, id: SpellId) => SCHOOLS[schoolId].spells.indexOf(id);

/** The points spent in a tree. (FIX-PAID 2: what an old save brought with it, `f` and `fe`, was never paid for and is not counted.) */
export function pointsSpent(t: KingTree, schoolId: SchoolId): number {
  let n = 0;
  for (const [id, node] of Object.entries(t.nodes) as [SpellId, SpellNode][]) {
    if (!node) continue;
    if (placeIn(schoolId, id) >= FREE_PLACES && !node.f) n++;
    n += Math.max(0, node.r - 1) + (node.e && !node.fe ? 1 : 0) + (node.s ? 1 : 0);
  }
  for (const r of Object.values(t.passives)) n += r;
  if (t.key) n++;
  return n;
}
/** What a tree holds, for its gates ("Opens at N points spent"): the points spent and what an old save brought free, counted as it was
 *  before it was made free. (FIX-PAID 2: made free and left out, an old save's passive row or Key shut again for anything new; no save
 *  loses a thing it could do.) */
export function pointsIn(t: KingTree, schoolId: SchoolId): number {
  let free = 0;
  for (const [id, node] of Object.entries(t.nodes) as [SpellId, SpellNode][]) {
    if (!node) continue;
    if (placeIn(schoolId, id) >= FREE_PLACES && node.f) free++;
    if (node.e && node.fe) free++;
  }
  return pointsSpent(t, schoolId) + free;
}
/** The points a king may spend: the crown's, and an old save's refunded marks. */
export const pointsHeld = (m: Pick<Meta, 'king' | 'armies'>): number => kingPoints(m) + (m.king?.bonus ?? 0);
export const pointsFree = (m: Pick<Meta, 'king' | 'armies'>, schoolId: string | undefined): number => {
  const s = schoolOf(schoolId);
  return Math.max(0, pointsHeld(m) - pointsSpent(treeOf(m, s.id), s.id));
};

/** Why a spell cannot be learnt now, or null. */
export function learnBlock(m: Pick<Meta, 'king' | 'armies' | 'castle'>, schoolId: string | undefined, id: SpellId): string | null {
  const s = schoolOf(schoolId);
  const i = placeIn(s.id, id);
  if (i < 0) return `Not a spell of the School of ${s.name}`;
  const t = treeOf(m, s.id);
  if (t.nodes[id]) return 'Already learnt';
  if (kingLevel(m) < KING_ROW[i]) return `Needs king level ${KING_ROW[i]}`;
  if ((m.castle.mageTower ?? 0) < TOWER_ROW[i]) return `Needs the Mage Tower at level ${TOWER_ROW[i]}`;
  if (pointsFree(m, s.id) < 1) return 'No skill point free: level your king';
  return null;
}
export function learn(m: Pick<Meta, 'king' | 'armies' | 'castle'>, schoolId: string | undefined, id: SpellId): boolean {
  if (learnBlock(m, schoolId, id)) return false;
  const t = treeOf(m, schoolId);
  t.nodes[id] = { r: 1 };
  if (t.slots.length < KING_SLOTS) t.slots.push(id);
  return true;
}

/** Why a spell cannot be ranked up now, or null. */
export function rankBlock(m: Pick<Meta, 'king' | 'armies'>, schoolId: string | undefined, id: SpellId): string | null {
  const node = treeOf(m, schoolId).nodes[id];
  if (!node) return 'Learn it first';
  if (node.r >= TREE_RANK_MAX) return 'At its top rank';
  if (pointsFree(m, schoolId) < 1) return 'No skill point free: level your king';
  return null;
}
export function rankUp(m: Pick<Meta, 'king' | 'armies'>, schoolId: string | undefined, id: SpellId): boolean {
  if (rankBlock(m, schoolId, id)) return false;
  treeOf(m, schoolId).nodes[id]!.r++;
  return true;
}

/** Why a spell's Enhancement cannot be taken now, or null. */
export function enhanceBlock(m: Pick<Meta, 'king' | 'armies'>, schoolId: string | undefined, id: SpellId): string | null {
  const node = treeOf(m, schoolId).nodes[id];
  if (!node) return 'Learn it first';
  if (node.e) return 'Already enhanced';
  if (node.r < 2) return 'Needs rank 2';
  if (pointsFree(m, schoolId) < 1) return 'No skill point free: level your king';
  return null;
}
export function enhance(m: Pick<Meta, 'king' | 'armies'>, schoolId: string | undefined, id: SpellId): boolean {
  if (enhanceBlock(m, schoolId, id)) return false;
  treeOf(m, schoolId).nodes[id]!.e = true;
  return true;
}

/** Why a passive cannot take a rank now, or null. */
export function passiveBlock(m: Pick<Meta, 'king' | 'armies'>, schoolId: string | undefined, pid: string): string | null {
  const s = schoolOf(schoolId);
  const p = PASSIVES[s.id]?.find((x) => x.id === pid);
  if (!p) return 'No such passive';
  const t = treeOf(m, s.id);
  if ((t.passives[pid] ?? 0) >= PASSIVE_RANKS) return 'At its top rank';
  if (pointsIn(t, s.id) < p.need) return `Opens at ${p.need} points spent`;
  if (pointsFree(m, s.id) < 1) return 'No skill point free: level your king';
  return null;
}
export function passiveUp(m: Pick<Meta, 'king' | 'armies'>, schoolId: string | undefined, pid: string): boolean {
  if (passiveBlock(m, schoolId, pid)) return false;
  const t = treeOf(m, schoolId);
  t.passives[pid] = (t.passives[pid] ?? 0) + 1;
  return true;
}

/** Why a Key Passive cannot be taken now, or null. Only one of a school's two. */
export function keyBlock(m: Pick<Meta, 'king' | 'armies'>, schoolId: string | undefined, kid: string): string | null {
  const s = schoolOf(schoolId);
  if (!KEYS[s.id]?.some((x) => x.id === kid)) return 'No such Key Passive';
  const t = treeOf(m, s.id);
  if (t.key) return t.key === kid ? 'Already taken' : 'Only one Key Passive: respec to change it';
  if (pointsIn(t, s.id) < KEY_NEED) return `Opens at ${KEY_NEED} points spent`;
  if (pointsFree(m, s.id) < 1) return 'No skill point free: level your king';
  return null;
}
export function takeKey(m: Pick<Meta, 'king' | 'armies'>, schoolId: string | undefined, kid: string): boolean {
  if (keyBlock(m, schoolId, kid)) return false;
  treeOf(m, schoolId).key = kid;
  return true;
}

/* -------------------------------------------------------------- the slots */

/** Why a spell cannot go in this slot (0 to 2), or null. A spell already in another slot swaps with what is there. */
export function slotBlock(m: Pick<Meta, 'king'>, schoolId: string | undefined, id: SpellId, slot: number): string | null {
  if (slot < 0 || slot >= KING_SLOTS) return 'No such slot';
  if (!treeOf(m, schoolId).nodes[id]) return 'Learn it first';
  return null;
}
export function slotSpell(m: Pick<Meta, 'king'>, schoolId: string | undefined, id: SpellId, slot: number): boolean {
  if (slotBlock(m, schoolId, id, slot)) return false;
  const t = treeOf(m, schoolId);
  const was = t.slots.indexOf(id);
  const out = [...t.slots];
  while (out.length <= slot) out.push(undefined as unknown as SpellId);
  if (was >= 0) out[was] = out[slot];
  out[slot] = id;
  t.slots = out.filter((x): x is SpellId => !!x).slice(0, KING_SLOTS);
  return true;
}
export function unslot(m: Pick<Meta, 'king'>, schoolId: string | undefined, id: SpellId): boolean {
  const t = treeOf(m, schoolId);
  const i = t.slots.indexOf(id);
  if (i < 0) return false;
  t.slots.splice(i, 1);
  return true;
}
/** What the fight casts: the king's slots. */
export const kingCastList = (m: Pick<Meta, 'king'>, schoolId: string | undefined): SpellId[] => [...treeOf(m, schoolId).slots];

/* -------------------------------------------------------------- the respec */

/** A respec is free while the king is below this level; above it a point costs `RESPEC_CROWNS` crowns a king level, and one full reset a week
 *  is free. */
export const FREE_RESPEC_BELOW = 10;
export const RESPEC_CROWNS = 20;
/** What resetting this king's tree costs now (0 when free). FIX-PAID 2 (the owner's call): the lesser of the whole reset's price and the
 *  price of giving back, one by one, the points this tree has spent; so a reset is never dearer than the Point backs it stands for. */
export function respecCost(m: Pick<Meta, 'king' | 'armies'>, week: string, schoolId: string | undefined): number {
  const level = kingLevel(m);
  if (level < FREE_RESPEC_BELOW || m.king?.freeWeek !== week) return 0;
  const s = schoolOf(schoolId);
  return Math.min(RESET_TIMES, pointsSpent(treeOf(m, s.id), s.id)) * RESPEC_CROWNS * level;
}
/** A whole reset costs at most this many single refunds once the week's free one is used. */
export const RESET_TIMES = 10;
/** Reset this king's tree to its first two (slots kept where the spell is still learnt). Pays `respecCost`; the week's free reset is used if
 *  it is the free one. False (and nothing changed) when too poor. */
export function respec(m: Pick<Meta, 'king' | 'armies' | 'crowns'>, schoolId: string | undefined, week: string): boolean {
  const s = schoolOf(schoolId);
  const cost = respecCost(m, week, s.id);
  if (m.crowns < cost) return false;
  m.crowns -= cost;
  const level = kingLevel(m);
  if (level >= FREE_RESPEC_BELOW && m.king?.freeWeek !== week) m.king!.freeWeek = week;
  const t = treeOf(m, s.id);
  // (FIX-PAID: the first two stay learnt, so the passive chosen for each stays chosen: it cost nothing and a reset gives nothing back for it)
  const was = t.nodes;
  // (FIX-PAID 2: so do the spells an old save brought with it, and an Enhancement that came with one: they were never bought with a point)
  const kept = s.spells.filter((id, i) => i < FREE_PLACES || was[id]?.f);
  t.nodes = Object.fromEntries(kept.map((id) => [id, { r: 1, ...(was[id]?.e && was[id]?.fe ? { e: true, fe: true } : {}), ...(was[id]?.p ? { p: was[id]!.p } : {}), ...(was[id]?.f ? { f: true } : {}) } as SpellNode]));
  t.passives = {};
  delete t.key;
  t.slots = t.slots.filter((id) => !!t.nodes[id]);
  return true;
}
/** Take one point back: a spell's top rank (or its Enhancement first, or the spell itself at rank 1 when nothing depends on it), or a
 *  passive's rank, or the Key Passive. Costs `RESPEC_CROWNS` a king level, free below `FREE_RESPEC_BELOW`. */
export function refundCost(m: Pick<Meta, 'king' | 'armies'>): number {
  const level = kingLevel(m);
  return level < FREE_RESPEC_BELOW ? 0 : RESPEC_CROWNS * level;
}
export function refund(m: Pick<Meta, 'king' | 'armies' | 'crowns'>, schoolId: string | undefined, what: { spell?: SpellId; passive?: string; key?: true }): boolean {
  const s = schoolOf(schoolId);
  const t = treeOf(m, s.id);
  const cost = refundCost(m);
  if (m.crowns < cost) return false;
  if (what.key) {
    if (!t.key) return false;
    delete t.key;
  } else if (what.passive) {
    const r = t.passives[what.passive] ?? 0;
    if (r < 1) return false;
    if (r === 1) delete t.passives[what.passive];
    else t.passives[what.passive] = r - 1;
  } else if (what.spell) {
    const node = t.nodes[what.spell];
    if (!node) return false;
    // (FIX-PAID 2: what an old save brought free gives no point back, so it is not taken: `canRefund`)
    if (node.s) delete node.s;
    else if (node.e && !node.fe) delete node.e;
    else if (node.r > 1) node.r--;
    else if (placeIn(s.id, what.spell) >= FREE_PLACES && !node.f) {
      delete t.nodes[what.spell];
      t.slots = t.slots.filter((x) => x !== what.spell);
    } else return false;
  } else return false;
  m.crowns -= cost;
  return true;
}

/* -------------------------------------------------------------- the fight */

/** What a fight takes from the king's tree: the ranks, the Enhancements and the passives' sum. */
export function kingFxOf(m: Pick<Meta, 'king'>, schoolId: string | undefined): KingFx {
  const s = schoolOf(schoolId);
  const t = treeOf(m, s.id);
  const ranks: KingFx['ranks'] = {};
  const enh: KingFx['enh'] = {};
  for (const [id, node] of Object.entries(t.nodes) as [SpellId, SpellNode][]) {
    if (!node) continue;
    ranks[id] = node.r;
    if (node.e) enh[id] = true;
  }
  const mods = noMods();
  for (const p of PASSIVES[s.id] ?? []) mods[p.kind] += MOD_STEP[p.kind] * (t.passives[p.id] ?? 0);
  const key = KEYS[s.id]?.find((x) => x.id === t.key);
  if (key) {
    for (const [k, v] of Object.entries(key.mods) as [keyof KingMods, number | boolean][]) {
      if (typeof v === 'boolean') mods.thirdFree = v;
      else (mods[k] as number) += v;
    }
  }
  return { ranks, enh, mods };
}

/** FIX-PAID: put the king's tree on a fight as it begins (the page, for every fight of every mode): the ranks, the Enhancements and the
 *  passives the fight reads (`spells.ts`), and the mana the tree adds at a fight's start. Changes `b`. */
export function armKing(b: Battle, fx: KingFx): void {
  b.spells.kingFx = fx;
  b.spells.mana += fx.mods.start;
}

/* -------------------------------------------------------------- an old save */

/**
 * A save from before the tree, the first time a king's tree is asked for with its old loadout (`convertOld`): every spell of the school the
 * save knows is learnt free; the marks it spent on ranks come back as points (`KingRecord.bonus`, for every king), and a spell it had at rank 3
 * keeps its rider as a free Enhancement; the slots take its equipped spells of the school, in cast order, then the school's learnt ones. Done
 * once a save (`KingRecord.converted`); a king first chosen later starts from its first two.
 *
 * FIX-PAID 2 (the owner's call): free means free. The spells and the Enhancement the save brings are marked (`SpellNode.f`, `fe`) and no
 * point is owed for them; they used to be counted as points spent, so a long-time player's next level-ups gave nothing to spend. A save
 * turned under the old rule is put right on its next load (`healOld`).
 */
export function convertOld(m: Pick<Meta, 'king' | 'spellbook' | 'armies'>, schoolId: string | undefined): void {
  const k = (m.king ??= { xp: 0 });
  if (k.converted) return healOld(m);
  k.converted = true;
  k.freed = true;
  const s = schoolOf(schoolId);
  const t = treeOf(m, s.id);
  const l = m.spellbook;
  for (const id of s.spells) if (l.owned.includes(id) && !t.nodes[id]) t.nodes[id] = placeIn(s.id, id) >= FREE_PLACES ? { r: 1, f: true } : { r: 1 };
  let marks = 0;
  for (const [id, r] of Object.entries(l.ranks ?? {}) as [SpellId, number][]) {
    const rank = Math.max(1, Math.min(3, Math.floor(r ?? 1)));
    marks += rank - 1;
    if (rank >= 3 && t.nodes[id] && !t.nodes[id]!.e) {
      t.nodes[id]!.e = true;
      t.nodes[id]!.fe = true;
    }
  }
  k.bonus = (k.bonus ?? 0) + marks;
  const order = [...l.equipped, ...(l.open ? [l.open] : []), ...s.spells];
  t.slots = [...new Set(order.filter((id) => !!t.nodes[id] && SPELLS[id]))].slice(0, KING_SLOTS);
}

/**
 * FIX-PAID 2: a save turned into its tree under the old rule, put right once (`KingRecord.freed`). What it brought was counted as points
 * spent, and which spells those were was not written down, so they are read from what the save still holds: a learnt spell the old book knew
 * (`spellbook.owned`) that never had its learning's moment (`KingRecord.shown`, noted each time a spell is learnt on the King page) came with
 * the save and is marked free; so is the Enhancement of a spell the old book had at rank 3. Nothing is taken: no spell, rank, Enhancement or
 * passive changes. Should a tree still owe more points than the crown holds after that, the debt is forgiven (`bonus`), so the points to
 * spend are never below nothing and the next level's point can be spent. Changes `m`.
 */
export function healOld(m: Pick<Meta, 'king' | 'spellbook' | 'armies'>): void {
  const k = m.king;
  if (!k || !k.converted || k.freed) return;
  k.freed = true;
  const l = m.spellbook;
  let debt = 0;
  for (const [school, t] of Object.entries(k.trees ?? {}) as [SchoolId, KingTree | undefined][]) {
    if (!t || !SCHOOLS[school]) continue;
    for (const [id, node] of Object.entries(t.nodes) as [SpellId, SpellNode][]) {
      if (!node) continue;
      if (placeIn(school, id) >= FREE_PLACES && l.owned.includes(id) && !k.shown?.includes(id)) node.f = true;
      if (node.e && Math.floor(l.ranks?.[id] ?? 1) >= 3) node.fe = true;
    }
    debt = Math.max(debt, pointsSpent(t, school) - pointsHeld(m));
  }
  if (debt > 0) k.bonus = (k.bonus ?? 0) + debt;
}
