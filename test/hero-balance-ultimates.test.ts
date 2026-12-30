import { isMythic } from '../src/sim/mythicRules';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heroLiftsSplit, playedAsPart } from './splitSweep';
import { ALL_HEROES } from '../src/sim/units';
import { ULT_LEVEL } from '../src/sim/abilities';
import { FOUR } from '../src/sim/levels';

// (PARTY-FOUR, docs/notes/party-four.md: every hero is lifted alike by its level, which moves no hero against another; the lift is out here, so the
// table is the one the heroes were tuned on)
FOUR.lift = () => 1;

// The same table as `hero-balance.test.ts`, with every hero at level 30 (both skills and its ultimate open) and the fights at stage 92, where a team of
// level 30 heroes wins about 60%. (It was stage 39 until ULT-CHARGE, docs/notes/ult-charge.md: the ultimates used to fire about once in ten fights, and
// now each hero fires its own once or twice a fight, so a level-30 team is that much stronger and the stage where it wins half is that much higher.
// Stage 78 until the joint rebalance, docs/notes/joint-rebalance.md: the field's foes now fight at the Normal tier's proficiency, +2, where they were
// matched to the heroes' growth, so a level-30 team won 84% there; at 90 it wins about what it won at 78 before, and the band is the same 6.
// Stage 90 until the tactics, docs/notes/tactics.md: these random placings put strikers in front of the line, and Advance together, the default,
// holds them back, so a level-30 team won 66% at 90 where it won 62.5%; at 92 it wins 62%, and the band is the same 6.) Each hero's skill 2
// strength (`TUNE2` in `kits/table.ts`) and ultimate (`TUNE` in `ultimates.ts`) are set so the roster stays within 6 points of its average (4 until the
// hero kits, COMBAT-002, when the owner allowed heroes to be less equal); when a kit or a hero's stats change, re-run `node tools/kits/tune.mjs` and retune
// rather than loosening this.
// (TEST-SPLIT: the fights are shared out among the cores, `splitSweep.ts`; in a worker this file plays its share and holds no test)
if (!playedAsPart()) test('every ordinary hero is within 6 points of the roster average win rate with its ultimate unlocked', async () => {
  const lifts = await heroLiftsSplit(__filename, 12000, 92, 0, ULT_LEVEL);
  assert.equal(lifts.length, ALL_HEROES.filter(k => !isMythic(k)).length);
  const average = lifts.reduce((n, h) => n + h.win, 0) / lifts.length;
  assert.ok(average > 35 && average < 65, `the average team wins ${average.toFixed(1)}%, so the table can tell heroes apart`);
  for (const h of lifts) assert.ok(Math.abs(h.lift) <= 6, `${h.kind} is ${h.lift.toFixed(1)} points from the average at level ${ULT_LEVEL}`);
});
