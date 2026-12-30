// DEPLOY-INSPECT (docs/notes/deploy-inspect.md, `src/heroLiveRules.ts`): a tap on a hero on the deploy screen, placed or on the bench, shows
// the fight's stats panel read with no fight: its stats and power, its moves (each locked one with the level it opens at) and its runes. The
// tap-versus-drag rule (one number for both), which hero shows when, the deploy view of `liveOf`, and that reading never changes the battle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readyBattle } from './helpers';
import { addUnit, type Battle } from '../src/sim/battle';
import { ULT_LEVEL } from '../src/sim/abilities';
import { SKILL2_LEVEL, SKILL3_LEVEL } from '../src/sim/heroKits';
import { deployOf, deployShown, DRAG_PX, liveOf, movesOf, pastDrag, runesOf } from '../src/heroLiveRules';

const heroes = (b: Battle) => b.units.filter((u) => u.side === 'hero');

test('a press is a tap until it travels the drag distance; past it, it is a drag', () => {
  assert.equal(DRAG_PX, 8);
  assert.equal(pastDrag(0, 0), false);
  assert.equal(pastDrag(5, 5), false, '7 px is still a tap');
  assert.equal(pastDrag(8, 0), true);
  assert.equal(pastDrag(-6, 6), true, '8.5 px either way is a drag');
  // (the page's pointer code reads the rule, never a number of its own)
  const page = readFileSync('src/main.ts', 'utf8');
  assert.equal((page.match(/!pastDrag\(e\.clientX - d\.x, e\.clientY - d\.y\)/g) ?? []).length, 2);
  assert.doesNotMatch(page, /Math\.hypot\(e\.clientX - d\.x, e\.clientY - d\.y\) < 8/);
});

test('the chosen hero shows on the deploy screen, not while one is held and not in a fight', () => {
  assert.equal(deployShown('deploy', '12', false), '12');
  assert.equal(deployShown('deploy', null, false), null);
  assert.equal(deployShown('deploy', '12', true), null, 'a hero in the hand is moved, not read');
  assert.equal(deployShown('fight', '12', false), null, 'the fight has its own panel');
  assert.equal(deployShown('won', '12', false), null);
});

test('the deploy view: no fight tally and no marks up or down, the ultimate yet to fill, power, moves and runes', () => {
  const b = readyBattle(3);
  const [h] = heroes(b);
  h.level = 40;
  const v = deployOf(b, h, { power: 1234, worn: [{ id: 1, kind: 'ember', lv: 2 }, { id: 2, kind: 'bulwark', lv: 1 }] });
  assert.equal(v.fight, undefined, 'no tally');
  assert.ok(v.stats.length > 3 && v.stats.every((s) => s.trend === '' && s.was === undefined), 'no ▲/▼');
  assert.deepEqual(v.stats.map((s) => s.value), liveOf(b, h).stats.map((s) => s.value), 'the same numbers the fight panel reads');
  assert.equal(v.ult.meter, 0);
  assert.equal(v.ult.ready, false);
  assert.equal(v.ult.locked, false);
  assert.ok(v.notes.every((n) => !/this fight|Lives left/.test(n)));
  assert.equal(v.deploy?.power, 1234);
  assert.deepEqual(v.deploy?.runes.map((r) => r.name), ['Ember rune II', 'Bulwark rune I']);
  assert.ok(v.deploy!.runes.every((r) => r.text.length > 0));
  const slots = v.deploy!.moves.map((m) => m.slot);
  assert.ok(slots.includes('Skill 1') && slots.includes('Skill 2') && slots.includes('Ultimate') && slots.includes('Passive') && slots.includes('Trait'), slots.join());
  assert.ok(v.deploy!.moves.every((m) => !m.locked), 'a level 40 hero has every move open');
  assert.ok(v.deploy!.moves.every((m) => m.name && m.text));
});

test('a fresh hero\'s moves: its second and third skills and its ultimate locked, each with the level it opens at', () => {
  const b = readyBattle(3);
  const [h] = heroes(b);
  h.level = 1;
  const moves = movesOf(b, h);
  const of = (slot: string) => moves.find((m) => m.slot === slot);
  assert.equal(of('Skill 1')?.locked, undefined);
  assert.equal(of('Skill 2')?.locked, `Opens at Lv ${SKILL2_LEVEL}`);
  if (of('Skill 3')) assert.equal(of('Skill 3')?.locked, `Opens at Lv ${SKILL3_LEVEL}`);
  assert.equal(of('Ultimate')?.locked, `Opens at Lv ${ULT_LEVEL}`);
  const v = deployOf(b, h);
  assert.equal(v.ult.locked, true);
  assert.equal(v.ult.text, `Opens at level ${ULT_LEVEL}`);
  assert.deepEqual(v.deploy?.runes, [], 'none worn');
});

test('the traits count the heroes on the board, and the tier they make', () => {
  const b = readyBattle(3);
  for (const h of heroes(b)) {
    const traits = movesOf(b, h).filter((m) => m.slot === 'Trait');
    assert.ok(traits.length >= 1, h.def);
    assert.ok(traits.every((t) => /\d+ on the board/.test(t.text)), traits.map((t) => t.text).join(' | '));
  }
});

test('a bench hero is read from a unit made on a copy, and reading never changes the battle', () => {
  const b = readyBattle(3);
  const before = JSON.stringify(b);
  const ghost = addUnit({ ...b, units: [...b.units] }, 'wizard', -1, -1, { level: 12 }, 99);
  const v = deployOf(b, ghost, { power: 10 });
  assert.equal(v.level, 12);
  assert.ok(v.deploy!.moves.length > 0);
  for (const h of heroes(b)) deployOf(b, h, { worn: [{ id: 3, kind: 'gale', lv: 4 }] });
  assert.equal(JSON.stringify(b), before);
  assert.deepEqual(runesOf(undefined), []);
});

test('the page: the panel in the bench\'s place with "‹ Back", a tap on the same hero closes it, the ring on the hero chosen', () => {
  const page = readFileSync('src/main.ts', 'utf8');
  assert.match(page, /new HeroLivePanel\(\{\s*back: '‹ Back'/);
  assert.match(page, /if \(d\.id && d\.id === this\.chosen\) \{[^}]*this\.chosen = null;\s*\}/);
  assert.match(page, /s\.picked = b\.phase === 'fight' \? this\.hud\.picked === id : inspected !== null/);
  const css = readFileSync('src/fightHud.css', 'utf8');
  assert.match(css, /body\.deployInspect #traits, body\.deployInspect #traitLine, body\.deployInspect #relics, body\.deployInspect #benchWrap \{ display: none !important; \}/);
});

test('a tap on a stone circling a hero opens that hero\'s stats, where its rune comes off', () => {
  const float = readFileSync('src/runeFloat.ts', 'utf8');
  // (the tap hands the worn stone's hero to the page first; the sockets card only when the page declines, a drag still takes it off)
  assert.match(float, /if \(at\?\.kind && this\.hooks\.tapWorn\?\.\(at\.kind\)\) return this\.putDown\(\);\s*return at\?\.kind \? this\.openSockets\(at\.kind\) : this\.tapRune/);
  const page = readFileSync('src/main.ts', 'utf8');
  assert.match(page, /tapWorn: \(kind\) => \{[\s\S]*?this\.chosen = String\(u\.tag\);[\s\S]*?return true;/);
  // (ONE-RUNE: with a rune chosen, the stone tapped is its hero, who is given it; the panel needs no sockets card: its rune comes off there)
  assert.match(float, /if \(at\?\.kind && this\.held !== null\) return void this\.giveTo\(at\.kind\)/);
  assert.doesNotMatch(readFileSync('src/heroLive.ts', 'utf8'), /fhlSockets/);
  // (the panel offers to take a rune off only for a hero that can wear runes now)
  const b = readyBattle(3);
  const [h] = heroes(b);
  assert.equal(deployOf(b, h, { sockets: true }).deploy?.sockets, true);
  assert.equal(deployOf(b, h).deploy?.sockets, undefined);
});
