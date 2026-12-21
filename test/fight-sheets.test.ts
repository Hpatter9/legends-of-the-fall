// FIX-SPEED (docs/notes/fix-speed.md): `fightSheets` names every sheet a run can put on the board. Each army's whole run is played here by
// the greedy player, and every unit that was ever in a fight (the heroes hired, the foes of each wave, whatever was raised or called in)
// must be drawn from a sheet the rule named before the run's first fight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES } from '../src/sim/armies';
import { autoDeploy, autoRound } from '../src/sim/autoplay';
import { fight, stepBattle, type Battle } from '../src/sim/battle';
import { startedMeta } from '../src/sim/meta';
import { armyRun, finish, startStage, type Run } from '../src/sim/run';
import { ALL_HEROES, UNITS } from '../src/sim/units';
import { CALLED_BY, fightSheets, foeKinds, heroSheets, unitSheet } from '../src/render/fightSheetRules';
import { rearView } from '../src/render/heroFacing';
import layout from '../src/art/units/sheets.json';
import awakened from '../src/art/awakened/manifest.json';

const KNOWN = new Set([...Object.keys(layout), ...Object.keys(awakened.layouts)]);

/** Play one wave to its end, keeping every kind and grade that was ever on the board. */
function playSeen(b: Battle, seen: Map<string, { kind: string; grade: number; hero: boolean }>): void {
  const note = (): void => {
    for (const u of b.units) seen.set(`${u.def}/${u.grade ?? 1}/${u.side}`, { kind: u.def, grade: u.grade ?? 1, hero: u.side === 'hero' && u.tag !== undefined && u.owner === undefined });
  };
  note();
  for (let i = 0; i < 4000 && b.phase === 'fight'; i++) {
    stepBattle(b);
    if (i % 5 === 0) note();
  }
  note();
}

test('every unit of every army\'s run is drawn from a sheet the rule named before the run began', () => {
  ARMIES.forEach((army, n) => {
    // (a party that calls things up: the Beastmaster's wolves, the Druid's treant, the Reaper's wraith, the Illusionist's decoys)
    const party = ['beastmaster', 'druid', 'reaper', 'illusionist', 'samuraiCommander', 'knight', 'cleric'].filter((k) => ALL_HEROES.includes(k));
    const meta = startedMeta(11 + n);
    meta.unlocked = [...new Set([...meta.unlocked, ...party])];
    meta.party = party.slice(0, 5);
    const run: Run = armyRun(100 + n, army.id, party.slice(0, 5));
    const named = new Set(fightSheets(run));
    const seen = new Map<string, { kind: string; grade: number; hero: boolean }>();
    for (let wave = 0; wave < 40 && !run.over; wave++) {
      autoRound(run, meta);
      const b = startStage(run);
      autoDeploy(b, run, meta);
      fight(b);
      playSeen(b, seen);
      // (each wave counted won whatever its end, so every wave of the army is played)
      finish(run, true, 3);
    }
    assert.ok(seen.size > 8, `${army.id}: a run was played`);
    for (const u of seen.values()) {
      const sheet = unitSheet(u.kind, u.grade, u.hero);
      assert.ok(named.has(sheet), `${army.id}: ${u.kind} (grade ${u.grade}) is drawn from ${sheet}, which the rule did not name`);
      assert.ok(named.has(rearView(sheet)), `${army.id}: ${u.kind}'s view from behind`);
    }
  });
});

test('the rule names what bosses call in, a hero\'s forms and awakened looks, and only sheets the game has', () => {
  for (const army of ARMIES) {
    const run = armyRun(5, army.id, ['knight', 'kitsune', 'werewolf', 'druid', 'wizard'].filter((k) => ALL_HEROES.includes(k)));
    const foes = foeKinds(run);
    for (const [boss, called] of Object.entries(CALLED_BY)) if (foes.includes(boss)) assert.ok(foes.includes(called), `${boss} calls ${called}`);
    for (const s of fightSheets(run, () => 2)) assert.ok(KNOWN.has(s), `${army.id}: ${s} is a sheet the game has`);
    // (a run's set is a small part of the game's sheets: the point of loading it first)
    assert.ok(fightSheets(run).length < KNOWN.size / 3, `${army.id}: ${fightSheets(run).length} of ${KNOWN.size}`);
  }
  // (a merge to the third grade changes the Werewolf's shape; an awakened hero keeps its plain sheet for a mirror image)
  if (UNITS.werewolf) assert.ok(heroSheets('werewolf', 0).includes('hero_res_werewolf_brute'));
  const plain = heroSheets('knight', 0);
  const woken = heroSheets('knight', 2);
  for (const s of plain) assert.ok(woken.includes(s), `the awakened Knight still has ${s}`);
  assert.ok(woken.length > plain.length, 'and its awakened sheet beside it');
});
