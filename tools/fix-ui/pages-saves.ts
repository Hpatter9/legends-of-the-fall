// FIX-UI: richer saves for the walk of the home screen's pages (`walk-pages.mjs`): what is spread over the late save's meta (`extra`).
import { ACHIEVEMENTS } from '../../src/sim/achievements';
import { FOE_ENTRIES } from '../../src/sim/codex';
import { BOSS_IDS } from '../../src/sim/foes';
import { KING_AT, KING_CAP } from '../../src/sim/king';
import { SCHOOLS, SCHOOL_IDS } from '../../src/sim/schools';
import { ARMIES } from '../../src/sim/armies';

/** Every foe met and felled, every boss on the wall, half the achievements (some unclaimed). */
export function collector() {
  const met = FOE_ENTRIES.flatMap((e) => e.defs);
  const half = ACHIEVEMENTS.filter((_, i) => i % 3 !== 2).map((a) => a.id);
  return { codex: { met, kills: Object.fromEntries(met.map((d, i) => [d, 3 + ((i * 37) % 1400)])) }, bosses: [...BOSS_IDS], achievements: half, claimed: half.filter((_, i) => i % 4 !== 0) };
}
/** The king at the cap, every king owned, every spell of every school learnt at rank `r` with casts behind it. */
export function king(r = 2) {
  const trees: Record<string, unknown> = {};
  const casts: Record<string, number> = {};
  for (const id of SCHOOL_IDS) {
    const s = SCHOOLS[id];
    trees[id] = { nodes: Object.fromEntries(s.spells.map((sp, i) => [sp, { r: i === 2 ? 5 : r }])), passives: {}, slots: s.spells.slice(0, 3) };
    for (const sp of s.spells) casts[sp] = 500;
  }
  return { king: { xp: KING_AT[KING_CAP], told: KING_CAP, converted: true, pcasts: true, quests: true, owned: [...SCHOOL_IDS], casts, trees }, slotsTold: 4 };
}
/** A king part-way: level 12, a few learnt. */
export function kingMid() {
  return { king: { xp: KING_AT[12] + 50, told: 12, converted: true, pcasts: true, quests: true, owned: ['iron_stag', 'ash_empress', 'sun_viper'], casts: { shieldBash: 130, shield: 30, rally: 4 }, trees: { iron_stag: { nodes: { shieldBash: { r: 3 }, shield: { r: 2, e: true, p: 1 }, rally: { r: 5 } }, passives: {}, slots: ['shieldBash', 'shield', 'rally'] } } }, slotsTold: 4 };
}
/** Armies with stars: the first `n` beaten, with stars on tiers. */
export function armies(n: number, stars = 3) {
  const out: Record<string, unknown> = {};
  ARMIES.slice(0, n).forEach((a, i) => (out[a.id] = { waves: a.waves.length, best: a.waves.length, won: a.waves.length, clears: 2, stars: Object.fromEntries(Array.from({ length: Math.min(5, 1 + ((n - i) >> 1)) }, (_, t) => [t, stars])), met: { '0': 7, '1': 3 }, first: 1 }));
  return { armies: out, armySeen: ARMIES.slice(0, n + 1).map((a) => a.id) };
}
export const armyIds = ARMIES.map((a) => a.id);
export const armyNames = ARMIES.map((a) => a.name);
export const schoolSpells = Object.fromEntries(SCHOOL_IDS.map((id) => [id, SCHOOLS[id].spells]));
