// FIX-RULES (the traits' area): the rules the director decided after FIX-WORDS found the code and its words apart. The Yokai's slip is
// the Yokai's own; a weakening ends by undoing what it laid; Frontier I keeps ice's quick step; the Marrow Chalice gives whole lives;
// and a wave's "No one fell" star is lost when a life raised a hero.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readyBattle } from './helpers';
import { D, DEPLOY_ROWS, standable, tileAt } from '../src/sim/board';
import { fight, place, startBattle, stepBattle, type Battle } from '../src/sim/battle';
import { cleanse, weakFor } from '../src/sim/ailments';
import { dodgeShareOf } from '../src/sim/blow';
import { EFFECT } from '../src/sim/eidolons';
import { keptLives } from '../src/sim/keptFight';
import { keptRule, RANK_MAX, rankValue } from '../src/sim/keptRelics';
import { LIVES } from '../src/sim/lives';
import { livesLeft, livesMax, newRun } from '../src/sim/run';
import type { WaystonePay } from '../src/sim/road';
import { HEX_MULT } from '../src/sim/spells';
import { ratingOf, STAR_TIME_MS } from '../src/sim/stars';
import { perkFoot, TRAIT_PERKS } from '../src/sim/traitPerks';
import { traitDodge, traitEffects, TRAITS } from '../src/sim/traits';
import { waystoneLines } from '../src/roadRules';

/** A fight with these heroes placed and begun. */
const started = (kinds: string[]): Battle => {
  const b = startBattle(3, 'skeletons');
  const spots: [number, number][] = [];
  for (let v = D - DEPLOY_ROWS; v < D; v++) for (let u = 0; u < b.board.w; u++) if (standable(tileAt(b.board, u, v))) spots.push([u, v]);
  kinds.forEach((k, i) => assert.ok(place(b, k, ...spots[i * 2]), `placed ${k}`));
  fight(b);
  return b;
};
const hero = (b: Battle, kind: string) => b.units.find((x) => x.def === kind)!;

test('Yokai I: the 8% slip is the Yokai\'s own, not the whole party\'s', () => {
  const slip = TRAITS.yokai.tiers[0].effects.dodge!;
  assert.equal(slip, 0.08);
  const with2 = started(['kitsune', 'karasu', 'knight', 'archer']);
  const none = started(['kitsune', 'knight', 'archer']);
  // (each Yokai slips 8% more than it does with the trait asleep; the knight and the archer beside them slip no more than they did)
  for (const k of ['kitsune']) assert.ok(Math.abs(dodgeShareOf(with2, hero(with2, k)) - dodgeShareOf(none, hero(none, k)) - slip) < 1e-9, k);
  for (const k of ['knight', 'archer']) assert.equal(dodgeShareOf(with2, hero(with2, k)), dodgeShareOf(none, hero(none, k)), k);
  assert.equal(with2.traits!.dodge, undefined, 'nothing for the whole team');
  assert.deepEqual(with2.traits!.dodgeOf, { yokai: slip });
  assert.equal(traitDodge(with2.traits, 'karasu'), slip);
  assert.equal(traitDodge(with2.traits, 'knight'), 0);
  // (a foe never reads the heroes' traits, and a hero of no fight's traits slips nothing)
  assert.equal(traitDodge(undefined, 'kitsune'), 0);
  // (the tiers above keep it, once each: a Yokai guardian among four has the one 8%)
  const four = traitEffects(['kitsune', 'karasu', 'yamabushi', 'gorgon']);
  assert.deepEqual(four.dodgeOf, { yokai: slip });
  assert.equal(traitDodge(four, 'yamabushi'), slip);
});

test('with the perks off (the recorded fights), the old Yokai slip is the whole team\'s, as it was', () => {
  TRAIT_PERKS.on = false;
  try {
    const fx = traitEffects(['kitsune', 'karasu', 'knight']);
    assert.equal(fx.dodge, 0.06);
    assert.equal(fx.dodgeOf, undefined);
    assert.equal(traitDodge(fx, 'knight'), 0.06);
  } finally {
    TRAIT_PERKS.on = true;
  }
});

test('a measure\'s `only` keeps one trait\'s old hooks too, so its "no perk" fights have none', () => {
  TRAIT_PERKS.only = '-';
  try {
    assert.deepEqual(traitEffects(['kitsune', 'karasu', 'archer', 'ranger']), {});
    TRAIT_PERKS.only = 'marksman';
    assert.deepEqual(traitEffects(['kitsune', 'karasu', 'archer', 'ranger']), { reach: 0.5 });
  } finally {
    delete TRAIT_PERKS.only;
  }
});

test('a weakening ends by undoing the share it laid: Askel\'s 45% lifts whole, and the Hex\'s as before', () => {
  const b = started(['knight', 'archer']);
  const foe = b.units.find((x) => x.side === 'foe' && x.alive)!;
  const was = foe.power ?? 1;
  const until = (u: typeof foe) => {
    // (the fight's own tick lifts it, `tickSpells`: stepped until it has; the foe is kept alive and out of the fight's way)
    for (let i = 0; i < 400 && u.weakUntil !== undefined && b.phase === 'fight'; i++) {
      u.hp = u.maxHp;
      for (const h of b.units) if (h.side === 'hero') h.hp = h.maxHp;
      stepBattle(b);
    }
    assert.equal(u.weakUntil, undefined, 'the weakening has ended');
  };
  weakFor(b, foe, 1000, undefined, EFFECT.WEAK_MULT);
  assert.ok(Math.abs((foe.power ?? 1) - was * EFFECT.WEAK_MULT) < 1e-9, 'cut to 55%');
  assert.equal(foe.weakMult, EFFECT.WEAK_MULT);
  until(foe);
  // (before FIX-RULES it was divided by the Hex's 0.7 and stayed at 0.55 / 0.7 = 79% for the rest of the fight)
  assert.ok(Math.abs((foe.power ?? 1) - was) < 1e-9, `back to ${was}, not ${(was * EFFECT.WEAK_MULT) / HEX_MULT}`);
  assert.equal(foe.weakMult, undefined);
  // (the plain weakening, the Hex's share, as it always was)
  weakFor(b, foe, 1000);
  assert.ok(Math.abs((foe.power ?? 1) - was * HEX_MULT) < 1e-9);
  assert.equal(foe.weakMult, undefined);
  until(foe);
  assert.ok(Math.abs((foe.power ?? 1) - was) < 1e-9);
  // (a cleanse undoes its own share too)
  weakFor(b, foe, 5000, undefined, EFFECT.WEAK_MULT);
  cleanse(b, foe);
  assert.ok(Math.abs((foe.power ?? 1) - was) < 1e-9);
  assert.equal(foe.weakUntil, undefined);
  assert.equal(foe.weakMult, undefined);
});

test('Frontier I: no slowing ground slows the party, and ice keeps its quick step', () => {
  const b = started(['ranger', 'gunslinger', 'knight']);
  const k = hero(b, 'knight');
  for (const g of ['water', 'lava', 'coals', 'snare']) assert.equal(perkFoot(b, k, g), true, g);
  assert.equal(perkFoot(b, k, 'ice'), false, 'ice is not a slowing: its faster step is kept');
  const foe = b.units.find((x) => x.side === 'foe')!;
  assert.equal(perkFoot(b, foe, 'water'), false);
});

test('the Marrow Chalice gives whole lives at every rank, and the words say so', () => {
  const lives = Array.from({ length: RANK_MAX }, (_, i) => rankValue('marrowChalice', 'lives', i + 1));
  // (1, 1.5, 2, 2.5, 3 before: the halves go up, as a fight already counted them)
  assert.deepEqual(lives, [1, 2, 2, 3, 3]);
  for (let rank = 1; rank <= RANK_MAX; rank++) {
    const load = [{ id: 'marrowChalice' as const, rank }];
    assert.ok(Number.isInteger(keptLives(load)), `rank ${rank}`);
    const run = newRun(5);
    run.keptRelics = load;
    assert.equal(livesMax(run), LIVES + lives[rank - 1]);
    assert.ok(Number.isInteger(livesLeft(run)));
    assert.match(keptRule('marrowChalice', rank), new RegExp(`^A run starts with ${LIVES + lives[rank - 1]} lives \\(not 10\\)`));
    assert.doesNotMatch(keptRule('marrowChalice', rank), /\d\.5 lives/);
    // (the rise's time is not whole seconds, and is not rounded)
  }
  assert.equal(rankValue('marrowChalice', 'ms', 2), 3625);
  // (no other relic's number is touched: the Inkwell's mana still steps by halves)
  assert.equal(rankValue('scribeInkwell', 'mana', 2), 1.5);
});

test('a waystone\'s card says the run\'s real lives: ten, or the Chalice\'s more', () => {
  const pay = { n: 1, paid: false, reward: { stones: 0, crowns: 0, shards: 0, tomes: 0 } } as unknown as WaystonePay;
  assert.ok(waystoneLines(pay).includes('Your lives are refilled to ten.'));
  const run = newRun(5);
  run.keptRelics = [{ id: 'marrowChalice', rank: 4 }];
  assert.ok(waystoneLines(pay, livesMax(run)).includes('Your lives are refilled to 13.'));
});

test('"No one fell": a hero a life raised fell, and the wave\'s second star is lost', () => {
  const won = (): Battle => {
    const b = readyBattle(3);
    b.phase = 'won';
    b.t = STAR_TIME_MS - 100;
    return b;
  };
  assert.deepEqual(ratingOf(won(), false).rules.map((r) => r.earned), [true, true, true]);
  const b = won();
  const h = b.units.find((u) => u.side === 'hero')!;
  h.lifeRises = 1;
  assert.equal(h.alive, true, 'it stands at the wave\'s end');
  const r = ratingOf(b, false);
  assert.deepEqual(r.rules.map((x) => x.earned), [true, false, true]);
  assert.equal(r.stars, 2);
  assert.equal(r.rules[1].text, 'No one fell');
  // (a hero down at the end costs it, as before)
  const c = won();
  c.units.find((u) => u.side === 'hero')!.alive = false;
  assert.equal(ratingOf(c, false).rules[1].earned, false);
});
