// PARTY-FOUR (docs/notes/party-four.md): how a party of four fares beside a party of five, on the same seeds. Each save owns twelve heroes
// drawn at random and fields the party Auto-pick suggests from them, of the size asked for, with the talents, skill levels and castle a
// player of that hero level has. Printed: the share of runs that cleared the army, and the share of its waves won.
import { ARMIES, armyById } from '../../src/sim/armies';
import { BUILDINGS, maxLevel, newCastle, type BuildingId, type Castle } from '../../src/sim/castle';
import { FOUR, levelOfKind } from '../../src/sim/levels';
import { runKitStats } from '../../src/sim/runGear';
import { heroRank } from '../../src/sim/meta';
import { mixSeed, Rng } from '../../src/sim/rng';
import { boostOf, DAILY_FOUR, PARTY, type Owned, type Run } from '../../src/sim/run';
import { suggestParty } from '../../src/sim/suggest';
import { heroStats, learn, tierNodes } from '../../src/sim/talents';
import { DAILY_WAVES } from '../../src/sim/daily';
import { dailyScale } from '../../src/sim/modes';
import { playArmy, playDaily, savedAt } from '../autoplay';
import { SWEEP_POOL } from '../heroSweep';
import { giveMastery } from '../skills/mastery';
import { dailyTheme } from '../../src/sim/dailyThemes';

const arg = (n: string): string | undefined => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : undefined);
const GAMES = Number(arg('--games') ?? 60);
const [part, parts] = (arg('--part') ?? '0/1').split('/').map(Number);
if (arg('--size')) PARTY.size = Number(arg('--size'));
if (arg('--day')) DAILY_FOUR.lift = DAILY_FOUR.late = Number(arg('--day'));
if (arg('--lift')) FOUR.lift = () => Number(arg('--lift'));

function castleAt(level: number): Castle {
  const c = newCastle();
  const ids = Object.keys(BUILDINGS) as BuildingId[];
  const want = Math.round((level * 17) / 45);
  for (let i = 0; i < want; i++) {
    const open = ids.filter((id) => c[id] < maxLevel(id)).sort((a, b) => c[a] - c[b]);
    if (open.length) c[open[0]]++;
  }
  return c;
}

/** Twelve heroes at random; a save's own, the same whatever the party's size. */
function ownedBy(save: number): string[] {
  const rng = new Rng(mixSeed(save, 0x4f0a));
  const pool = [...SWEEP_POOL];
  return Array.from({ length: 12 }, () => pool.splice(rng.int(0, pool.length - 1), 1)[0]);
}

function dressed(kinds: readonly string[], level: number, save: number) {
  const meta = savedAt(level, kinds, save);
  giveMastery(meta, kinds, level);
  for (const k of kinds) {
    if (!meta.unlocked.includes(k)) meta.unlocked.push(k);
    for (const t of [1, 2, 3, 4, 5, 6, 7] as const) for (const n of tierNodes(k, t)) learn(meta, k, n.id);
  }
  return meta;
}

const out: Record<string, { n: number; clear: number; waves: number }> = {};
const note = (key: string, cleared: boolean, share: number): void => {
  const a = (out[key] ??= { n: 0, clear: 0, waves: 0 });
  a.n++;
  a.clear += cleared ? 1 : 0;
  a.waves += share;
};

if (process.argv.includes('--daily')) {
  for (const level of (arg('--levels') ?? '1,30,60,80,100').split(',').map(Number))
    for (let i = part; i < GAMES; i += parts) {
      const d = new Date(Date.UTC(2027, 0, 1 + i));
      const date = d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
      const meta = dressed(dailyTheme(date)!.four, level, i + 1);
      const r = playDaily(meta, date, true, true, dailyScale(meta, date));
      note(`daily @${level}`, r.cleared, r.won / DAILY_WAVES);
    }
} else {
  // (a tier's own hero levels: `docs/notes/difficulty.md`; Normal at each army's own)
  const AT = [0, 45, 62, 82, 97];
  const cells = arg('--cells')?.split(',').map((c) => c.split(':')) ?? ARMIES.flatMap((a) => AT.map((L, t) => [a.id, String(t), String(L || a.level)]));
  for (const [army, tier, lv] of cells) {
    const level = Number(lv);
    for (let i = part; i < GAMES; i += parts) {
      const owned = ownedBy(i + 1);
      const party = suggestParty(owned, PARTY.size, () => 0, army);
      const meta = dressed(party, level, i + 1);
      // (the hero's talents and the rune it carries, by the page's own `runKitStats`)
      const boostFor = (h: Owned, run: Run) => boostOf(h, heroRank(meta, h.kind), levelOfKind(meta, h.kind), runKitStats(meta, run, h.kind, heroStats));
      const r = playArmy(meta, army, mixSeed(i + 1, 0x4f0b, ARMIES.findIndex((a) => a.id === army) * 10 + Number(tier)), party, castleAt(level), true, Number(tier), boostFor);
      note(`${army} tier ${tier} @${level}`, r.cleared, r.won / armyById(army)!.waves.length);
    }
  }
}
console.log(JSON.stringify(out));
