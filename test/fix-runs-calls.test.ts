// FIX-RUNS: an Eidolon's film stands still while the fight is paused or Settings is over it (docs/notes/fix-runs.md; `node tools/fix-runs/calls.mjs` plays it).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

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
  it('a call leaves nothing of the HUD’s slide behind it, film or none', () => {
    assert.match(bodyOf(call, '  private end(): void {'), /classList\.remove\('eidSoon'\)/);
  });
});
