// FIX-PAID 2 (runes, Boons and relics): faster blows that a player collected are counted whole over a fight (`BLOW_EVEN`), every merge of a
// rune gives something, an Arcana rune's skill power is a true share of every hero's skills (`ARCANA_SHARE`), and the two relics that read
// an army's weaknesses say where they work. Each loops over the game's own lists, so a new rune, level, Boon or hero is held too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARCANA_SHARE, powered, type Skill } from '../src/sim/abilities';
import { autoDeploy, autoRound } from '../src/sim/autoplay';
import { BLOW_EVEN, fight, stepBattle, type Unit } from '../src/sim/battle';
import { CAPS } from '../src/sim/equipment';
import { HERO_KITS } from '../src/sim/heroKits';
import { KEPT, keptRule, ranksOf } from '../src/sim/keptRelics';
import { startedMeta } from '../src/sim/meta';
import { RELICS } from '../src/sim/relics';
import { armyRun, startStage, type Run } from '../src/sim/run';
import { addRune, mergeRunes, RUNE_KINDS, RUNE_LEVEL, runeGives, runeStats, runeText, setRune, type Rune, type RuneKind, type RuneState } from '../src/sim/runes';
import { ALL_HEROES, HEROES, UNITS } from '../src/sim/units';

const TOP = RUNE_LEVEL.length - 1;
const LEVELS = Array.from({ length: TOP }, (_, i) => i + 1);
const near = (got: number, want: number, tol: number, what: string): void => assert.ok(Math.abs(got - want) <= tol, `${what}: ${got}, wanted ${want}`);
const m = startedMeta(1);
const BASE = ((): Run => {
  const run = armyRun(101, 'beasts', HEROES);
  run.gold += 3000;
  autoRound(run, m, false);
  return run;
})();

/** A rune of a kind and level in the bag, made as a player makes it: two of the level below merged. */
function forge(s: RuneState, kind: RuneKind, lv: number): number {
  if (lv === 1) {
    const r: Rune = { id: s.next++, kind, lv: 1 };
    addRune(s, r);
    return r.id;
  }
  const onto = forge(s, kind, lv - 1);
  return mergeRunes(s, forge(s, kind, lv - 1), onto)!.id;
}
const gale = (hero: string, lv: number) => (run: Run): void => void assert.ok(setRune(run.runes!, hero, forge(run.runes!, 'gale', lv)));
/** Give the run one Boon's speed as the fight carries it, by holding the Boon. */
const boon = (id: string) => (run: Run): void => void (run.relics = [...(run.relics ?? []), id]);

/** Each hero's mean time between blows over two minutes of a real fight no one can fall in, with no skill, haste or walk between them. */
function rhythm(dress: (r: Run) => void, even: boolean): Record<string, number> {
  const was = BLOW_EVEN.on;
  BLOW_EVEN.on = even;
  try {
    const run = JSON.parse(JSON.stringify(BASE)) as Run;
    dress(run);
    const b = startStage(run);
    autoDeploy(b, run, m);
    for (const u of b.units) {
      u.maxHp = u.hp = 1e9;
      if (u.side === 'foe') u.power = 1e-6;
    }
    fight(b);
    const sum: Record<string, [number, number]> = {};
    const last = new Map<number, { t: number; moved?: number }>();
    while (b.phase === 'fight') {
      for (const u of b.units) {
        if (u.side === 'foe') u.busyUntil = 1e12;
        else {
          u.charge = 0;
          if (u.charge2 !== undefined) u.charge2 = 0;
          u.hasteUntil = undefined;
        }
      }
      const t0 = b.t;
      for (const e of stepBattle(b)) {
        const u = e.kind === 'swing' ? b.units.find((x) => x.id === e.by) : undefined;
        if (!u || u.side !== 'hero' || u.tag === undefined) continue;
        const p = last.get(u.id);
        if (p && p.moved === u.movedAt && t0 - p.t <= 2 * UNITS[u.def].atkMs) {
          const s = (sum[u.def] ??= [0, 0]);
          s[0] += t0 - p.t;
          s[1]++;
        }
        last.set(u.id, { t: t0, moved: u.movedAt });
      }
    }
    return Object.fromEntries(Object.entries(sum).filter(([, s]) => s[1] > 30).map(([k, s]) => [k, s[0] / s[1]]));
  } finally {
    BLOW_EVEN.on = was;
  }
}
const plain = rhythm(() => undefined, true);

test('a Gale rune quickens blows by what its card says over a fight, at every level, and each level more than the last', () => {
  assert.ok(Object.keys(plain).length >= 3, 'heroes to measure');
  for (const hero of Object.keys(plain)) {
    let was = plain[hero];
    for (const lv of LEVELS) {
      const got = rhythm(gale(hero, lv), true)[hero];
      const want = Number(/\+([\d.]+)% attack speed/.exec(runeText({ kind: 'gale', lv: lv as Rune['lv'] }))![1]) / 100;
      near(plain[hero] / got - 1, want, 0.012, `${hero}, Gale ${lv}`);
      assert.ok(got < was, `${hero}: Gale ${lv} swings oftener than the level below`);
      was = got;
    }
  }
});

test('every Boon that quickens or slows the heroes does so by its own share over a fight', () => {
  const quick = Object.values(RELICS).filter((r) => r.effects.speed !== undefined && r.effects.speed !== 1);
  assert.ok(quick.length >= 4);
  for (const r of quick) {
    const got = rhythm(boon(r.id), true);
    for (const hero of Object.keys(plain)) near(plain[hero] / got[hero] - 1, r.effects.speed! - 1, 0.012, `${r.id} on the ${hero}`);
  }
});

test('a hero with no rune and no Boon swings exactly as before, whichever way the switch stands', () => {
  assert.deepEqual(rhythm(() => undefined, false), plain);
  // (and a rune on one hero leaves the others as they were)
  const [first, ...rest] = Object.keys(plain);
  const got = rhythm(gale(first, TOP), true);
  for (const k of rest) assert.equal(got[k], plain[k], `the ${k} beside a wearer`);
});

test('every merge of a rune gives something: no number of any kind stands still from one level to the next, on the card or in the fight', () => {
  for (const kind of RUNE_KINDS) {
    for (const lv of LEVELS) {
      const s = runeStats([{ id: 1, kind, lv: lv as Rune['lv'] }])! as unknown as Record<string, number>;
      for (const [stat, v] of Object.entries(runeGives(kind, lv))) {
        const cap = (CAPS as Record<string, number | undefined>)[stat] ?? Infinity;
        if (lv > 1) assert.ok(Math.min(cap, v!) > Math.min(cap, runeGives(kind, lv - 1)[stat as 'atk']!), `${kind} ${lv}: ${stat} rises`);
        if (stat !== 'pow') near(s[stat], v!, 1e-9, `${kind} ${lv}: ${stat} in the fight`);
      }
      if (lv > 1) assert.notEqual(runeText({ kind, lv: lv as Rune['lv'] }), runeText({ kind, lv: (lv - 1) as Rune['lv'] }), `${kind} ${lv}: the card`);
    }
  }
  // (the two that met their cap a level early: even steps, the last at the cap)
  for (const [kind, stat] of [['hawk', 'crit'], ['wellspring', 'regen']] as const)
    for (const lv of LEVELS) near(runeGives(kind, lv)[stat]!, (CAPS[stat]! * lv) / TOP, 1e-12, `${kind} ${lv}`);
});

test('an Arcana rune lifts every hero\'s every skill by exactly its card\'s share', () => {
  assert.equal(ARCANA_SHARE.on, true);
  const b = startStage(JSON.parse(JSON.stringify(BASE)) as Run);
  const strength = (kind: string, more: number, lv: number, pow: number): number => {
    const eq = lv ? runeStats([{ id: 1, kind: 'arcana', lv: lv as Rune['lv'] }])! : undefined;
    // (a talent's `pow` beside it: the rune is a share of the skill with the talent in it)
    const me = { ...b.units[0], def: kind, side: 'hero', power: 1, eq: { ...(eq ?? {}), tal: { ...(eq?.tal ?? {}), ...(pow ? { pow } : {}) } } } as unknown as Unit;
    let got = 0;
    powered(b, me, { name: 'probe', cast: (_b: unknown, u: Unit) => ((got = u.power!), true) } as unknown as Skill, more, []);
    return got;
  };
  for (const kind of ALL_HEROES) {
    for (const slot of HERO_KITS()[kind].slots) {
      for (const lv of LEVELS) {
        const want = Number(/\+([\d.]+)% skill power/.exec(runeText({ kind: 'arcana', lv: lv as Rune['lv'] }))![1]) / 100;
        for (const pow of [0, 0.4]) near(strength(kind, slot.tune - 1, lv, pow) / strength(kind, slot.tune - 1, 0, pow) - 1, want, 1e-3, `${kind}, ${slot.skill.name}, Arcana ${lv}`);
      }
    }
  }
});

test('the relics that read an army\'s weaknesses say they work in army runs and on the Long Road, at every rank', () => {
  // (which they are: the relics whose rule speaks of a weakness)
  const ids = (Object.keys(KEPT) as (keyof typeof KEPT)[]).filter((id) => /weak/i.test(keptRule(id)));
  assert.ok(ids.length >= 2);
  for (const id of ids) for (let r = 1; r <= ranksOf(id); r++) assert.match(keptRule(id, r), /^In army runs and on the Long Road: /, `${id} ${r}`);
});
