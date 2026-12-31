// KEEP-EVE (docs/notes/the-fall.md, "Their own keep"): between a new game's choosing and its first army come the talk and the camp, and nothing marches
// until the player says so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KEEP_EVE_LINES, keepEve } from '../src/sim/keepScene';
import { CHAPEL_ROWS as CHAPEL } from '../src/sim/starter';
import { castOf, namesOf } from '../src/sim/sceneRules';
import { direct } from '../src/sim/cineDirector';

const nine = CHAPEL.flatMap((r) => [...r.heroes]);
const lines = JSON.parse(readFileSync('docs/lines/new-lines.json', 'utf8')).keep_eve;

test('each of the nine has a line of their own, and any three make a short talk', () => {
  assert.deepEqual([...nine].sort(), Object.keys(KEEP_EVE_LINES).sort());
  assert.equal(new Set(Object.values(KEEP_EVE_LINES)).size, 9);
  assert.deepEqual({ ...KEEP_EVE_LINES }, lines.heroes);
  for (const a of CHAPEL[0].heroes) for (const b of CHAPEL[1].heroes) for (const c of CHAPEL[2].heroes) {
    const s = keepEve([a, b, c]);
    const said = s.shots.flatMap((x) => x.lines ?? []);
    assert.deepEqual(said.filter((l) => l.who === a || l.who === b || l.who === c).map((l) => l.text), [a, b, c].map((k) => KEEP_EVE_LINES[k]));
    assert.deepEqual(said.filter((l) => l.who === 'king' || l.who === 'narrator').map((l) => l.text), lines.says);
    const cast = castOf(s, { party: [a, b, c] });
    for (const k of [a, b, c]) assert.equal(cast[k].kind, k);
    assert.ok(Object.values(namesOf(cast)).every(Boolean));
    assert.equal(direct(s).shots.flatMap((x) => x.lines ?? []).length, said.length);
  }
});

test('no word in it calls the ruler a king or a queen: either may rule', () => {
  for (const t of [...lines.says, ...Object.values(lines.heroes as Record<string, string>)]) assert.doesNotMatch(t, /\b(king|queen|lord|lady|sire|majesty)\b/i);
});

test('the first run waits at the camp for the word, and sets out on its army\'s film', () => {
  const m = readFileSync('src/main.ts', 'utf8');
  const end = m.slice(m.indexOf('private async endFall('), m.indexOf('private fallAgain('));
  const order = ['await this.choose(0', 'saveRun(this.run)', 'await this.keepEve()', 'this.newBattle()', 'this.home.open()', "steadyMusic(false, 'fall')"].map((w) => end.indexOf(w));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), order.join());
  assert.match(m, /private resume\(\): void \{\n\s*const r = loadRun\(\);\n[^\n]*\n\s*if \(this\.meta\.firstMarch\) \{\n\s*delete this\.meta\.firstMarch;\n\s*saveMeta\(this\.meta\);\n\s*this\.setsOut = true;/);
  // (any other run begun from the camp ends the waiting)
  assert.match(m, /delete this\.meta\.firstMarch;\n\s*saveMeta\(this\.meta\);\n\s*saveRun\(run\);\n\s*this\.setsOut = true;/);
  const h = readFileSync('src/home.ts', 'utf8');
  assert.match(h, /waits \? 'March out' : 'Choose your battle'/);
  assert.match(h, /if \(has && !waits\) \{/);
});
