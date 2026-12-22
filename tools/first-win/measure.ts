// FIRST-WIN (docs/notes/first-win.md): after a new player's first win, which fight can they win? A real new save (its band of three, the
// first runs' easier hires, no castle, the king's spells still shut: no Mage Tower yet) plays the Orc Warband on Normal till it wins, as
// the greedy bot; then, from that very save each time, one try at each fight it could be pointed to: as it stands, and after the first
// ravens (each brings a whole hero until six). Prints how often each is won. Run by measure.mjs, a band to a process.
import '../living-fields/switch';
import { ARMIES, armyStars, settleWave, tierOpen } from '../../src/sim/armies';
import { settleArmyRun } from '../../src/sim/armyStars';
import { armyChallenge } from '../../src/sim/armyChallenge';
import { newCastle } from '../../src/sim/castle';
import { dateKey } from '../../src/sim/dailySeed';
import { levelOfKind, xpFor } from '../../src/sim/levels';
import { pullOnce, type Meta } from '../../src/sim/meta';
import { armyRun } from '../../src/sim/run';
import { FIXED_PACKS } from '../../src/sim/starter';
import { kindPower } from '../../src/sim/power';
import { suggestParty } from '../../src/sim/suggest';
import { nextFight } from '../../src/nextFightRules';
import { newSaveMeta, playDaily, playWaves } from '../autoplay';

const [packIndex, SAVES, FROM = 0] = process.argv.slice(2).map(Number);
/** FIRST_TRY=1: the player who wins the first army at the first try, as the walks by hand did: its heroes at level 7, two of its three
 *  stars. (The bot, which moves no one and casts little, needs two or three tries, and is some levels higher when it wins.) */
const FIRST_TRY = process.env.FIRST_TRY === '1';
const GROW = Number(process.env.GROW ?? 0);
const copy = (m: Meta): Meta => JSON.parse(JSON.stringify(m)) as Meta;
const play = (m: Meta, army: string, tier: number, seed: number) => {
  const run = armyRun(seed, army, m.party, newCastle(), tier);
  run.easyStart = true;
  const won = playWaves(m, run);
  // (settled as the page settles it: each wave's crowns, two stars a wave, then the run's stars and the army's clear)
  for (let n = 1; n <= won; n++) settleWave(m, army, n, true, 2, tier);
  if (won < run.stage || !run.cleared) settleWave(m, army, Math.min(15, won + 1), false, 0, tier);
  settleArmyRun(m, run);
  return { won, cleared: !!run.cleared };
};
const rows = new Map<string, { n: number; won: number; waves: number; open: number; label: Map<string, number> }>();
const note = (key: string, won: number, cleared: boolean, open: boolean, label: string) => {
  const r = rows.get(key) ?? { n: 0, won: 0, waves: 0, open: 0, label: new Map<string, number>() };
  r.n++; r.won += +cleared; r.waves += won; r.open += +open; r.label.set(label, (r.label.get(label) ?? 0) + 1);
  rows.set(key, r);
};
let tries = 0; const at = { lv: 0, stars: [0, 0, 0, 0], crowns: 0, stones: 0, n: 0 }; const points = new Map<string, number>();
for (let s = FROM; s < FROM + SAVES; s++) {
  const m = newSaveMeta(5000 + s * 7, packIndex);
  m.firstSteps = { done: [], ran: true } as Meta['firstSteps'];
  let ok = FIRST_TRY;
  if (FIRST_TRY) { tries++; for (const k of m.party) m.xp[k] = xpFor(7); for (let n = 1; n <= 15; n++) settleWave(m, 'orcs', n, true, 2); m.armies.orcs.met = { '0': 3 }; }
  for (let t = 0; t < 8 && !ok; t++) { tries++; ok = play(m, 'orcs', 0, 91 * s + t + 1).cleared; }
  if (!ok) continue;
  at.n++; at.lv += m.party.reduce((n, k) => n + levelOfKind(m, k), 0) / m.party.length; at.stars[Math.min(3, armyStars(m, ARMIES[0]).got)]++; at.crowns += m.crowns; at.stones += m.stones ?? 0;
  const six = copy(m);
  six.stones = Math.max(six.stones ?? 0, 3);
  for (let i = 0; i < 6 && six.unlocked.length < 6; i++) pullOnce(six);
  six.party = suggestParty(six.unlocked, 5, (k) => kindPower(six, k));
  for (const [who, save] of [['as it stands', m], ['after the ravens', six]] as const) {
    const nf = nextFight(save);
    const p = `${who}: ${nf ? `${nf.army.name} ${nf.tier}` : 'none, so the Undead Legion'}`; points.set(p, (points.get(p) ?? 0) + 1);
    for (const [army, tier] of [['orcs', 0], ['orcs', 1], ['undead', 0]] as const) {
      const a = ARMIES.find((x) => x.id === army)!;
      const r = play(copy(save), army, tier, 4001 + s * 13 + tier);
      note(`${who} | ${a.name}, ${['Normal', 'Hard'][tier]}`, r.won, r.cleared, tierOpen(save, a, tier), armyChallenge(save, a, tier).label);
    }
    const d = playDaily(copy(save), dateKey(2026, 1 + (Math.floor(s / 28) % 12), 1 + (s % 28)), true);
    note(`${who} | the Daily`, d.won, d.cleared, true, '-');
  }
}
// (how much growth the Undead Legion takes: the ravens' six, then the Orc Warband on Normal won again and again, one try at the Legion after each)
if (GROW) for (let s = FROM; s < FROM + SAVES; s++) {
  const m = newSaveMeta(5000 + s * 7, packIndex);
  m.firstSteps = { done: [], ran: true } as Meta['firstSteps'];
  for (const k of m.party) m.xp[k] = xpFor(7);
  for (let n = 1; n <= 15; n++) settleWave(m, 'orcs', n, true, 2);
  m.armies.orcs.met = { '0': 3 }; m.stones = 3;
  for (let i = 0; i < 6 && m.unlocked.length < 6; i++) pullOnce(m);
  m.party = suggestParty(m.unlocked, 5, (k) => kindPower(m, k));
  for (let g = 0; g <= GROW; g++) {
    if (g) play(m, 'orcs', 0, 777 * s + g);
    const lv = m.party.reduce((n, k) => n + levelOfKind(m, k), 0) / 5;
    const r = play(copy(m), 'undead', 0, 6001 + s * 13 + g);
    note(`Undead Legion, party at level ${String(Math.floor(lv / 2) * 2).padStart(2)} to ${Math.floor(lv / 2) * 2 + 1}`, r.won, r.cleared, true, armyChallenge(m, ARMIES[1], 0).label);
  }
}
console.log(JSON.stringify({ pack: FIXED_PACKS[packIndex].name, saves: SAVES, tries, at, points: [...points], rows: [...rows].map(([k, r]) => [k, { ...r, label: [...r.label] }]) }));
