// FIX-RUNS: an Eidolon's film stands still while the fight is paused or Settings is over it (docs/notes/fix-runs.md; `node tools/fix-runs/calls.mjs` plays it).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { addUnit, startBattle, stepBattle, type Battle, type BattleEvent } from '../src/sim/battle';
import { bareBoard } from './bare';
import { armEidolon, canCallEidolon, hornBlown } from '../src/sim/eidolons';
import { startedMeta, type Meta } from '../src/sim/meta';
import { orderEidolon } from '../src/sim/orders';
import { bindEidolon, HORN_FULL, hornReady, readEidolons, seenCall, strikeLanded } from '../src/sim/warHorn';

import { TAP_ON_MS } from '../src/eidolonRules';

const main = readFileSync('src/main.ts', 'utf8');
const call = readFileSync('src/eidolonCall.ts', 'utf8');
const bodyOf = (s: string, head: string): string => {
  const at = s.indexOf(head);
  assert.ok(at >= 0, head);
  return s.slice(at, s.indexOf('\n  }\n', at));
};

describe('FIX-RUNS: a call under a pause', () => {
  it('a paused fight asks the call to hold: its frames stop there, so nothing else would', () => {
    assert.match(bodyOf(main, "private pauseFight(why: 'player' | 'tips' | 'settings'"), /this\.paused = why;\s+this\.eid\.hold\(\);/);
  });
  it('held, the film stops, its music goes and the battle’s own is let up', () => {
    const hold = bodyOf(call, '  hold(): void {');
    for (const x of [/p\.film\.pause\(\)/, /scoreOff\(\)/, /this\.hush\(p, false\)/]) assert.match(hold, x);
  });
  it('every full-screen show of a fight that stands over Settings stands aside while it is open', () => {
    const files = readdirSync('src').filter((f) => f.endsWith('.css'));
    const css = files.map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n');
    const aside = /body\.settingsUp :is\(([^)]*)\) \{ opacity: 0 !important; \}/.exec(css)?.[1].split(', ') ?? [];
    for (const l of ['.ecLayer', '.umLayer', '.bmLayer', '.hfLayer', '.tcLayer', '.dsVeil', '.beLayer']) {
      assert.ok(aside.includes(l), l);
      assert.match(css, new RegExp(`\\${l} \\{[^}]*position: fixed`), `${l} is still a layer of the page`);
    }
  });
  it('no Eidolon is armed for a duel, whichever way its fight is first seen', () => {
    assert.match(main, /if \(!this\.b\.duel\) this\.eid\.arm\(/);
    assert.match(bodyOf(call, '  see(b: Battle): void {'), /b\.phase === 'fight' && !b\.eidolon && !b\.duel/);
  });
  it('a new board puts the horn’s ring away, and a pick still waiting', () => {
    assert.match(bodyOf(call, '  see(b: Battle): void {'), /this\.pickWait = false;\s+if \(this\.fan\.open\) this\.fan\.close\(\);/);
  });
  it('a finger tapping on as a skip ends the call never reaches the board under it; the fight then takes taps again', () => {
    assert.match(bodyOf(call, '  private skip(): void {'), /classList\.add\('tapOn'\);\s+setTimeout\(\(\) => this\.layer\.classList\.remove\('tapOn'\), TAP_ON_MS\);/);
    assert.ok(TAP_ON_MS >= 300 && TAP_ON_MS <= 600);
    assert.match(readFileSync('src/eidolons.css', 'utf8'), /\.ecLayer\[data-stage='out'\]:not\(\.tapOn\) \{ pointer-events: none; \}/);
  });
  it('a hero’s stats left open never pause another battle', () => {
    assert.match(bodyOf(readFileSync('src/fightHud.ts', 'utf8'), '  build(b: Battle): boolean {'), /if \(this\.b && this\.b !== b\) this\.pick\(null\);\s+this\.b = b;/);
  });
  it('a call leaves nothing of the HUD’s slide behind it, film or none', () => {
    assert.match(bodyOf(call, '  private end(): void {'), /classList\.remove\('eidSoon'\)/);
  });
});

describe('FIX-RUNS: the War Horn is spent as the strike lands', () => {
  /** A save with the horn full, and a fight armed by it. */
  const begin = (seed: number): { m: Meta; b: Battle } => {
    const m = startedMeta(seed);
    bindEidolon(m, 'askel');
    return { m, b: again(m, seed) };
  };
  const again = (m: Meta, seed: number): Battle => {
    const b = startBattle(seed);
    bareBoard(b);
    b.units = [];
    b.phase = 'fight';
    addUnit(b, 'knight', 3, 9);
    addUnit(b, 'lichKing', 5, 1, { hp: 8 });
    if (hornReady(m)) armEidolon(b, 'askel');
    return b;
  };
  /** What a page that closes now would find when it opens again. */
  const kept = (m: Meta) => readEidolons(JSON.parse(JSON.stringify(m.eidolons)))!;

  it('closed before the strike, the horn is as it was: the wave fought again may blow it, its first film still to be seen', () => {
    const { m, b } = begin(11);
    stepBattle(b);
    assert.ok(orderEidolon(b, 'askel'));
    assert.ok(hornBlown(b) && !canCallEidolon(b), 'blown: it cannot be blown again under its film');
    m.eidolons = kept(m);
    assert.equal(m.eidolons.horn, HORN_FULL);
    assert.equal(m.eidolons.calls, undefined);
    assert.equal(seenCall(m, 'askel'), false);
    const c = again(m, 11);
    assert.ok(canCallEidolon(c));
    assert.ok(!hornBlown(c));
  });
  it('once the strike has landed it is spent, once, and stays so in the wave fought again', () => {
    const { m, b } = begin(11);
    stepBattle(b);
    orderEidolon(b, 'askel');
    let landed = 0;
    for (let i = 0; i < 40; i++) if (strikeLanded(m, stepBattle(b))) landed++;
    assert.equal(landed, 1);
    assert.ok(hornBlown(b));
    m.eidolons = kept(m);
    assert.deepEqual([m.eidolons.horn, m.eidolons.calls, seenCall(m, 'askel')], [0, 1, true]);
    assert.equal(canCallEidolon(again(m, 11)), false);
  });
  it('an old save closed under a film, its horn emptied as it was blown, loads as it is and is given nothing', () => {
    const old = readEidolons({ horn: 0, bound: ['askel'], chosen: 'askel', calls: 3, seen: ['askel'], confirmed: true })!;
    assert.deepEqual(old, { horn: 0, bound: ['askel'], chosen: 'askel', calls: 3, seen: ['askel'], confirmed: true });
    const m = startedMeta(3);
    m.eidolons = old;
    assert.equal(strikeLanded(m, [{ kind: 'eidolon', id: 'askel', phase: 'call' } as BattleEvent]), false, 'nor is an empty horn blown twice');
    assert.equal(m.eidolons.calls, 3);
  });
  it('the page spends it there and nowhere else, whatever has become of the show, and saves at once', () => {
    assert.match(bodyOf(call, '  noteEvents(b: Battle'), /if \(strikeLanded\(this\.opts\.meta\(\), events\)\) this\.opts\.save\(\);\s+const p = this\.p;/);
    assert.equal(call.match(/strikeLanded\(/g)?.length, 1);
    assert.doesNotMatch(call, /blowHorn|noteSeen/);
  });
});
