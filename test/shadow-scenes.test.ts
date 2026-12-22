// SHADOW-SCENES (docs/notes/shadow-scenes.md): the rules the live shadow play is staged by.
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { SCENES, type Shot } from '../src/sim/sceneScripts';
import { direct } from '../src/sim/cineDirector';
import { castOf } from '../src/sim/sceneRules';
import { UNITS } from '../src/sim/units';
import sheets from '../src/art/units/sheets.json';
import awakened from '../src/art/awakened/manifest.json';
import { HAND_LIGHT } from '../src/render/shadowHand';
import { LAND_TINTS } from '../src/render/shadowTints';
import { AREAS } from '../src/sim/board';
import { PAINTED_PLACES } from '../src/render/paintedRules';
import { actorsAt, lineStart, shotLength } from '../src/render/sceneClock';
import {
  actingAt, AWAKE_HEADS, bodyAt, burstOf, CUTS, cutOf, EYES, framingOf, gestureAt, headOf, HEADS, ownCut, keepsClose, LAND_LOOK, lightAt, opening, PACE_S, playsFor, poseSince, riseAt, RISE_S, rowOf, seatOf, sinkAt, SINK_S, spread, toldOf, TURN_S, turnAt,
} from '../src/render/shadowRules';

test('every land and painted place has a window of its own', () => {
  for (const a of [...AREAS, ...PAINTED_PLACES.map((p) => `place:${p}`)]) assert.ok(LAND_LOOK[a] && LAND_TINTS[a], a);
  const looks = Object.values(LAND_LOOK).map((l) => JSON.stringify([l.pat, l.cell, l.k, l.pal]));
  assert.equal(new Set(looks).size, looks.length);
});

test('no two figures on the picture stand over one another, and those off it are left alone', () => {
  const figs = [{ x: 300, l: 90, r: 60 }, { x: 320, l: 70, r: 110 }, { x: 900, l: 50, r: 50 }];
  const by = spread(figs, 720);
  const at = figs.map((f, i) => f.x + by[i]);
  assert.ok(at[1] - figs[1].l >= at[0] + figs[0].r - 1);
  assert.equal(by[2], 0);
  assert.ok(at[0] - figs[0].l >= -1 && at[1] + figs[1].r <= 721);
});

test('a fall stays down, a walk goes round, a blow draws back slowly and ends at its last frame', () => {
  assert.deepEqual([actingAt('dead', 99, 6).a, actingAt('dead', 99, 6).b], [5, 5]);
  assert.ok(actingAt('walk', 50.03, 8).b < 8);
  assert.equal(actingAt('attack', 0.3, 5).a, 0);
  assert.equal(actingAt('attack', playsFor('attack', 5) - 0.01, 5).a, 4);
  assert.equal(actingAt('dead', 0, 6, true).a, 5);
});

test('a pose is played from the nearest row the sheet has', () => {
  const only = (...r: string[]) => (x: string) => r.includes(x);
  assert.equal(rowOf({ pose: 'cast', walking: false }, only('idle', 'attack')), 'attack');
  assert.equal(rowOf({ pose: 'down', walking: false }, only('idle', 'hurt')), 'hurt');
  assert.equal(rowOf({ pose: 'strike', walking: true }, only('idle', 'walk', 'attack')), 'walk');
  assert.equal(rowOf({ pose: 'strike', walking: false }, only('idle')), 'idle');
});

test('a turn goes edge on and comes round; a close figure rises past its mark, and sinks out of sight', () => {
  assert.equal(turnAt(0), -1);
  assert.ok(Math.abs(turnAt(TURN_S / 2)) < 0.01);
  assert.ok(Math.abs(turnAt(TURN_S) - 1) < 1e-9);
  assert.equal(riseAt(0), 0);
  assert.equal(riseAt(RISE_S), 1);
  assert.ok(Math.max(...Array.from({ length: 50 }, (_, i) => riseAt((i / 50) * RISE_S))) > 1);
  assert.equal(sinkAt(SINK_S), 0);
});

test('a close-up is not held through a long line, but one who is only heard stays', () => {
  assert.equal(keepsClose('close', true, 1, 8), true);
  assert.equal(keepsClose('close', true, 3, 8), false);
  assert.equal(keepsClose('close', true, 3, 3.5), true);
  assert.equal(keepsClose('close', false, 7, 8), true);
});

test('the one speaking steps up, raises what it carries, and steps back in a long line; a shout is a blow', () => {
  assert.ok(gestureAt(PACE_S / 2, 7, undefined).walking);
  assert.equal(gestureAt(2, 7, undefined).step, 1);
  assert.ok(Array.from({ length: 40 }, (_, i) => gestureAt(1 + i * 0.1, 7, undefined).raise).some((r) => r === 1));
  assert.ok(gestureAt(6.95, 7, undefined).step < 0.2);
  assert.ok(gestureAt(1, 4, 'shout').blow >= 0);
});

test('those on the stage as a film opens walk on, and are there before its first line is over', () => {
  assert.ok(opening(0, 0) > 100);
  assert.equal(opening(0, 3), 0);
  assert.equal(opening(1, 0), 0);
});

test('the window is lit pane by pane, bursts, and goes out as the film ends', () => {
  const at = (o: object) => lightAt({ sinceLand: 9, shotT: 1, left: 5, fx: [], shout: -1, burst: -1, clock: 3, last: false, still: false, ...o });
  assert.ok(at({ sinceLand: 0.2 }).reveal < at({}).reveal);
  assert.ok(at({ burst: 0.1 }).ring > 0 && at({ burst: 0.1 }).white > 0);
  assert.equal(at({ last: true, left: 0 }).gain, 0);
  assert.deepEqual([at({ still: true, burst: 0.1 }).ring, at({ still: true, burst: 0.1 }).white, at({ still: true, sinceLand: 0 }).reveal > 1], [-1, 0, true]);
});

test('with reduced motion a close figure does not move', () => {
  assert.deepEqual(bodyAt(1, 5, true, undefined, 'strike', 0.4, 3, true), bodyAt(2, 9, true, undefined, 'cast', 1, 3, true));
});

test('the Eidolon a line names is the one whose shadow rises', () => {
  assert.equal(toldOf('Nivra, the Rime Wyrm.'), 'eidolon:nivra');
  assert.equal(toldOf('We march at dawn.'), null);
});

test('every foe with burning eyes is a fighter of the game, and they are in its picture', () => {
  for (const [k, e] of Object.entries(EYES)) {
    assert.ok(UNITS[k], k);
    for (const [x, y] of e.at) assert.ok(x > 0 && x < 1 && y > 0 && y < 0.5, k);
  }
});

test('every scripted scene can be staged: each line framed on somebody or on the land, with sound numbers', () => {
  const players = { party: ['knight', 'peasant', 'samurai', 'cleric', 'wizard'] } as never;
  let lines = 0;
  for (const written of Object.values(SCENES)) {
    const s = direct(written, { calm: false });
    const cast = castOf(s, players);
    s.shots.forEach((shot: Shot, i) => {
      const len = shotLength(shot);
      const acts = actorsAt(s, { shot: i, beat: 0, t: 0, shotT: len });
      const shown = Object.keys(acts).filter((id) => acts[id].visible);
      for (let b = 0; b <= (shot.lines?.length ?? 0); b++) {
        const f = framingOf(s, shot, b, shown, (id) => acts[id].x, (id) => !!cast[id]);
        assert.ok(Number.isFinite(f.x) && f.span > 0 && f.h > 0.1 && f.h < 0.5, `${s.id} ${i}`);
        lines++;
      }
      for (const id of shown) assert.ok(poseSince(s, { shot: i, shotT: len }, id, lineStart) >= 0);
      assert.ok(burstOf(shot, 0.5, (l) => lineStart(shot, l)) <= 0.5);
    });
  }
  assert.ok(lines > 1000, String(lines));
});

test('every hero and every foe has a figure to be cut from paper: its own battle sheet, standing and walking', () => {
  const known = { ...sheets, ...awakened.layouts } as Record<string, { counts: Record<string, number> }>;
  const short = Object.entries(UNITS).filter(([, u]) => !known[u.sheet]?.counts.idle || !known[u.sheet]?.counts.walk).map(([k]) => k);
  // (the sentry is a standing weapon, and never walks)
  assert.deepEqual(short, ['sentry']);
});

test('over a shoulder, the one listening is one of those the camera is on, not a foe who happens to stand by', () => {
  const s = direct(SCENES['clear:undead'], { calm: false });
  const at = s.shots.findIndex((q) => q.angle === 'ots' && q.subject === 'mate');
  assert.ok(at >= 0);
  const f = framingOf(s, s.shots[at], 0, ['boss', 'hero', 'mate', 'duchess'], (id) => s.cast[id].x, () => true);
  assert.deepEqual(f.close.map((c) => c.who), ['hero', 'mate']);
});

test('a talk is never one picture from end to end, and two lines running do not begin alike', () => {
  for (let b = 0; b < 6; b++) {
    assert.ok(new Set([0.1, 3.2, 8].map((t) => seatOf(b, t, 9))).size === 3, String(b));
    assert.notEqual(seatOf(b, 0, 9), seatOf(b + 1, 0, 9));
  }
  assert.equal(seatOf(1, 3, 3.5), 'whole');
});

test('one who fills the picture alone is seen three ways in a long line', () => {
  for (const first of ['whole', 'waist', 'face'] as const) assert.ok(new Set([0.1, 3, 8].map((t) => cutOf(first, t, 9))).size >= (first === 'whole' ? 2 : 3), first);
});

test('a letter spoken of is seen', () => assert.equal(toldOf('He wrote to ask if we had lived.'), 'letter'));

test('a head set by eye is a real hero\'s, on its painting, and an awakened hero has its own', () => {
  for (const [table, pre] of [[HEADS, ''], [AWAKE_HEADS, 'awakened-']] as const) {
    for (const [id, [x, y]] of Object.entries(table)) {
      assert.ok(existsSync(`src/art/heroes/${pre}${id}.webp`), pre + id);
      assert.ok(x > 0 && x < 1 && y >= 0 && y < 0.5, pre + id);
    }
  }
  assert.notDeepEqual(headOf('hero:reaper'), headOf('awake:reaper'));
  assert.equal(headOf('hero:knight'), undefined);
});

test('one cut otherwise has the picture it is cut from, and its openings if they are drawn by hand', () => {
  for (const [key, c] of Object.entries(CUTS)) {
    if (c.from) assert.ok(existsSync(c.from.replace('ui/shadow/', 'src/art/shadow/').replace('ui/crown-terrace/', 'src/art/crown-terrace/')), key);
    const hand = HAND_LIGHT[key];
    assert.equal(!!hand, !!c.hand, key);
    // (every place in it lies on the painting)
    for (const path of hand ? [hand.open, hand.shut] : []) {
      const n = (path.match(/[\d.]+/g) ?? []).map(Number);
      n.forEach((v, i) => !path.includes('A') && assert.ok(v <= (i % 2 ? 100 : 50), `${key} ${v}`));
    }
  }
  // (a Mythic's awakened picture has its own ground too)
  assert.equal(ownCut('awake:vael'), ownCut('hero:vael'));
  assert.equal(ownCut('awake:juggernaut'), undefined);
});
