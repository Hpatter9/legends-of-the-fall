import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mayTeach, waitsForCall } from '../src/callHoldRules';
import type { BattleEvent } from '../src/sim/battle';

const ev = (e: object): BattleEvent => e as BattleEvent;

test("what has a card or a cut-in of its own waits for an Eidolon's call; a warning does not", () => {
  for (const e of [{ kind: 'bossSig', phase: 'warn' }, { kind: 'phase' }, { kind: 'duchess' }, { kind: 'comboCast' }, { kind: 'climb' }]) assert.ok(waitsForCall(ev(e)), e.kind);
  // (a life spent and the foes tiring are warnings; a blow and a signature landing have nothing to show twice)
  for (const e of [{ kind: 'life' }, { kind: 'tire' }, { kind: 'hit' }, { kind: 'end' }, { kind: 'bossSig', phase: 'land' }]) assert.ok(!waitsForCall(ev(e)), e.kind);
});

test('a card that stops the fight to teach opens over nothing, a short call included', () => {
  const free = { held: false, boss: false, ult: false, call: false, taunt: false };
  assert.ok(mayTeach(free));
  for (const k of Object.keys(free)) assert.ok(!mayTeach({ ...free, [k]: true }), k);
});

test('the page asks for the whole call, its landing included, wherever a card or a bubble could rise in a fight', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  // (`eid.long` is false through a short call: only the fight's speed may ask it)
  for (const line of main.split('\n').filter((l) => l.includes('eid.long'))) assert.match(line, /showing|momentSpeed/, line.trim());
  for (const [what, ask] of [
    ['a tutorial', /bindTutorials\(.*this\.eid\.playing\);/],
    ['a bubble', /muteQuips\(\(\) => this\.eid\.playing\)/],
    ["the Decree's card", /teach\(\)\) return this\.showDecreeCard/],
    ['what teaches', /mayTeach\(\{.*call: this\.eid\.playing/],
    ['a coach mark', /const held = this\.sceneHold.*this\.eid\.playing;/],
    ['what waits', /if \(this\.eid\.playing\) this\.afterCall\.push\(\.\.\.events\.filter\(waitsForCall\)\)/],
  ] as const) assert.match(main, ask, what);
  // (FIRST-HOUR-4: a wave's tips are told on the deploy screen alone: none can rise in a fight)
  assert.doesNotMatch(main, /showWaveTips/);
  // (each thing that waits is shown when the call is over)
  const due = main.slice(main.indexOf('const due = this.afterCall'), main.indexOf('const due = this.afterCall') + 900);
  for (const f of ['startPhase', 'bossm.note', 'greetDuchess', 'playComboMega', 'roadBeat']) assert.ok(due.includes(f), f);
});
