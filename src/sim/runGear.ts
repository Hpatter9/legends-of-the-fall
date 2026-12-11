// A run's gear. RUN-GEAR (the books-shop-gear design's batch 4, docs/notes/run-gear.md) made every find a real piece of equipment, and
// SEVEN-SLOT GEAR batch 4 made a run's finds runes (`runes.ts`): every run started since finds runes, worn by its heroes for the run and
// let go at its end. KEPT-RELICS 5 took the lasting pieces away (`docs/notes/kept-relics-4.md`): a run saved before the runes finishes
// on the old rules with simple gear (`gear.ts`), and nothing it found comes home.
//
// - **Finding.** Every source of run gear hands out a rune (`findGear`, `findSlotGear`): it draws from its own stream exactly what it drew
//   before (the slot), and the rune from the rune side stream, so the rest of every run (its events, relics and foes) draws as before.
// - **The run's end** (`settleFinds`): the bosses' trophies come home as shards of the army's relic; the unused remedies come home.
//
// Pure rules: no Pixi, no DOM; every roll comes from a stream of the run's seed.

import { MAX_TIER, SLOTS, dropGear, gearText, makeGear, runeGear, type Gear, type Slot } from './gear';
import { heroOf, type Owned, type Run } from './run';
import { addStats, capStats, type EquipStats } from './equipment';
import type { Meta } from './meta';
import { unpackSatchel } from './remedies';
import { BREAK_GOLD, FLOOR_SOURCE, RUNE_SALT, WAVE_SOURCE, addRune, allRunes, autoRunes, rollRune, runeName, runeStats, takeOffRune, whereRune, type Rune } from './runes';
import { mixSeed, Rng } from './rng';
import { addShards, ARMY_RELIC, chestRelics } from './keptCollection';
import { featureOpen } from './castleGates';
import { KEPT_RELICS, type KeptId } from './keptRelics';
import { keptRuneMult } from './keptFight';

/** The sources of run gear (each its own side stream, so two finds at one stage differ). */
export const SOURCE = { boss: 1, curse: 2, merchant: 3, chest: 4, cart: 5, road: 6, heir: 7, mystery: 8, shop: 9, floorChest: 10, floor: 11, elite: 12 } as const;

/** Whether a run was started since RUN-GEAR (every run since finds runes); an older run finishes on its simple gear. */
export const isReal = (run: Run): boolean => !!run.real;

/** A random find for a stage (in place of `dropGear`): the slot from the source's stream as before (one draw), and in a rune run the rune
 *  from its side stream. A run from before the runes gets simple gear, from the same one draw. */
export function findGear(run: Run, rng: Rng, id: number, stage: number, bonusTier = 0, source: number = SOURCE.chest): Gear {
  if (!isReal(run) || !run.runes) return dropGear(rng, id, stage, bonusTier);
  const slot = SLOTS[rng.int(0, SLOTS.length - 1)];
  // (SEVEN-SLOT GEAR batch 4: a rune run finds a rune, level I, II for a better source, from its side stream; the slot is still drawn)
  return runeGear(rollRune(run.runes, run.seed, stage, source, id, 1 + Math.min(1, bonusTier)), slot);
}

/** A find of a given slot and tier (in place of `makeGear` for a fresh piece): nothing is drawn from the source's stream. */
export function findSlotGear(run: Run, id: number, slot: Slot, tier: number, stage: number, source: number): Gear {
  if (run.runes) return runeGear(rollRune(run.runes, run.seed, stage, source, id, Math.min(2, tier)), slot);
  return makeGear(id, slot, tier);
}

/** A rune run's won wave's rune (the first wave, every fourth and the last: `waveGivesRune`): one of level I, from its own side stream (`WAVE_SOURCE`). */
export function waveRune(run: Run): Gear {
  const r = rollRune(run.runes!, run.seed, run.stage, WAVE_SOURCE, 0, 1);
  return runeGear(r, 'charm');
}

/** RUNE-FLOOR (the owner: "i want at least 1 rune to drop a wave. and 2 per boss"; docs/notes/rune-floor.md): the fewest runes a won fight
 *  drops, an ordinary one and a boss's. The drops it already had count towards it (the wave rune, a boss's own, a calamity's kept find).
 *  Behind its switch, on: the runs recorded before it (`test/ailments-identical.test.ts`) play with it off, as their heroes wear the runes
 *  they found, and more runes make a later wave's fight another. */
export const RUNE_FLOOR = { on: true, wave: 1, boss: 2 };

/** The runes a won fight adds to reach its floor: level I, from their own source on the rune side stream (`FLOOR_SOURCE`), each `n` its
 *  own draw (from `base`: a calamity's fights share a floor, so each passes its own). `have` is the runes it drops already. None in a run
 *  without runes. */
export function floorRunes(run: Run, have: number, boss: boolean, stage: number, base = 0): Gear[] {
  const out: Gear[] = [];
  if (!run.runes || !RUNE_FLOOR.on) return out;
  const need = boss ? RUNE_FLOOR.boss : RUNE_FLOOR.wave;
  for (let n = 0; have + out.length < need; n++) out.push(runeGear(rollRune(run.runes, run.seed, stage, FLOOR_SOURCE, base + n, 1), 'charm'));
  return out;
}

/** A rune a fight dropped, and where it went: into the bag, merged into a twin there (`into`, the rune it made, which keeps the twin's id), or
 *  broken for gold as the bag was full (the page shows each fall from the foe: `Run.dropped`). */
export interface RuneDrop {
  id: number;
  kind: Rune['kind'];
  lv: number;
  to: 'bag' | 'merged' | 'broke';
  into?: number;
}

/** Note a dropped rune and what the bag did with it (`stow`'s answer). */
export function noteDrop(run: Run, g: Gear, res: ReturnType<typeof stow>): void {
  const r = g.rune;
  if (!r || !run.runes) return;
  const to: RuneDrop['to'] = res?.broke?.id === r.id ? 'broke' : res?.merged ? 'merged' : 'bag';
  (run.dropped ??= []).push({ id: r.id, kind: r.kind, lv: to === 'merged' ? res!.merged!.lv : r.lv, to, ...(to === 'merged' ? { into: res!.merged!.id } : {}) });
}

/** A rune's price in run gold: level I 50, II 120, and 120 more a level past it (FEWER-RUNES: twice the old, for runes four times as
 *  strong). */
export const RUNE_PRICE: readonly number[] = [0, 50, 120, 240, 360, 480];

/** FEWER-RUNES: the share of a Calamity's fight finds (a plain fight's, an elite's, a chest's on the map) that are kept as runes; a boss's and
 *  a mimic's always are, and what is bought or chosen on the road is as it was. (RUNE-FLOAT tried a sixth; the bot's full clears went from
 *  3 seeds in 200 to none, so the director kept a third: docs/notes/rune-float.md.) */
export const FIND_KEEP = { share: 1 / 3 };
/** The salt of that choice's side stream: `mixSeed(run.seed, RUNE_SALT, KEEP_SALT, stage, source, id)`. */
export const KEEP_SALT = 0x6b33;
/** Whether a fight's find is kept (FEWER-RUNES): always in a run without runes and from a boss; else `FIND_KEEP.share` of the time, from the rune side
 *  stream, so nothing else the run draws moves. */
export function keepsFind(run: Run, g: Gear, stage: number, source: number): boolean {
  if (!g.rune || !run.runes || source === SOURCE.boss) return true;
  return new Rng(mixSeed(run.seed, RUNE_SALT, KEEP_SALT, stage, source, g.id)).chance(FIND_KEEP.share);
}/** What a piece sells for in run gold: a simple piece by its tier (the old merchant's 28 a tier), a rune by its level; plus 2 a stage. */
export const findPrice = (g: Gear, stage: number, perTier = 28): number => (g.rune ? RUNE_PRICE[g.rune.lv] : perTier * g.tier) + 2 * stage;

/** The line a find gets on the result screen ("Iron Blade (weapon, +8% attack)"). */
export const foundLine = (g: Gear): string => (g.rune ? `${g.name} (${gearText(g)})` : `${g.name} (${g.slot}, ${gearText(g)})`);

/** A boss's rune brings a trophy with it (KEPT-RELICS 4: each worth `TROPHY_SHARDS` of a relic at the run's end, `settleFinds`). */
function bossTrophy(run: Run, g: Gear): void {
  (run.trophies ??= []).push(TROPHY_ID + g.id);
}

/** NO-LAST-RUNES (the owner: "runes dont need to drop in a final boss fight since they cant be added after that"): a rune found on a run's
 *  last fight is drawn as ever (the same draws, so nothing else moves) and then let go, for no fight is left to wear it in; a boss's still
 *  brings its trophy. False for anything else: a simple piece, or a rune with fights still to come. */
export function lastRuneLet(run: Run, g: Gear, source: number | undefined, last: boolean): boolean {
  if (!last || !g.rune || !run.runes) return false;
  if (source === SOURCE.boss) bossTrophy(run, g);
  return true;
}

/** Put a find in the run's pack: a rune in the rune bag, simple gear in `run.items`. */
export function stow(run: Run, g: Gear, source?: number): { merged?: Rune; broke?: Rune } | undefined {
  if (g.rune && run.runes) {
    // (a full bag merges the new rune with a twin, or breaks the lowest for a little gold)
    const r = addRune(run.runes, g.rune);
    if (r.broke) {
      run.gold += BREAK_GOLD;
      (run.found ??= []).push(`${runeName(r.broke)} broken for ${BREAK_GOLD} gold (the bag was full)`);
    }
    if (source === SOURCE.boss) bossTrophy(run, g);
    return r;
  }
  (run.items ??= []).push(g);
  return undefined;
}

/** Every rune of the run as run gear (the road's smiths and the mystery forges work on these). */
export const findsAsGear = (run: Run): Gear[] => (run.runes ? allRunes(run.runes).map((r) => runeGear(r, 'charm')) : []);

/** Raise a rune of this run a level (the rune-carver's work). False when it is not this run's, or is at the top. */
export function upgradeFound(run: Run, id: number): boolean {
  const r = run.runes && whereRune(run.runes, id)?.rune;
  if (!r || r.lv >= 5) return false;
  r.lv = (r.lv + 1) as Rune['lv'];
  return true;
}
/** Lose a rune (a wager lost, a rune melted). */
export function loseFound(run: Run, id: number): boolean {
  const at = run.runes && whereRune(run.runes, id);
  if (!run.runes || !at) return false;
  if (at.kind) takeOffRune(run.runes, at.kind, id);
  run.runes.bag = run.runes.bag.filter((x) => x.id !== id);
  return true;
}
/** Whether a piece of run gear can be raised (simple gear below the top tier; a rune below level V). */
export const canTemper = (g: Gear): boolean => (g.rune ? g.rune.lv < 5 : g.tier < MAX_TIER);
/** What a temper makes of a piece (a preview): a simple piece a tier up, a rune a level up. */
export const tempered = (g: Gear): Gear => (g.rune ? runeGear({ ...g.rune, lv: Math.min(5, g.rune.lv + 1) as Rune['lv'] }, g.slot) : makeGear(g.id, g.slot, g.tier + 1));

// ---- strength in a fight --------------------------------------------------------------------------------------------------

/** A kind's stats for a fight of a rune run that brings the lasting kit: `base` (the page's `heroStats`) with its worn runes on top,
 *  capped. A run from before the runes, or one whose heroes start bare, gets `base` as it is. */
export function runKitStats(meta: Meta, run: Run, kind: string, base: (m: Meta, kind: string) => EquipStats | undefined): EquipStats | undefined {
  // (SEVEN-SLOT GEAR batch 4: a rune run's heroes fight in their lasting kit with their runes on top)
  if (run.runes && !run.local) return withRunes(base(meta, kind), run, kind);
  return base(meta, kind);
}

/** A kind's stats in a run whose heroes start bare: only the runes it wears. Undefined when it wears none. */
export function bareKitStats(run: Run, kind: string): EquipStats | undefined {
  return run.runes ? withRunes(undefined, run, kind) : undefined;
}

// ---- runes and trophies (SEVEN-SLOT GEAR batch 4) -------------------------------------------------------------------------------

/** A kind's stats with its worn runes added on top of `kit` (its lasting kit, or nothing in a run whose heroes start bare), capped. */
function withRunes(kit: EquipStats | undefined, run: Run, kind: string): EquipStats | undefined {
  const r = runeStats(run.runes?.worn[kind], keptRuneMult(run.keptRelics));
  if (!r) return kit;
  if (!kit) return capStats(r);
  const total = addStats({ ...kit, abilities: [...kit.abilities] }, { ...r, abilities: r.abilities.filter((a) => !kit.abilities.some((x) => x.id === a.id)) });
  if (r.tal) total.tal = { ...kit.tal, pow: (kit.tal?.pow ?? 0) + r.tal.pow };
  return capStats(total);
}

/** The salt of the side stream a run that is no army's draws its trophies' relic from: `mixSeed(run.seed, TROPHY_SALT, 2)`. */
export const TROPHY_SALT = 0x7a0f1;
/** A boss's trophy's id: its rune's, past every id a run gives. */
const TROPHY_ID = 100000;

// ---- the run's end ----------------------------------------------------------------------------------------------------------

/** What a run brought home, for its result card's Found row. */
export interface FoundHome {
  /** KEPT-RELICS 4: the bosses' trophies as relic shards of the army's own relic (`TROPHY_SHARDS` a trophy). */
  relics?: { id: KeptId; n: number; rank: number };
}

/** KEPT-RELICS 4: what a boss's trophy is worth: shards of its army's own relic. */
export const TROPHY_SHARDS = 2;

/** Bring a finished run's finds home, once (won, lost or given up): every boss's trophy is its army's relic's shards, and a run that is no
 *  army's draws a relic from its seed; the unused remedies come home. Returns what came home, or null when it already had. */
export function settleFinds(meta: Meta, run: Run): FoundHome | null {
  if (run.findsHome) return null;
  run.findsHome = true;
  const out: FoundHome = {};
  const n = (run.trophies?.length ?? 0) * TROPHY_SHARDS;
  const army = run.mode?.kind === 'army' || run.mode?.kind === 'muster' ? run.mode.army : undefined;
  const id = (army && ARMY_RELIC[army]) || chestRelics(mixSeed(run.seed, TROPHY_SALT, 2), 'bronze')?.id;
  // (CASTLE-GATES: before the Reliquary stands the trophies are banked as the relic's shards, paid when it is built)
  if (n > 0 && id && KEPT_RELICS.on) {
    if (featureOpen(meta, 'relics')) out.relics = { id, n, rank: addShards(meta, id, n).to };
    else (meta.relicOwed ??= []).push({ id, n });
  }
  run.foundHome = out;
  unpackSatchel(meta, run);
  return out;
}

/** A rune run's Equip best: Auto runes for the given heroes (the fielded ones), the strongest first. A run from before the runes changes
 *  nothing. Returns how many runes moved. */
export function equipBestRun(run: Run, heroIds: readonly number[]): number {
  if (run.over || !run.runes) return 0;
  const heroes = heroIds
    .map((id) => heroOf(run, id))
    .filter((h): h is Owned => !!h)
    .sort((a, b) => b.grade - a.grade || run.roster.indexOf(a) - run.roster.indexOf(b));
  return autoRunes(run.runes, heroes.filter((h) => !h.guest).map((h) => h.kind));
}

/** The bot's stats for a kind (the balance tools and Auto): its worn runes and `extra` (the awakening the bot already counts) together. */
export function botKitStats(run: Run, kind: string, extra?: EquipStats): EquipStats | undefined {
  const kit = bareKitStats(run, kind);
  if (!kit) return extra;
  if (!extra) return kit;
  const total = addStats({ ...kit, abilities: [...kit.abilities] }, { ...extra, abilities: extra.abilities.filter((a) => !kit.abilities.some((x) => x.id === a.id)) });
  return capStats(total);
}
