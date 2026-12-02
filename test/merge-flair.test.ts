import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_HEROES } from '../src/sim/units';
import { CUES } from '../src/render/soundRules';
import { FAMILIES, FAMILY_OF, FLAIR_GAP, FLAIR_LEAD, FLAIR_MS, flairDelay, flairFrame, mergeFlairOf, type FlairPose } from '../src/mergeFlairRules';

// MERGE-FLAIR: every merge gets a short reaction by the hero's kind: a pose on its own sheet, a Blender strip and a sound.
const atlas = JSON.parse(readFileSync('src/art/fx/merge/atlas.json', 'utf8')) as { cell: number; ms: number; strips: Record<string, number[]> };

test('every hero kind the game has its own family in the table', () => {
  for (const kind of ALL_HEROES) assert.ok(FAMILY_OF[kind], `${kind} has no merge reaction`);
  // (nothing in the table that is not a hero)
  for (const kind of Object.keys(FAMILY_OF)) assert.ok(ALL_HEROES.includes(kind), `${kind} is not a hero`);
});

test('the owner\'s examples: robots spark and jolt, warriors salute, brawlers flex', () => {
  assert.deepEqual([mergeFlairOf('rifleBot').pose, mergeFlairOf('rifleBot').fx], ['jolt', 'sparks']);
  assert.deepEqual([mergeFlairOf('siegeBot').pose, mergeFlairOf('siegeBot').cue], ['jolt', 'crackle']);
  assert.equal(mergeFlairOf('knight').pose, 'salute');
  assert.equal(mergeFlairOf('barbarian').pose, 'flex');
  assert.equal(mergeFlairOf('kunoichi').fx, 'smoke');
  assert.equal(mergeFlairOf('shambler').fx, 'soul');
  assert.equal(mergeFlairOf('cleric').fx, 'ray');
  // (a kind the table has not met yet still reacts)
  assert.equal(mergeFlairOf('someNewHero').family, 'warrior');
});

test('every reaction\'s strip is in the Blender atlas, its sound is one of the game\'s cues, and it fits in about a second', () => {
  for (const [family, f] of Object.entries(FAMILIES)) {
    const strip = atlas.strips[f.fx];
    assert.ok(strip, `${family}: no strip ${f.fx}`);
    assert.ok(strip[2] * atlas.ms <= FLAIR_MS + 50, `${family}: the strip outlasts the reaction`);
    assert.ok(CUES[f.cue], `${family}: no cue ${f.cue}`);
  }
  assert.ok(FLAIR_MS >= 800 && FLAIR_MS <= 1200);
  // (every family is used)
  assert.deepEqual(new Set(Object.values(FAMILY_OF)), new Set(Object.keys(FAMILIES)));
});

test('Auto merge spaces its reactions out, one after another', () => {
  assert.equal(flairDelay(0), FLAIR_LEAD);
  assert.equal(flairDelay(3) - flairDelay(2), FLAIR_GAP);
  assert.ok(FLAIR_GAP >= 250);
});

test('every pose starts and ends as the hero stands, and stays within a few px', () => {
  const poses: FlairPose[] = ['jolt', 'salute', 'flex', 'cast', 'shoot', 'rattle', 'howl', 'pray', 'vanish', 'hop', 'float', 'stomp'];
  for (const pose of poses) {
    for (let i = 0; i <= 50; i++) {
      const f = flairFrame(pose, i / 50, i);
      assert.ok(Math.abs(f.lift) <= 10 && Math.abs(f.dx) <= 2 && Math.abs(f.tilt) <= 0.3 && f.scale >= 1 && f.scale <= 1.2 && f.alpha >= 0 && f.alpha <= 1, pose);
      assert.ok(f.at >= 0 && f.at <= 1, pose);
    }
    const end = flairFrame(pose, 1, 0);
    assert.ok(Math.abs(end.lift) < 0.01 && Math.abs(end.tilt) < 0.01 && end.scale === 1 && end.alpha === 1, `${pose} ends as it stands`);
  }
  // (the robot shakes; the ninja is gone in its smoke a moment)
  assert.ok(new Set([0, 1, 2, 3].map((j) => flairFrame('jolt', 0.5, j).dx)).size > 1);
  assert.equal(flairFrame('vanish', 0.4).alpha, 0);
});
