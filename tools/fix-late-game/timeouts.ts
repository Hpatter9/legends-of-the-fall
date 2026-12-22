// FIX-LATE-GAME: the fights that reach the end of their time, over every army and tier a save can fight, and what three ways of ending
// them sooner would do. Measured only: nothing here is in the game (`timeouts.mjs` runs it over several processes and adds it up).
//
//   base      the game as it is
//   base      as it was before FOES-TIRE (its switch off)
//   fade      the game's own rule (`foesTire.ts`): foes' healing fades from 60 to 150 s
//   tire      healing on both sides tires: whole to 60 s, falling to nothing at 150 s
//   tireFoes  the same, the foes' healing alone
//   weary     from 90 s on every blow of both sides lands harder, a tenth more each 10 s
//
// A fight's "last gain" is the last moment the foes' health together reached a new low (by a fiftieth of all they began with): a lost
// fight was settled then, and the player watched the rest. An offer to yield is looked at in the base runs: when it would come (30 s
// without a gain, from 60 s on), and how many of the fights it came in were won after all.
import '../joint/off';
import '../trait-perks/env';
import '../tactics/off';
import { FOES_TIRE } from '../../src/sim/foesTire';
import { fight, stepBattle, TIME_LIMIT_MS } from '../../src/sim/battle';
import { ARMIES, armyUnlocked, armyXpShare, tierOpen } from '../../src/sim/armies';
import { armyRun, boostOf, finish, isBossRun, keepCharges, noteFight, startStage, type Owned, type Run } from '../../src/sim/run';
import { heroRank, startedMeta, type Meta } from '../../src/sim/meta';
import { fightXp, gainXp, levelOfKind } from '../../src/sim/levels';
import { xpRate } from '../../src/sim/castle';
import { heroStats } from '../../src/sim/talents';
import { hpShare } from '../../src/sim/health';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { ratingOf } from '../../src/sim/stars';
import { tierOf } from '../../src/sim/tiers';
import { maybeSpells } from '../autoplay';
import { mixSeed } from '../../src/sim/rng';
import { maxedMeta, reread, yearMeta } from './play-save';
import { ladder } from './saves';

const [way, who, runs, part, parts, only] = [process.argv[2], process.argv[3], Number(process.argv[4]), Number(process.argv[5]), Number(process.argv[6]), process.argv[7] ?? ''];
const TIRE = { from: 60_000, to: 150_000 };
const WEARY = { from: 90_000, every: 10_000, more: 0.1 };
const OFFER = { from: 60_000, still: 30_000 };
const cells = new Set(only ? only.split(',') : []);

const boostFor = (meta: Meta, run: Run) => (h: Owned) => {
  const b = boostOf(h, heroRank(meta, h.kind), levelOfKind(meta, h.kind), heroStats(meta, h.kind));
  const share = hpShare(run, h.id);
  return share < 1 ? { ...b, carry: share } : b;
};
const saved = who === 'new' ? startedMeta(7) : who === 'maxed' ? maxedMeta() : who === 'year' ? yearMeta() : ladder(Number(who.replace('day', '')));
const text = JSON.stringify(saved);
const fresh = (): Meta => reread(JSON.parse(text) as Meta);

interface F { t: number; won: boolean; bought: number; after: number; offer: number; heroes: number; wave: number }
FOES_TIRE.on = way === 'fade';
const out: { cell: string; cleared: boolean; at: number; fights: F[] }[] = [];
let k = 0;
for (const a of ARMIES)
  for (let tier = 0; tier < 5; tier++) {
    const cell = `${a.id}:${tier}`;
    if (cells.size && !cells.has(cell)) continue;
    if (!armyUnlocked(saved, a.id) || !tierOpen(saved, a, tier)) continue;
    for (let s = 1; s <= runs; s++) {
      if (k++ % parts !== part) continue;
      const meta = fresh();
      const run = armyRun(mixSeed(0x71e0, s, ARMIES.indexOf(a) * 5 + tier), a.id, meta.party, meta.castle, tier);
      const fights: F[] = [];
      while (!run.over) {
        autoRound(run, meta, false);
        const b = startStage(run);
        autoDeploy(b, run, meta, boostFor(meta, run));
        fight(b);
        maybeSpells(b, meta, run.castle);
        const f: F = { t: 0, won: false, bought: 0, after: 0, offer: 0, heroes: 0, wave: run.stage };
        let low = Infinity;
        let gain = 0;
        let most = 0;
        while (b.phase === 'fight' && b.t < TIME_LIMIT_MS * 8) {
          const hp = way === 'tire' || way === 'tireFoes' ? new Map(b.units.map((u) => [u.id, u.hp])) : null;
          const evs = stepBattle(b);
          for (const e of evs) if (e.kind === 'life' && (e as { why?: string }).why === 'time') f.bought++;
          if (hp && b.t > TIRE.from) {
            const left = Math.max(0, 1 - (b.t - TIRE.from) / (TIRE.to - TIRE.from));
            for (const e of evs)
              if (e.kind === 'heal' && e.amount > 0) {
                const u = b.units.find((x) => x.id === e.to);
                if (!u || !u.alive || !hp.get(u.id) || (way === 'tireFoes' && u.side !== 'foe')) continue;
                u.hp = Math.max(1, u.hp - e.amount * (1 - left));
              }
          }
          // (each blow of either side takes more than it did, a tenth more each step; it leaves one health, and the next blow fells)
          if (way === 'weary' && b.t > WEARY.from) {
            const more = Math.floor((b.t - WEARY.from) / WEARY.every + 1) * WEARY.more;
            for (const e of evs)
              if (e.kind === 'hit' && e.dmg > 0) {
                const u = b.units.find((x) => x.id === e.to);
                if (u?.alive) u.hp = Math.max(1, u.hp - e.dmg * more);
              }
          }
          const now = b.units.reduce((n, u) => n + (u.alive && u.side === 'foe' ? u.hp : 0), 0);
          most = Math.max(most, now);
          if (now < low - most * 0.02) { low = now; gain = b.t; }
          if (!f.offer && b.t >= OFFER.from && b.t - gain >= OFFER.still) f.offer = b.t;
        }
        const won = b.phase === 'won';
        f.t = b.t; f.won = won; f.after = won ? 0 : b.t - gain;
        f.heroes = b.units.filter((u) => u.alive && u.side === 'hero' && u.owner === undefined).length;
        fights.push(f);
        const rating = ratingOf(b, isBossRun(run));
        noteFight(run, b);
        if (won) keepCharges(run, b);
        finish(run, won, rating.stars);
        // (the heroes rise between the waves, as on the page)
        gainXp(meta, fightXp(b, xpRate(meta.castle) * tierOf(tier).xp * armyXpShare(a, tier)));
      }
      out.push({ cell, cleared: !!run.cleared, at: run.stage, fights });
    }
  }
console.log(JSON.stringify(out));
