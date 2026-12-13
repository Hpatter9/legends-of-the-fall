import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newRun } from '../src/sim/run';
import { endOfFight } from '../src/render/battleMusic';
import { loadMeta, newMeta, pickStarter, saveMeta } from '../src/sim/meta';
import { cardDue, cardKey, dueScene, lossMoments, markCard, markSeen } from '../src/sim/sceneRules';
import { SCENES, SCENE_ORDER, type Moment } from '../src/sim/sceneScripts';
import { grantContent } from '../src/sim/contentHeroes';

// The cinematic fixes (docs/notes/scenes-fixes.md): the first-loss scene only on a final defeat, boss scenes and cards once a save, the king
// always the player (never Duchess), the Calamity's scenes after it opens, and the Calamity told without towers.

const picked = (seed = 31) => {
  const m = newMeta(seed);
  pickStarter(m, 0);
  return m;
};
const linesOf = (id: string): string[] => SCENES[id].shots.flatMap((s) => [s.caption ?? '', ...(s.lines ?? []).map((l) => l.text)]).concat(SCENES[id].title, SCENES[id].blurb);
const store = () => {
  const d: Record<string, string> = {};
  return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => void (d[k] = v) };
};

test('the first-loss scene comes with a real defeat, and every lost fight is one (TEN-LIVES: a fall the lives raise never ends the fight)', () => {
  const r = newRun(41);
  assert.equal(endOfFight(r, false), 'defeat');
  assert.deepEqual(lossMoments('end'), [{ kind: 'firstLoss' }], 'the loss is real');
});

test('every boss scene plays once a save: seen, it is not due again (new runs, retries and days alike)', () => {
  const m = picked();
  const bossy = new Set<Moment['kind']>(['bossForm', 'dailyBoss', 'elite', 'mythic', 'armyClear']);
  let n = 0;
  for (const id of SCENE_ORDER) {
    const mo = SCENES[id].moment;
    if (!bossy.has(mo.kind)) continue;
    assert.equal(dueScene(m, mo), id, id);
    markSeen(m, id);
    assert.equal(dueScene(m, mo), null, `${id} plays once`);
    assert.ok(!SCENES[id].again, `${id} is not a repeat`);
    n++;
  }
  // (CALAMITY-GONE: 25 now; its sixteen scenes, its opening, heralds, end, ascension, elite and its heralds' second forms, are gone)
  assert.ok(n > 20, `${n}`);
  // (the seen list survives a reload)
  const s = store();
  saveMeta(m, s);
  const back = loadMeta(1, s);
  for (const id of SCENE_ORDER) if (bossy.has(SCENES[id].moment.kind)) assert.equal(dueScene(back, SCENES[id].moment), null, id);
});

test('a boss’s card (the slam-down ribbon) shows once a save for each boss or named elite, and is kept across a reload', () => {
  const m = picked();
  const k = cardKey('orcWarlord');
  assert.equal(cardDue(m, k), true);
  markCard(m, k);
  markCard(m, k);
  assert.equal(cardDue(m, k), false);
  assert.equal(cardDue(m, cardKey('lichKing')), true, 'another boss has its own');
  assert.equal(cardKey('orcGrunt', 'eliteGorrak'), 'elite:eliteGorrak');
  assert.deepEqual(m.bossCards, ['orcWarlord']);
  const s = store();
  saveMeta(m, s);
  assert.deepEqual(loadMeta(1, s).bossCards, ['orcWarlord']);
  // (an old save has none, and junk is dropped)
  saveMeta({ ...m, bossCards: undefined }, s);
  assert.equal(loadMeta(1, s).bossCards, undefined);
  saveMeta({ ...m, bossCards: [3, 'orcWarlord', 'orcWarlord', null] as unknown as string[] }, s);
  assert.deepEqual(loadMeta(1, s).bossCards, ['orcWarlord']);
});

test('the king is the player: a shot about the king shows the king, never Duchess, and nothing calls her a sovereign', () => {
  const kingly = /\b(king|majesty|sovereign|sire|crown)\b|that is you/i;
  for (const id of SCENE_ORDER) {
    const sc = SCENES[id];
    const goat = Object.entries(sc.cast).find(([, c]) => c.role === 'duchess')?.[0];
    for (const s of sc.shots) {
      const on = [s.cam.on ?? []].flat();
      const kingLines = (s.lines ?? []).filter((l) => kingly.test(l.text) && !/not the king/.test(l.text) && l.who !== 'king');
      // (a line about the king, said in a close shot on the goat, would read as if she were the king)
      if (goat && on.includes(goat)) assert.deepEqual(kingLines.filter((l) => !/\bsire\b/.test(l.text)), [], `${id}: a king line on Duchess`);
    }
    for (const t of linesOf(id)) assert.ok(!/sovereign goat|goat.*\b(is|was) the king\b|duchess.*\b(is|was) the king\b/i.test(t), `${id}: ${t}`);
  }
  // (the opening's shot of the king giving his orders shows the king, drawn as the king's own unit; the goat shares only the shot where she is named as Her Grace)
  const shot = SCENES.opening.shots.find((s) => s.lines?.some((l) => /from the rear/.test(l.text)))!;
  // (a wide two-shot of the ruler and the three: the ruler is on stage, left of the heroes, and the goat does not come on in it)
  assert.ok(SCENES.opening.cast.king.x < SCENES.opening.cast.front.x && (shot.cam.x ?? 0) > SCENES.opening.cast.king.x);
  assert.ok(!(shot.acts ?? []).some((a) => a.who === 'duchess'));
  assert.equal(SCENES.opening.cast.king.role, 'unit:standKing');
});

test('a hero earned is told without towers; the old endless mode\'s and the Calamity\'s scenes are gone', () => {
  const towerish = /\b(tower|towers|floor|floors|storey|storeys|stair|stairs|staircase|climb|climbed|spire|spiral|landing|landings)\b/i;
  const told = SCENE_ORDER.filter((id) => id.startsWith('earned:'));
  for (const id of told) for (const t of linesOf(id)) assert.ok(!towerish.test(t), `${id}: ${t}`);
  // (STAND-GONE: the old endless mode's wave scenes went with it; CALAMITY-GONE: and the Calamity's, its heralds' and its acts')
  assert.ok(!SCENE_ORDER.some((id) => id.startsWith('spire:')));
  for (const id of ['gorvak', 'calamityOpens', 'thornWarden', 'malphas', 'hrungar', 'vorgrath', 'karnok', 'calamityEnds', 'ascensionOne', 'eliteMet', 'calAct1', 'calAct2']) assert.ok(!SCENES[id], id);
  for (const t of linesOf('opening')) assert.ok(!/calamity|herald|portal/i.test(t), t);
});

test('no hero joins at an old save’s tower floors: the Dread Pirate and the Tyrant come by tales', () => {
  // (SECRET-HEROES and HERO-TALES-2: wave 20 brought the Dread Pirate and wave 40 the Tyrant; A Sellsword in Chains and The Second Throne do now)
  const old = picked(44);
  old.tower = 40;
  assert.deepEqual(grantContent(old), []);
});
