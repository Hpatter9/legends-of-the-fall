// KING-FIRST 9 (docs/notes/king-first-9.md), the spell passives' balance check: for each spell of the schools built, the spell alone in the
// slots with none of its passives and with each in turn, played by the good hand-casting player (1.5 s, four casts a wave) and the casual one
// (4 s, two casts), over the same seeds of one army's run at one level: the waves won and the runs cleared, and the tries a clear takes (one
// over the share cleared). A passive more than a try better than one of its siblings is flagged (the director's bar: "no passive above its
// siblings by more than a try").
//
//   node tools/king-first/passive-rate.mjs <army> <level> <seeds> [spell,spell...]
import { fight, playOut } from '../../src/sim/battle';
import { armyRun, finish, noteFight, startStage } from '../../src/sim/run';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { maybeSpells, savedAt } from '../autoplay';
import { noMods, SPELLS, type SpellId } from '../../src/sim/spells';
import { SCHOOLS } from '../../src/sim/schools';
import { PASSIVE_SCHOOLS, SPELL_PASSIVES, type PassiveN } from '../../src/sim/spellPassives';

const party = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
const [army, level, seeds] = [process.argv[2] ?? 'undead', Number(process.argv[3] ?? 8), Number(process.argv[4] ?? 12)];
const only = process.argv[5]?.split(',') as SpellId[] | undefined;
const spells = only ?? PASSIVE_SCHOOLS.flatMap((k) => SCHOOLS[k].spells);
const PLAYERS = { good: { react: 1500, casts: 4 }, casual: { react: 4000, casts: 2 } } as const;

function play(spell: SpellId | null, n: number, seed: number, who: keyof typeof PLAYERS): { won: number; clear: boolean } {
  const meta = savedAt(level, party, seed);
  const run = armyRun(seed, army, party, undefined, 0);
  let won = 0;
  while (!run.over) {
    autoRound(run, meta, false);
    const b = startStage(run);
    autoDeploy(b, run, meta);
    fight(b);
    maybeSpells(b, meta);
    b.autoSpells = spell ? [spell] : [];
    b.autoReact = PLAYERS[who].react;
    b.autoCasts = PLAYERS[who].casts;
    b.spells.ranks = undefined;
    b.spells.kingFx = { ranks: {}, enh: {}, mods: noMods(), pass: spell && n ? { [spell]: n as PassiveN } : {} };
    playOut(b);
    noteFight(run, b);
    const ok = b.phase === 'won';
    finish(run, ok);
    if (!ok) break;
    won++;
  }
  return { won, clear: !!run.cleared };
}
const tries = (clears: number) => (clears ? seeds / clears : Infinity);
const cell = (r: { won: number; clears: number }) => `${(r.won / seeds).toFixed(1)}w ${Math.round((100 * r.clears) / seeds)}%`;

console.log(`${army} at level ${level}, ${seeds} seeds; mean waves won and runs cleared`);
for (const who of ['good', 'casual'] as const) {
  const none = { won: 0, clears: 0 };
  for (let s = 1; s <= seeds; s++) {
    const r = play(null, 0, s, who);
    none.won += r.won;
    none.clears += r.clear ? 1 : 0;
  }
  console.log(`\n${who}: no spell at all ${cell(none)}`);
  for (const id of spells) {
    const rows = [0, 1, 2, 3].map((n) => {
      const t = { won: 0, clears: 0 };
      for (let s = 1; s <= seeds; s++) {
        const r = play(id, n, s, who);
        t.won += r.won;
        t.clears += r.clear ? 1 : 0;
      }
      return t;
    });
    const ts = rows.slice(1).map((r) => tries(r.clears));
    const flag = ts.some((x) => ts.some((y) => Number.isFinite(y) && y - x > 1)) ? '  <-- a passive more than a try ahead' : '';
    const names = SPELL_PASSIVES[id]!.map((p) => p[0]);
    console.log(`${SPELLS[id].name.padEnd(15)} none ${cell(rows[0])} | ${names.map((nm, i) => `${nm} ${cell(rows[i + 1])}`).join(' | ')}${flag}`);
  }
}
