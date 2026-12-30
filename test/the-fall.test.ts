// THE FALL (docs/notes/the-fall.md): the battle that opens the game goes the same way whatever the player does or does not do: won, won, lost;
// it never stops, never drags, and touches no other fight and no save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canPlace, fight, place, startBattle, stepBattle, type Battle } from '../src/sim/battle';
import { boostOf, isBossRun, startStage, type Run } from '../src/sim/run';
import { fightSheets, foeKinds } from '../src/render/fightSheetRules';
import { orderUltimate } from '../src/sim/orders';
import { castSpell } from '../src/sim/spells';
import { armEidolon } from '../src/sim/eidolons';
import { orderEidolon } from '../src/sim/orders';
import { heroRank, holdSavesTo, newMeta, saveMeta } from '../src/sim/meta';
import { heroStats } from '../src/sim/talents';
import { levelOfKind } from '../src/sim/levels';
import { FALL_EIDOLON, FALL_FOES, FALL_KING, FALL_PARTY, FALL_SPELL, FALL_ULT, LAST_STAND_MS } from '../src/sim/theFall';
import { FALL_EVE } from '../src/sim/fallScene';
import { SCENES, sceneSeconds } from '../src/sim/sceneScripts';
import { castOf } from '../src/sim/sceneRules';
import { heroName } from '../src/sim/heroNames';
import { KING_QUESTS } from '../src/sim/kingsOwned';
import { SCHOOLS, STARTING_SCHOOLS } from '../src/sim/schools';
import { figKeyOf } from '../src/render/paintedRules';
import { PAID_RULERS, sceneRuler } from '../src/rulerRules';
import { fallDid, fallOver, FALL_TEACHES, fallDue, fallMeta, fallRun, fallTwin, fallWave } from '../src/sim/theFallRun';
import { keepLastWave, mayFightAgain } from '../src/sim/lastWave';
import { runCost } from '../src/sim/stamina';
import { STEPS } from '../src/firstStepsRules';
import { AREAS, tileAt } from '../src/sim/board';
import { rimOf } from '../src/render/landRimRules';
import { UNITS } from '../src/sim/units';

interface Play { heroes?: number; ult?: number; spell?: number; horn?: number; back?: boolean; }
const meta = fallMeta();
function setOut(run: Run, how: Play): Battle {
  const b = startStage(run);
  for (const h of run.roster.slice(0, how.heroes ?? 9)) {
    let ok = false;
    const rows = Array.from({ length: 3 }, (_, i) => (how.back ? b.board.d - 1 - i : b.board.d - 3 + i));
    for (const v of rows) for (let u = 0; u < b.board.w && !ok; u++) if (canPlace(b, h.kind, u, v, h.id)) ok = place(b, h.kind, u, v, h.id, boostOf(h, heroRank(meta, h.kind), levelOfKind(meta, h.kind), heroStats(meta, h.kind)));
  }
  assert.ok(fight(b));
  return b;
}
function playOut(b: Battle, how: Play): { b: Battle; rise: number; downs: number; called: boolean } {
  let downs = 0;
  let called = false;
  while (b.phase === 'fight') {
    assert.ok(b.t < 120_000, 'it stopped');
    const s = b.fall!;
    const waited = b.t - (s.asked ?? 0);
    if (s.ask === 'ult' && how.ult !== undefined && waited >= how.ult) orderUltimate(b, b.units.find((u) => u.def === FALL_ULT && u.side === 'hero')!.id);
    if (s.ask === 'spell' && how.spell !== undefined && waited >= how.spell) castSpell(b, FALL_SPELL, b.units.find((u) => u.side === 'foe' && u.alive)!.u, b.units.find((u) => u.side === 'foe' && u.alive)!.v);
    if (s.ask === 'horn' && how.horn !== undefined && waited >= how.horn && !called) called = orderEidolon(b, FALL_EIDOLON) !== false;
    for (const e of stepBattle(b)) if (e.kind === 'hit' && e.killed && b.units.find((u) => u.id === e.to && u.side === 'hero' && u.owner === undefined)) downs++;
  }
  return { b, rise: b.fall!.risen ?? 0, downs, called };
}
const PLAYS: Record<string, Play> = {
  'does as it is asked': { ult: 800, spell: 800, horn: 800 },
  'does nothing': {},
  'sets one hero out': { heroes: 1 },
  'sets them at the very back and dawdles': { back: true, ult: 9000, spell: 9000, horn: 20_000 },
  'casts and never blows the horn': { ult: 0, spell: 0 },
};

for (const [name, how] of Object.entries(PLAYS))
  test(`a player who ${name}: won, won, lost`, () => {
    for (const wave of [1, 2, 3]) {
      const run = fallRun(wave);
      const b = setOut(run, how);
      if (wave === 3) armEidolon(b, FALL_EIDOLON);
      const r = playOut(b, how);
      assert.equal(r.b.phase, wave === 3 ? 'lost' : 'won');
      if (wave === 3) {
        assert.ok(r.b.t - r.rise <= LAST_STAND_MS + 1500, `the last stand took ${r.b.t - r.rise}`);
        assert.equal(r.b.lives!.left, 0);
      } else assert.equal(r.downs, 0, 'nobody falls before the last wave');
      assert.ok(b.t <= [0, 33_000, 60_000, 72_000][wave], `wave ${wave} took ${b.t}`);
    }
  });

test('the same play plays the same', () => {
  const once = () => { const b = setOut(fallRun(3), {}); playOut(b, {}); return JSON.stringify(b.units.map((u) => [u.def, u.hp, u.u, u.v, u.diedAt])); };
  assert.equal(once(), once());
});

test('the script is read by no other fight', () => {
  assert.equal(startBattle(1, ['skeleton']).fall, undefined);
});

test('only a save that has chosen no king is shown it, and once', () => {
  const m = newMeta(5);
  m.king = { xp: 0, owned: [] };
  assert.ok(fallDue(m));
  m.fall = { wave: 3 };
  assert.ok(fallDue(m));
  assert.equal(fallWave(m), 3);
  m.fall = { done: true };
  assert.ok(!fallDue(m));
  assert.ok(!fallDue({ king: { xp: 0, owned: ['iron_stag'] } }));
  assert.ok(!fallDue({}));
  assert.equal(fallWave({ fall: { wave: 99 } }), 3);
});

test('while it is on only the player\'s own save may be written', () => {
  const kept = newMeta(5);
  const wrote: string[] = [];
  const store = { setItem: (_k: string, v: string) => void wrote.push(v) };
  holdSavesTo(kept);
  saveMeta(fallMeta(), store);
  assert.equal(wrote.length, 0);
  saveMeta(kept, store);
  holdSavesTo(null);
  saveMeta(newMeta(6), store);
  assert.equal(wrote.length, 2);
});

test('its foes and heroes are among the sheets got ready, and the last wave is a boss\'s', () => {
  const run = fallRun(3);
  assert.deepEqual(foeKinds(run), [...FALL_FOES]);
  const sheets = new Set(fightSheets(run));
  for (const k of FALL_FOES) assert.ok(sheets.has(UNITS[k].sheet), k);
  assert.ok(isBossRun(run) && !isBossRun(fallRun(1)) && !isBossRun(fallRun(2)));
});

test('the twin comes once, for the second wave, and opened again at the third the two are one', () => {
  const run = fallRun(2);
  assert.equal(run.roster.length, 5);
  fallTwin(run);
  assert.equal(run.roster.length, 5);
  const third = fallRun(3);
  assert.equal(third.roster.length, 4);
  assert.deepEqual(third.roster.map((h) => h.grade).sort(), [3, 3, 3, 4]);
});

test('it costs no stamina and its last wave is not offered again', () => {
  const run = fallRun(3);
  assert.equal(runCost(run.mode!, 3), 0);
  assert.ok(!keepLastWave(run));
  assert.ok(!mayFightAgain(run));
});

test('what the player did in it with their own hand the first run does not teach again; skipped at once, it teaches everything', () => {
  for (const id of FALL_TEACHES) assert.ok(STEPS.some((s) => s.id === id), id);
  const m = newMeta(5);
  m.firstSteps = { done: [] };
  fallDid(m, 'place');
  fallDid(m, 'place');
  fallDid(m, 'merge');
  fallOver(m);
  assert.deepEqual(m.fall, { done: true });
  assert.deepEqual(m.firstSteps.done, ['place', 'merge']);
  const skipped = newMeta(6);
  skipped.firstSteps = { done: [] };
  fallOver(skipped);
  assert.deepEqual(skipped.firstSteps.done, []);
});

test('it stands in a keep: walls along both far sides, one gate, its floor level; no run ever draws that place', () => {
  for (const wave of [1, 2, 3]) {
    const { board } = startStage(fallRun(wave));
    assert.equal(board.area, wave === 3 ? 'keepAfire' : 'keep');
    assert.ok(board.tiles.every((t) => t.h === tileAt(board, 0, 0)!.h && !t.rock && !t.ground));
    const rim = rimOf(board);
    assert.ok(rim.filter((t) => t.h > board.tiles[0].h + 4).length > 20, 'the walls');
    assert.equal(rim.flatMap((t) => t.pieces).filter((p) => /^postern/.test(p.name)).length, 1);
  }
  assert.ok(!(AREAS as readonly string[]).some((a) => /keep/.test(a)));
});

test('in the last stand one ultimate at most is ready, and the paladin is the last to fall', () => {
  const b = setOut(fallRun(3), {});
  const own = () => b.units.filter((u) => u.side === 'hero' && u.owner === undefined && u.alive);
  let last = '';
  while (b.phase === 'fight') {
    stepBattle(b);
    if (own().length) last = own().map((u) => u.def).join();
    assert.ok(own().filter((u) => (u.charge2 ?? 0) >= 100).length <= 1);
  }
  assert.equal(last, 'paladin');
});

test('the boss\'s bar is laid by where the top bar rests, not where an Eidolon\'s film has slid it (it stood off the screen after every film)', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /const top = atRest\(\$\('top'\)\);/);
  assert.match(main, /const panelTop = atRest\(\$\('panel'\)\)\.top;/);
});

test('its king is one the player wins later by play, not one of the first three nor one sold', () => {
  assert.ok(KING_QUESTS[FALL_KING], 'won by a quest');
  assert.ok(!STARTING_SCHOOLS.includes(FALL_KING as never));
  assert.ok(!PAID_RULERS[FALL_KING]);
  assert.ok(SCHOOLS[FALL_KING].spells.includes(FALL_SPELL), 'and the spell taught is of his own school');
});

test('the talk before it is short, is spoken by the Fall\'s own king and four, and keeps that king whoever the player rules as', () => {
  assert.ok(sceneSeconds(FALL_EVE) >= 25 && sceneSeconds(FALL_EVE) <= 55, `${sceneSeconds(FALL_EVE)} s`);
  const cast = castOf(FALL_EVE, { party: ['knight', 'archer'] });
  assert.deepEqual(['karim', 'kenji', 'malia', 'gabriela'].map((id) => cast[id].kind), [...FALL_PARTY]);
  for (const id of ['karim', 'kenji', 'malia', 'gabriela']) assert.equal(cast[id].name, heroName(cast[id].kind!), id);
  const said = new Set(FALL_EVE.shots.flatMap((s) => (s.lines ?? []).map((l) => l.who)));
  for (const id of Object.keys(FALL_EVE.cast)) assert.ok(said.has(id), `${id} speaks`);
  for (const s of FALL_EVE.shots) for (const l of s.lines ?? []) assert.ok(l.text.length <= 100, l.text);
  assert.equal(sceneRuler(FALL_EVE.cast, 'sun_viper'), FALL_KING);
  assert.equal(figKeyOf(FALL_EVE.cast.king, cast.king), `king:${FALL_KING}`);
  // (every other scene's king is still the player's)
  assert.equal(sceneRuler(SCENES.opening.cast, 'sun_viper'), 'sun_viper');
});

test('INTRO-AFTER: the talk, the battle, then the intro film, which takes the place of the ending\'s name, then the king\'s pick', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  const end = main.slice(main.indexOf('private async endFall('), main.indexOf('private fallAgain('));
  const order = ['fallEnding(full, !!film)', 'fallOver(f.kept)', 'markFilm(f.kept, film.name)', 'saveMeta(f.kept)', 'playStory(film, true)', 'this.dress(f.kept)', 'this.choose(', 'this.fall = null', 'this.newBattle()'].map((w) => end.indexOf(w));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), order.join());
  // (the Fall is on till its board is gone: put off sooner, the lost board was settled under the film or the king's pick as the player's own loss, card and pay)
  const start = main.slice(main.indexOf('    if (falls) {'), main.indexOf('} else firstSession'));
  assert.ok(start.includes('fallEve()') && !start.includes('this.opening('), 'no film before it');
});
