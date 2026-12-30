import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES, totalStars } from '../src/sim/armies';
import { TIERS, tierOf } from '../src/sim/tiers';
import { newMeta, type Meta } from '../src/sim/meta';
import { AUTO_RUNES_STARS, FEATURES, autoRunesOpen, featureStarsToGo, featuresToTell, markTold } from '../src/sim/featureUnlocks';
import { BAG_MAX, RUNE_KINDS, SOCKETS, dropRune, mergeAll, newRunes, type Rune, type RuneState } from '../src/sim/runes';
import {
  RUNE_FLAME, arrivals, arrivePoint, autoMergeCount, bandShown, bandSlots, clusterStones, clusterTurn, dropOf, feetColour, FLOAT_MIN, FLOAT_SIZE,
  orbitStones, runeMergePreview, socketBlock, socketKinds, spinFrame, SPIN_FRAMES, popAt, popLength, droppedRunes, HANG_MS, POP_MS, RISE_PX,
} from '../src/runeFloatRules';
import { gearLines } from '../src/unitInfoRules';
import { dropHangAt, evenSlots, glideSlots, flareOf, FLARE_MS, FLARE_PEAK_MS } from '../src/runeFloatRules';
import { BOB_PX, bobOf, DRIP_FALL, DRIP_MAX, DRIP_MS, dripsOf, flameFrame, flickerOf, FLAME_FRAMES, HOVER_SPIN_FRAMES, HOVER_SPIN_MS } from '../src/runeFloatRules';
import { existsSync, readFileSync } from 'node:fs';

/** Win `n` stars across the armies, filling each army's tiers in turn (each army beaten). */
const stars = (m: Meta, n: number): void => {
  for (let i = 0; n > 0; i++) {
    const met: Record<string, number> = {};
    for (let t = 0; t < TIERS.length && n > 0; t++) {
      const take = Math.min(tierOf(t).stars, n);
      met[String(t)] = (1 << take) - 1;
      n -= take;
    }
    m.armies[ARMIES[i].id] = { best: 15, won: 15, clears: 1, stars: {}, met };
  }
};

/** A run's runes: the bag, and what the knight wears. */
const runes = (bag: [Rune['kind'], number][], worn: Record<string, [Rune['kind'], number][]> = {}): RuneState => {
  // (a run begun before ONE-RUNE, three runes a hero: `one-rune.test.ts` holds the new limit)
  const s: RuneState = { ...newRunes(), slots: SOCKETS };
  for (const [kind, lv] of bag) s.bag.push({ id: s.next++, kind, lv: lv as Rune['lv'] });
  for (const [hero, list] of Object.entries(worn)) s.worn[hero] = list.map(([kind, lv]) => ({ id: s.next++, kind, lv: lv as Rune['lv'] }));
  return s;
};

describe('RUNE-FLOAT: the kinds\' colours', () => {
  it('six kinds, each its own ghost-flame colour, far apart', () => {
    const all = RUNE_KINDS;
    assert.equal(all.length, 6);
    assert.equal(new Set(all.map((k) => RUNE_FLAME[k])).size, all.length);
    const hue = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
      const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return (h * 60 + 360) % 360;
    };
    const six = (['ember', 'hawk', 'gale', 'bulwark', 'wellspring', 'arcana'] as const).map((k) => hue(RUNE_FLAME[k]));
    for (let i = 0; i < six.length; i++)
      for (let j = i + 1; j < six.length; j++) {
        const gap = Math.min(Math.abs(six[i] - six[j]), 360 - Math.abs(six[i] - six[j]));
        assert.ok(gap >= 25, `hues ${i} and ${j} are ${gap.toFixed(0)}° apart`);
      }
  });
});

describe('RUNE-FLOAT: one stone a level', () => {
  it('a level I rune is one stone, level II two, up to five at level V', () => {
    for (let lv = 1; lv <= 5; lv++) assert.equal(clusterStones(lv, 0).length, lv);
  });
  it('a cluster turns together, its stones evenly spread on a flat ring, the ones at the back dimmer and drawn first', () => {
    const s = clusterStones(3, clusterTurn(1234, false));
    for (let i = 1; i < s.length; i++) assert.ok(s[i - 1].y <= s[i].y);
    const back = s[0];
    const front = s[s.length - 1];
    assert.ok(back.a < front.a && back.s < front.s);
    assert.ok(s.every((x) => Math.abs(x.y) <= Math.abs(x.x) + 0.2));
  });
  it('reduced motion holds the spin face on and the cluster still', () => {
    assert.equal(spinFrame(5555, 3, true), 0);
    assert.equal(clusterTurn(1000, true), clusterTurn(9000, true));
    assert.deepEqual(orbitStones([2, 1], 100, true), orbitStones([2, 1], 4000, true));
  });
  it('the spin loops through its frames', () => {
    assert.equal(spinFrame(0, 0, false), 0);
    assert.equal(spinFrame(110 * SPIN_FRAMES, 0, false), 0);
    assert.equal(spinFrame(110, SPIN_FRAMES - 1, false), 0);
  });
});

describe('RUNE-FLOAT: over the bar', () => {
  it('shows only while placing in a rune run', () => {
    assert.equal(bandShown(true, true, false), true);
    assert.equal(bandShown(false, true, false), false);
    assert.equal(bandShown(true, false, false), false);
    assert.equal(bandShown(true, true, true), false);
  });
  it('every rune has its own slot, a 44 px touch target with a clear gap; a full bag that will not fit one row goes on in a second, never overlapping', () => {
    assert.equal(BAG_MAX, 6);
    // (the band at 360 wide beside the two 46 px medallions, about 242 px; at 412, about 294)
    for (const [w, rows] of [[242, 2], [294, 1]] as const) {
      const { x, y, size, rows: r } = bandSlots(BAG_MAX, w);
      assert.equal(r, rows, `${w} px: ${r} rows`);
      assert.ok(size >= 44 && size === FLOAT_SIZE && FLOAT_MIN >= 44);
      for (let i = 0; i < BAG_MAX; i++) {
        assert.ok(x[i] - size / 2 >= 0 && x[i] + size / 2 <= w + 0.01, 'inside the band');
        for (let j = 0; j < i; j++) {
          const apart: boolean = Math.abs(x[i] - x[j]) >= size + 2 || Math.abs(y[i] - y[j]) >= size + 2;
          assert.ok(apart, `${w} px: slots ${j} and ${i} keep a gap`);
        }
      }
    }
  });
  it('a cluster stays inside its slot at every level and every turn (a level V no wider than a level I\'s room)', () => {
    for (let lv = 1; lv <= 5; lv++)
      for (let t = 0; t < 32; t++)
        for (const st of clusterStones(lv, (t / 32) * Math.PI * 2)) {
          assert.ok(Math.abs(st.x) + st.s / 2 <= 0.5 + 1e-9, `level ${lv}: across`);
          assert.ok(Math.abs(st.y) + st.s / 2 <= 0.5 + 1e-9, `level ${lv}: up and down`);
        }
  });
  it('a new rune arrives (the ids not seen before); the first look at a run brings none in', () => {
    const s = runes([['ember', 1], ['hawk', 1]]);
    assert.deepEqual(arrivals(null, s.bag), []);
    assert.deepEqual(arrivals(new Set([1]), s.bag), [2]);
    const a = arrivePoint({ x: 0, y: 0 }, { x: 100, y: 200 }, 0);
    const b = arrivePoint({ x: 0, y: 0 }, { x: 100, y: 200 }, 1);
    const mid = arrivePoint({ x: 0, y: 0 }, { x: 100, y: 200 }, 0.5);
    assert.deepEqual([a.x, a.y, b.x, b.y], [0, 0, 100, 200]);
    assert.ok(mid.s > 1 && b.s === 1 && mid.y < 0.875 * 200, 'it arcs up and swells mid-flight');
  });
});

describe('RUNE-FLOAT: the drop\'s show', () => {
  it('the rune pops out of the body, hangs glowing, then floats up and fades away', () => {
    const a = popAt(0, false);
    const popped = popAt(POP_MS * 0.7, false);
    const hang = popAt(POP_MS + HANG_MS / 2, false);
    const gone = popAt(popLength(false) - 1, false);
    assert.equal(a.a, 0, 'it starts inside the body');
    assert.ok(popped.s > 1.2, 'it swells out of it');
    assert.equal(hang.a, 1, 'it hangs there, solid');
    assert.ok(gone.a < 0.01 && gone.dy < -RISE_PX, 'it floats up as it fades');
  });
  it('reduced motion: a short fade in and out, nothing moves', () => {
    assert.ok(popLength(true) < popLength(false) + 1);
    for (const t of [50, 600, popLength(true) - 50]) assert.equal(popAt(t, true).dy, 0);
    assert.ok(popAt(50, true).a < 1 && popAt(600, true).a === 1 && popAt(popLength(true) - 1, true).a < 0.05);
  });
  it('lasts about two seconds, and the new runes are those the settle added', () => {
    assert.ok(popLength(false) <= 2500);
    assert.deepEqual(droppedRunes(new Set([1]), [{ id: 1, kind: 'ember', lv: 1 }, { id: 2, kind: 'hawk', lv: 2 }]).map((r) => r.id), [2]);
  });
});

describe('RUNE-FLOAT: on a hero', () => {
  it('each worn rune circles the hero as its level\'s stones, the runes spread round the ring', () => {
    const o = orbitStones([1, 3, 2], 0, false);
    assert.equal(o.length, 6);
    assert.deepEqual([0, 1, 2].map((i) => o.filter((x) => x.rune === i).length), [1, 3, 2]);
    // (some pass in front of the hero, some behind)
    assert.ok(o.some((x) => x.front) && o.some((x) => !x.front));
    assert.ok(o.length <= SOCKETS * 5);
  });
  it('it turns slowly: the stones move between frames, and come round again', () => {
    const a = orbitStones([2], 0, false);
    const b = orbitStones([2], 500, false);
    const c = orbitStones([2], 6000, false);
    assert.notDeepEqual(a.map((s) => s.x), b.map((s) => s.x));
    assert.deepEqual(a.map((s) => s.x.toFixed(3)), c.map((s) => s.x.toFixed(3)));
  });
  it('the feet are lit in the strongest rune\'s colour', () => {
    const s = runes([], { knight: [['ember', 1], ['hawk', 3], ['gale', 3]] });
    assert.equal(feetColour(s.worn.knight), RUNE_FLAME.hawk);
    assert.equal(feetColour(undefined), null);
  });
  it('a hero\'s card still lists its runes', () => {
    const s = runes([], { knight: [['ember', 2]] });
    const lines = gearLines({ def: 'knight' } as never, { runes: s.worn.knight });
    assert.ok(lines.some((l) => /Ember rune II/.test(l) && /attack/.test(l)), lines.join(' | '));
  });
});

describe('RUNE-FLOAT: the drops', () => {
  const kinds = ['knight', 'archer'];
  it('a rune dropped on another of its colour and level merges; onto another colour or level it is refused (RUNE-SAME-KIND)', () => {
    const s = runes([['ember', 1], ['ember', 1], ['hawk', 1], ['gale', 2]]);
    assert.deepEqual(dropOf(s, 1, { rune: 2 }, kinds), { do: 'merge', onto: 2 });
    for (const other of [3, 4]) {
      const r = dropOf(s, 1, { rune: other }, kinds);
      assert.equal(r.do, 'refuse');
      assert.match((r as { why: string }).why, /do not merge: only two runes of one colour and level do/);
    }
  });
  it('the preview names what the two make: the next level of the kind it lands on', () => {
    assert.equal(runeMergePreview({ kind: 'hawk', lv: 1 }), 'Merge → Hawk II');
    assert.equal(runeMergePreview({ kind: 'arcana', lv: 4 }), 'Merge → Arcana V');
  });
  it('a rune dropped on a hero is set; a hero off the field or a full set is refused with a word', () => {
    const s = runes([['ember', 1]], { archer: [['hawk', 1], ['gale', 1], ['arcana', 1]] });
    assert.deepEqual(dropOf(s, 1, { kind: 'knight' }, kinds), { do: 'set', kind: 'knight' });
    assert.match(socketBlock(s, 1, 'wizard', kinds)!, /not on the field/);
    assert.match(socketBlock(s, 1, 'archer', kinds)!, /full/);
    assert.deepEqual(socketKinds(s, 1, kinds), ['knight']);
  });
  it('a worn rune dragged back over the bar comes off; onto another hero it moves; let go anywhere else it floats home', () => {
    const s = runes([], { archer: [['hawk', 2]] });
    const id = s.worn.archer[0].id;
    assert.deepEqual(dropOf(s, id, { band: true }, kinds), { do: 'off' });
    assert.deepEqual(dropOf(s, id, { kind: 'knight' }, kinds), { do: 'set', kind: 'knight' });
    assert.deepEqual(dropOf(s, id, { kind: 'archer' }, kinds), { do: 'home' });
    assert.deepEqual(dropOf(s, id, {}, kinds), { do: 'home' });
    // (and the sim does what the drop says)
    assert.equal(dropRune(s, id, { bag: true }), 'off');
    assert.equal(s.bag.length, 1);
    // (a rune in the bag let go over the bar stays where it is)
    assert.deepEqual(dropOf(s, id, { band: true }, kinds), { do: 'home' });
  });
  it('Auto merge counts the rune twins with the heroes\' pairs, and its tap merges them', () => {
    const s = runes([['ember', 1], ['ember', 1], ['hawk', 2]]);
    assert.equal(autoMergeCount(2, 1), 3);
    assert.equal(mergeAll(s).length, 1);
    assert.deepEqual(s.bag.map((r) => `${r.kind}${r.lv}`).sort(), ['ember2', 'hawk2']);
  });
});

describe('rune Auto: opened by stars', () => {
  it('is locked on a new save, with the stars it needs', () => {
    const m = newMeta(1);
    assert.equal(autoRunesOpen(m), false);
    assert.equal(featureStarsToGo(m, 'autoRunes'), AUTO_RUNES_STARS);
    assert.equal(FEATURES.autoRunes.stars, AUTO_RUNES_STARS);
  });
  it(`opens at ${AUTO_RUNES_STARS} stars won across the armies, not one before`, () => {
    const m = newMeta(1);
    stars(m, AUTO_RUNES_STARS - 1);
    assert.equal(totalStars(m), AUTO_RUNES_STARS - 1);
    assert.equal(autoRunesOpen(m), false);
    assert.equal(featureStarsToGo(m, 'autoRunes'), 1);
    stars(m, AUTO_RUNES_STARS);
    assert.equal(autoRunesOpen(m), true);
    assert.equal(featureStarsToGo(m, 'autoRunes'), 0);
  });
  it('lands between Auto merge and Auto place on the pace of two stars an army', () => {
    assert.ok(2 * 2 < AUTO_RUNES_STARS && AUTO_RUNES_STARS < 2 * 4);
  });
  it('is told once, and in its turn between the other two', () => {
    const m = newMeta(1);
    stars(m, AUTO_RUNES_STARS);
    assert.deepEqual(featuresToTell(m), ['autoRunes']);
    m.armies[ARMIES[1].id] = { best: 15, won: 15, clears: 1, stars: {} };
    assert.deepEqual(featuresToTell(m), ['autoMerge', 'autoRunes']);
    markTold(m, featuresToTell(m));
    assert.deepEqual(featuresToTell(m), []);
    for (const a of ARMIES.slice(0, 4)) m.armies[a.id] ??= { best: 15, won: 15, clears: 1, stars: {} };
    assert.deepEqual(featuresToTell(m), ['autoPlace']);
  });
  it('an old save with the stars already won has it at once, and is told on its next deploy; one told before is not told again', () => {
    const m = newMeta(1);
    stars(m, 9);
    m.featuresTold = ['autoMerge', 'autoPlace'];
    assert.equal(autoRunesOpen(m), true);
    assert.deepEqual(featuresToTell(m), ['autoRunes']);
    m.featuresTold.push('autoRunes');
    assert.deepEqual(featuresToTell(m), []);
  });
});

// RUNE-FLOAT 2 (docs/notes/rune-float-2.md): the row over the board feels alive: each rune floats at its own pace, its stones turn slowly,
// its flames flicker, drops of flame fall now and then; reduced motion holds all of it still.

describe('RUNE-FLOAT 2: the row over the board, alive', () => {
  it('each rune floats gently at its own pace and phase, so two are never in step; reduced motion holds it still', () => {
    const at = (id: number) => Array.from({ length: 40 }, (_, i) => bobOf(i * 250, id, false));
    for (const v of at(3)) assert.ok(Math.abs(v) <= BOB_PX + 1e-9);
    assert.notDeepEqual(at(3), at(4));
    assert.ok(Math.max(...at(3)) - Math.min(...at(3)) > BOB_PX, 'it rises and falls');
    assert.equal(bobOf(1234, 3, true), 0);
  });
  it('the stones turn slowly: one turn in 6 to 10 s; the flames loop quickly', () => {
    const turn = HOVER_SPIN_FRAMES * HOVER_SPIN_MS;
    assert.ok(turn >= 6000 && turn <= 10000, `${turn} ms a turn`);
    assert.equal(spinFrame(turn, 0, false, HOVER_SPIN_FRAMES, HOVER_SPIN_MS), 0);
    assert.equal(spinFrame(HOVER_SPIN_MS * 5, 0, false, HOVER_SPIN_FRAMES, HOVER_SPIN_MS), 5);
    const fr = new Set(Array.from({ length: 30 }, (_, i) => flameFrame(i * 70, 1, false)));
    assert.ok(fr.size >= FLAME_FRAMES - 1, 'every flame frame comes round');
  });
  it('the flames flicker a little in size and brightness, each rune its own; reduced motion a still, soft flame', () => {
    const f = Array.from({ length: 50 }, (_, i) => flickerOf(i * 37, 2, false));
    for (const x of f) assert.ok(x.scale > 0.9 && x.scale < 1.1 && x.alpha > 0.6 && x.alpha <= 1);
    assert.ok(new Set(f.map((x) => x.scale.toFixed(3))).size > 20, 'it wavers');
    assert.deepEqual(flickerOf(500, 2, true), { scale: 1, alpha: 0.8 });
  });
  it('drops of flame fall now and then: a few at most, falling, stretching and fading; none for reduced motion', () => {
    let most = 0;
    let seen = 0;
    for (let ms = 0; ms < 20000; ms += 50) {
      const d = dripsOf(ms, 5, false);
      most = Math.max(most, d.length);
      seen += d.length ? 1 : 0;
      for (const x of d) assert.ok(x.y >= 10 && x.y <= 10 + DRIP_FALL && x.a >= 0 && x.a <= 1);
    }
    assert.ok(most >= 1 && most <= DRIP_MAX, `at most ${DRIP_MAX} at once (${most})`);
    assert.ok(seen > 0 && seen < 400 * 0.8, 'now and then, not always');
    // (one drop's life: down, longer and fainter)
    const one = (t: number) => dripsOf(t, 9, false)[0];
    const t0 = Array.from({ length: 4000 }, (_, i) => i).find((t) => one(t) && one(t).y < 11)!;
    const a = one(t0 + DRIP_MS * 0.3);
    const b = one(t0 + DRIP_MS * 0.8);
    assert.ok(b.y > a.y && b.len > a.len && b.a < a.a);
    assert.deepEqual(dripsOf(5000, 5, true), []);
  });
  it('the row has its own sheets: the stones alone, turning slowly, and the flames, a row a kind in the atlas order', () => {
    const meta = JSON.parse(readFileSync('src/art/fx/rune/hover.json', 'utf8'));
    assert.equal(meta.stones, HOVER_SPIN_FRAMES);
    assert.equal(meta.flames, FLAME_FRAMES);
    const atlas = JSON.parse(readFileSync('src/art/fx/rune/atlas.json', 'utf8'));
    meta.kinds.forEach((k: string, i: number) => assert.equal(atlas.strips[k][1], i, k));
    for (const f of ['stones.webp', 'flames.webp']) assert.ok(existsSync(`src/art/fx/rune/${f}`));
  });
});

describe('RUNE-FLOAT 2: worn runes spaced evenly, a dropped rune held where it fell, and never a rune in the panel', () => {
  it('a hero\'s n runes stand 360/n degrees apart on its orbit, the first at 0', () => {
    for (const n of [1, 2, 3]) {
      const s = evenSlots(n);
      assert.equal(s.length, n);
      s.forEach((a, i) => assert.ok(Math.abs(a - (i / n) * Math.PI * 2) < 1e-9));
    }
    // (the stones of the orbit follow the places given; the turn is shared, so they turn together)
    const a = orbitStones([1, 1], 0, true, [0, Math.PI]);
    assert.ok(Math.abs(a[0].x + a[1].x) < 1e-9, 'two runes opposite each other');
  });
  it('when one is added or taken off, the rest glide to their new spacing by the shorter way, not jump; reduced motion goes straight', () => {
    // (three runes at 0, 120, 240 degrees; the first is taken off: the two left go to 0 and 180)
    let slots = glideSlots(new Map(), [1, 2, 3], 0, false);
    const target = evenSlots(2);
    const one = glideSlots(slots, [2, 3], 33, false);
    const moved = Math.abs(one.get(2)! - (2 * Math.PI) / 3);
    assert.ok(moved > 0.01 && moved < (2 * Math.PI) / 3 - 0.01, 'a step of the way, not all of it');
    for (let t = 0; t < 40; t++) slots = glideSlots(t ? slots : one, [2, 3], 33, false);
    assert.ok(Math.abs(slots.get(2)! - target[0]) < 0.01 && Math.abs(slots.get(3)! - target[1]) < 0.01, 'there in the end');
    // (the shorter way round: from 350 degrees to 0 goes forward 10, not back 350)
    const wrap = glideSlots(new Map([[7, (350 / 180) * Math.PI]]), [7], 33, false).get(7)!;
    assert.ok(wrap > (350 / 180) * Math.PI || wrap < 0.2, 'forward over the top');
    // (a rune new to the orbit starts at its own place; reduced motion straight there)
    assert.equal(glideSlots(new Map([[1, 0]]), [1, 9], 33, false).get(9), Math.PI);
    assert.equal(glideSlots(new Map([[1, 1]]), [1], 33, true).get(1), 0);
  });
  it('a dropped rune hangs where it fell, bobbing, for as long as it waits: it no longer rises and fades on its own', () => {
    const late = dropHangAt(60000, false);
    assert.equal(late.a, 1);
    assert.ok(Math.abs(late.dy + 24) <= 3);
    assert.deepEqual(dropHangAt(5000, true), { dy: -24, s: 1, a: 1 });
    assert.ok(dropHangAt(50, false).s < 1.31 && dropHangAt(50, false).a < 1, 'it pops out of the body first');
  });
  it('the runes\' row lives over the board, never in the panel\'s bench', () => {
    const html = readFileSync('src/index.html', 'utf8');
    const band = html.indexOf('id="runeBand"');
    assert.ok(band > html.indexOf('id="runeHover"') && band < html.indexOf('id="traits"'), 'in the row over the board');
    const bench = html.slice(html.indexOf('id="benchWrap"'), html.indexOf('id="buttons"'));
    assert.ok(!bench.includes('runeBand'), 'not in the bench');
  });
});

describe('RUNE-MERGE-FLARE: a merged rune flares, then settles', () => {
  it('a bright burst, bigger and brighter for about 0.4 s, a ring rolling out and a few sparks, then eased back over about 0.6 s', () => {
    const peak = flareOf(200, 2, false)!;
    assert.ok(peak.scale > 1.25 && peak.glow > 1.8, `bigger and brighter at its peak (${peak.scale}, ${peak.glow})`);
    assert.ok(peak.ring && peak.ring.r > 14 && peak.ring.a > 0, 'a ring rolling outward');
    assert.ok(peak.sparks.length > 0 && peak.sparks.length <= 6, 'a few sparks');
    const early = flareOf(60, 2, false)!;
    assert.ok(early.ring!.r < peak.ring!.r, 'the ring grows');
    assert.ok(early.sparks.every((s, i) => Math.hypot(s.x, s.y) < Math.hypot(peak.sparks[i].x, peak.sparks[i].y)), 'the sparks fly out');
    assert.ok(flareOf(FLARE_PEAK_MS - 10, 2, false)!.scale > 1.25, 'held through the burst');
    const late = flareOf(FLARE_MS - 20, 2, false)!;
    assert.ok(late.scale < 1.01 && late.glow < 1.03 && !late.ring && !late.sparks.length, 'nearly settled');
    assert.equal(flareOf(FLARE_MS, 2, false), null, 'settled: its usual float, turn and flicker');
    assert.ok(FLARE_MS - FLARE_PEAK_MS >= 500 && FLARE_MS - FLARE_PEAK_MS <= 700, 'eased back over about 0.6 s');
  });
  it('a higher level flares a touch bigger', () => {
    assert.ok(flareOf(200, 5, false)!.scale > flareOf(200, 2, false)!.scale);
    assert.ok(flareOf(200, 5, false)!.scale - flareOf(200, 2, false)!.scale < 0.2, 'a touch');
  });
  it('reduced motion: one brief brighten, no growth, no ring, no sparks', () => {
    const f = flareOf(100, 3, true)!;
    assert.deepEqual([f.scale, f.ring, f.sparks.length], [1, null, 0]);
    assert.ok(f.glow > 1);
    assert.equal(flareOf(400, 3, true), null);
  });
});
