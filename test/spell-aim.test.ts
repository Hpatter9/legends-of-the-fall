// SPELL-AIM (docs/notes/spell-aim.md): what the board lights as a king's spell is aimed is what the spell strikes. For every spell, cast for real
// in a still arena (no fighter acts; time run on past a meteor's fall and a cloud's bites): the fighters the cast touched (those it names in
// its spellfx, heal and haste events; for a fall or a cloud, which name no one, any it changed) are the ones `aimHits` marks, and the tiles lit are the sim's own reach (`spellTiles`, from `spellShapes.ts`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, type Battle, type BattleEvent, type Unit } from '../src/sim/battle';
import { castSpell, MANA_MAX, settleFalls, SPELL_IDS, SPELLS, type SpellId } from '../src/sim/spells';
import { chillFor, poisonFor } from '../src/sim/ailments';
import { inReach, reachOf } from '../src/sim/spellShapes';
import { aimHits, aimPlan, tileKeys } from '../src/spellAimRules';

/** A still arena: heroes on the near rows (two of them hurt), foes spread up the board (one sturdy, one poisoned, one chilled), one fallen. */
function arena(): Battle {
  const b = startBattle(5);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  b.spells.mana = MANA_MAX;
  const hero = (u: number, v: number, share = 1): Unit => {
    const h = addUnit(b, 'knight', u, v);
    h.hp = Math.max(1, Math.round(h.maxHp * share));
    return h;
  };
  const foe = (u: number, v: number, hp = 900, kind = 'skeleton'): Unit => {
    const f = addUnit(b, kind, u, v);
    f.hp = f.maxHp = hp;
    return f;
  };
  hero(3, 9, 0.6);
  hero(4, 9, 0.4);
  hero(2, 10, 0.9);
  foe(3, 6);
  foe(4, 6, 1400);
  const sick = foe(2, 6, 900, 'orcGrunt');
  foe(3, 5);
  foe(3, 4, 1100);
  foe(5, 7);
  foe(1, 5);
  foe(3, 8, 600);
  const cold = foe(6, 4);
  poisonFor(b, b.units[0], sick);
  chillFor(b, cold, 4000, true, true);
  // (a fallen hero, for a Resurrect or Phoenix Ash)
  const down = hero(5, 10);
  down.alive = false;
  down.hp = 0;
  // (one fallen foe, for a Corpse Burst or Raise Dead)
  const dead = foe(5, 5);
  dead.alive = false;
  dead.hp = 0;
  // (nobody acts: a still arena)
  for (const x of b.units) x.busyUntil = 1e9;
  return b;
}

/** Where each spell is aimed: on the foes, on the heroes for a blessing, on free ground for a wall, a leap or a summoning. */
const AT = (id: SpellId): [number, number] => {
  if (['firewall', 'icewall', 'bonewall', 'pikeWall'].includes(id)) return [3, 7];
  if (['blink', 'flameLeap', 'wolves', 'mirage', 'armyOfDead'].includes(id)) return [5, 8];
  if (id === 'frost') return [3, 7];
  if (id === 'corpseBurst' || id === 'raisedead') return [5, 5];
  if (id === 'resurrect' || id === 'phoenix') return [5, 10];
  const p = aimHarm.has(id) ? null : [3, 9];
  return (p as [number, number]) ?? [3, 6];
};
const aimHarm = new Set<SpellId>(SPELL_IDS.filter((id) => aimPlan(arena(), id, 3, 6).harm || SPELLS[id].target === 'all'));

/** Every standing fighter's state, to see which the cast touched. */
const stateOf = (x: Unit) => JSON.stringify({ ...x, busyUntil: undefined });

test('every spell, at rank 1 and the top rank: the fighters it touches are the ones the aim marks', () => {
  const bad: string[] = [];
  // (at rank 1, and at the top rank, where many pick more: Deep Freeze two foes, the Sunbeam three rows, the chain a leap more)
  for (const rank of [1, 3])
  for (const id of SPELL_IDS) {
    const b = arena();
    if (rank > 1) b.spells.ranks = { [id]: rank };
    const [u, v] = AT(id);
    const before = new Map(b.units.filter((x) => x.alive).map((x) => [x.id, stateOf(x)]));
    const marked = aimHits(b, id, u, v).map((x) => x.id).sort((a, c) => a - c);
    if (!castSpell(b, id, u, v)) {
      bad.push(`${id} at rank ${rank}: not cast`);
      continue;
    }
    // (the falls and the clouds: time run on past them, nobody acting)
    const out: BattleEvent[] = [];
    for (let k = 0; k < 40; k++) {
      b.t += 100;
      settleFalls(b, out);
    }
    // (who the cast names as touched, its spellfx, heal and haste events; for a meteor's fall or a cloud's bite, which name no one, those it
    // changed)
    const named = new Set(b.spells.events.flatMap((e) => (e.kind === 'spellfx' || e.kind === 'heal' || e.kind === 'haste') && before.has(e.to) ? [e.to] : []));
    const changed = [...before].filter(([i, s]) => {
      const x = b.units.find((y) => y.id === i);
      return x && stateOf(x) !== s;
    }).map(([i]) => i);
    const touched = (named.size ? [...named] : changed).sort((a, c) => a - c);
    if (JSON.stringify(touched) !== JSON.stringify(marked)) bad.push(`${id} at rank ${rank}, ${u},${v}: touched ${touched.join(' ')} | marked ${marked.join(' ')}`);
  }
  assert.deepEqual(bad, []);
});

test('every spell shape: the tiles lit are the sim\'s own reach', () => {
  for (const id of SPELL_IDS) {
    if (SPELLS[id].target === 'all') continue;
    const r = reachOf(id);
    if (r === 'square3' || r === 'column' || r === 'row') continue;
    const b = arena();
    const plan = aimPlan(b, id, 3, 5);
    const want: string[] = [];
    for (let v = 0; v < b.board.d; v++) for (let u = 0; u < b.board.w; u++) if (inReach(r, { u, v }, 3, 5)) want.push(`${u},${v}`);
    assert.deepEqual(tileKeys(plan.tiles), want.sort(), id);
  }
});
