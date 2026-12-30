// FIX-PAID, the relics and the runes (docs/notes/fix-paid-relics.md): everything a player collects here gives what its card says.
//
// Part 1, the king's kept relics: each relic at each rank, carried by a real run (an army's, the daily's, the Long Road's, a quest
// battle's) into a real fight, the number on its card (`keptRule`, read out of the words) held to what the fight does; the next-rank
// line; what a rank costs in shards and what a shard past the last rank is worth; what each seller charges.
// Part 2, the run's runes: each kind at each level worn in a real fight against the same fight without it, taken off, merged, carried by
// a hero who falls and is raised, the bag of six and its seventh, a wave's runes, and an old run's retired kinds.
//
// Every loop is over the game's own catalogue (`KEPT_IDS`, `RUNE_KINDS`, the sellers' lists), so a relic, a rank or a rune kind added
// later is held to its words too: a relic with no measure here fails the first test by name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addUnit, atkOf, defenceOf, fight, hurt, stepBattle, swing, type Battle, type BattleEvent, type Unit, TICK_MS } from '../src/sim/battle';
import { critOf, pierceOf } from '../src/sim/abilities';
import { KEPT, KEPT_IDS, keptRule, RANK_MAX, ranksOf, type KeptId, type KeptLoadout } from '../src/sim/keptRelics';
import { featuredOf } from '../src/sim/keptFight';
import { startedMeta, type Meta } from '../src/sim/meta';
import { armyRun, finish, livesLeft, livesMax, noteFight, startStage, type Run } from '../src/sim/run';
import { dailyRun } from '../src/sim/modes';
import { startRoad, walkOn } from '../src/sim/road';
import { startQuestBattle } from '../src/sim/questRun';
import { allQuestBattles } from '../src/sim/questBattles';
import { QUESTS } from '../src/sim/questData';
import { blankQuests } from '../src/sim/quests';
import { autoDeploy, autoRound } from '../src/sim/autoplay';
import { HEROES, UNITS } from '../src/sim/units';
import { xpFor } from '../src/sim/levels';
import { newCastle } from '../src/sim/castle';
import { canAfford, castSpell, costOf, fillMana, MANA_MAX, SPELLS } from '../src/sim/spells';
import { ARMY_WEAKNESS, matchOf } from '../src/sim/armyWeakness';
import { countTraits, kindsOf } from '../src/sim/traits';
import { LIVES, partyFell, REVIVE_HP, REVIVE_MS } from '../src/sim/lives';
import { Rng } from '../src/sim/rng';
import { CAPS } from '../src/sim/equipment';
import {
  addShards, ALTAR_COST, ALTAR_ODDS, ALTAR_PITY, ALTAR_SHARDS, altarPull, ARMY_RELIC, CARAVAN_RELIC, CHEST_BUNDLES, chestRelics, firstClearRelic, grantUnique, loadoutOf, OVER_CROWNS,
  overWarning, overWords, relicShelf, reliquaryOf, setRelic, shardsNeed, shardsPeek, SHELF, STARTER_RELICS, traderRelic,
} from '../src/sim/keptCollection';
import { relicLoot } from '../src/sim/armyStars';
import { buyWare, stockOf } from '../src/sim/stall';
import { rankDiff } from '../src/relicLookRules';
import {
  addRune, allRunes, BAG_MAX, canMerge, dropRune, mergeAll, mergeRunes, readRunes, RETIRED_KINDS, RUNE_KINDS, runeStats, runeText, setRune, SOCKETS, takeOffRune,
  type Rune, type RuneKind, type RuneLv, type RuneState,
} from '../src/sim/runes';
import { BREAK_GOLD } from '../src/sim/runes';
import { runeGear } from '../src/sim/gear';
import { isBoss } from '../src/sim/foes';
import { RUNE_FLOOR, settleFinds, stow, TROPHY_SHARDS } from '../src/sim/runGear';

// ---- the runs and their fights -------------------------------------------------------------------------------------------------

const MODES = ['army', 'daily', 'road', 'quest'] as const;
type Mode = (typeof MODES)[number];
const DAY = 20261221;
/** An army the starting five meet both ways: weak to one of them and resisting another (held below). */
const ARMY = 'beasts';

/** A save with the starting five at level 10 and every building standing (`startedMeta`). */
const save = (): Meta => {
  const m = startedMeta(1);
  for (const k of HEROES) m.xp[k] = xpFor(10);
  return m;
};
/** A quest battle the first three may fight (a place is left for its own cast), with no rules of its own: its quest taken, as the board takes one. */
const QUEST = (() => {
  for (const q of QUESTS) {
    if (q.goal?.kind !== 'battle') continue;
    const qb = allQuestBattles().find((b) => b.id === (q.goal as { battle: string }).battle);
    if (!qb || qb.rules) continue;
    const m = save();
    m.quests = blankQuests();
    m.quests.active.push({ id: q.id, progress: 0, took: DAY });
    if (startQuestBattle(m, qb.id, HEROES.slice(0, 3))) return { quest: q.id, battle: qb.id };
  }
  throw new Error('no plain quest battle for the first three');
})();

/** A run of a mode at its first wave, its warband hired by the game's own Auto (gold enough for a whole party). */
function runOf(mode: Mode, m: Meta): Run {
  let run: Run;
  if (mode === 'army') run = armyRun(101, ARMY, HEROES);
  else if (mode === 'daily') run = dailyRun(DAY);
  else if (mode === 'road') run = startRoad(HEROES, newCastle(), 101);
  else {
    m.quests = blankQuests();
    m.quests.active.push({ id: QUEST.quest, progress: 0, took: DAY });
    run = startQuestBattle(m, QUEST.battle, HEROES.slice(0, 3))!;
  }
  run.gold += 3000;
  autoRound(run, m, false);
  return run;
}
const RUNS = new Map<Mode, { m: Meta; run: Run }>();
const base = (mode: Mode): { m: Meta; run: Run } => {
  if (!RUNS.has(mode)) {
    const m = save();
    RUNS.set(mode, { m, run: runOf(mode, m) });
  }
  return RUNS.get(mode)!;
};

/** A relic at a rank as a save comes by it: its shards paid in one rank at a time (a Unique granted whole), set in a socket, and read as a
 *  run reads it (`loadoutOf`, what the page hands a run as it begins). */
function loadAt(id: KeptId, rank: number): KeptLoadout {
  const m = save();
  if (KEPT[id].rarity === 'unique') grantUnique(m, id);
  else for (let r = reliquaryOf(m).ranks[id] ?? 0; r < rank; r++) addShards(m, id, shardsNeed(id, r)!);
  for (let i = 0; i < 3; i++) setRelic(m, i, i ? null : id);
  const load = loadoutOf(m)!;
  assert.deepEqual(load, [{ id, rank }], `${id} at rank ${rank} is what the run carries`);
  return load;
}

/** The wave's fight of a mode's run, begun: the run copied, the relics on it (and `tweak`), the fight made by `startStage`, the party
 *  placed by the game's own Auto. `calm`: every foe made very tough and harmless, so the fight lasts as long as a measure needs. */
function begun(mode: Mode, load?: KeptLoadout, o: { tweak?: (r: Run) => void; calm?: boolean; big?: boolean } = {}): { b: Battle; run: Run } {
  const { m, run: was } = base(mode);
  const run = JSON.parse(JSON.stringify(was)) as Run;
  if (load) run.keptRelics = load;
  o.tweak?.(run);
  const b = startStage(run);
  autoDeploy(b, run, m);
  if (o.calm) for (const u of b.units) if (u.side === 'foe') { u.maxHp = u.hp = 1e7; u.power = 1e-6; }
  if (o.big) for (const u of b.units) u.maxHp = u.hp = 1e7;
  fight(b);
  return { b, run };
}
/** The party's own heroes on the field (not what they call up). */
const party = (b: Battle): Unit[] => b.units.filter((u) => u.side === 'hero' && u.alive && u.owner === undefined && u.tag !== undefined);
const foes = (b: Battle): Unit[] => b.units.filter((u) => u.side === 'foe' && u.alive);
/** What a hero's hit of 1000 lands on a foe, through the fight's own `hurt` (the foe's health put back after). */
function blow(b: Battle, by: Unit, to: Unit = foes(b)[0]): number {
  const out: BattleEvent[] = [];
  const was = to.hp;
  to.hp = 1e9;
  hurt(b, by, to, 1000, false, false, out);
  to.hp = was;
  const hit = out.find((e) => e.kind === 'hit' && e.to === to.id);
  return hit && hit.kind === 'hit' ? hit.dmg : 0;
}
/** Fell a fighter (a guard or a dodge may turn a blow: again until it falls). */
function fell(b: Battle, by: Unit, to: Unit, out: BattleEvent[] = []): void {
  for (let i = 0; i < 40 && to.alive && to.shadeUntil === undefined; i++) {
    to.shield = undefined;
    const hp = to.hp;
    hurt(b, by, to, 1e12, false, false, out);
    if (to.alive && to.hp > hp) break; // (it was raised or spared in the same blow)
  }
}
/** A number read out of a card's words. */
function said(words: string, re: RegExp, what: string): number {
  const hit = re.exec(words);
  assert.ok(hit, `${what}: "${words}" has no ${re}`);
  return Number(hit[1]);
}
const near = (got: number, want: number, tol: number, what: string): void => assert.ok(Math.abs(got - want) <= tol, `${what}: the fight gives ${got}, the card says ${want}`);

// ---- part 1: each relic's measure -----------------------------------------------------------------------------------------------

/** What a measure is given: the mode, the relic's loadout at the rank, the rank, and its card's words there. */
interface Ctx { mode: Mode; load: KeptLoadout; rank: number; words: string }
/** A measure answers with the keys of the relic's numbers it held to the card (each of `KEPT[id].n`'s must be among them). */
type Measure = (c: Ctx) => string[];

/** Every party hero's attack with the relics against the same hero's without (the fight's own `atkOf`). */
const atkShares = (c: Ctx): { def: string; share: number }[] => {
  const a = begun(c.mode).b;
  const b = begun(c.mode, c.load).b;
  return party(b).map((x, i) => ({ def: x.def, share: atkOf(x) / atkOf(party(a)[i]) - 1 }));
};
/** A hero of a class the mode's army is weak to (or resists), in a fight; none where the fight has no army. */
const matched = (b: Battle, what: 'weak' | 'resist'): Unit | undefined => (b.foeArmy ? party(b).find((x) => matchOf(b.foeArmy, x.def) === what) : undefined);

const MEASURES: Readonly<Record<KeptId, Measure>> = {
  squireSignet: (c) => {
    const want = said(c.words, /\+([\d.]+)% attack/, 'attack') / 100;
    for (const h of atkShares(c)) near(h.share, want, 1e-9, `${c.mode} ${h.def} attack`);
    // (and a real blow: the same swing of the same hero in both fights, by the fight's own `swing`)
    const dmg = (load?: KeptLoadout): { dmg: number; base: number } => {
      const { b } = begun(c.mode, load, { big: true });
      const me = party(b)[0];
      const foe = foes(b)[0];
      swing(b, me, foe, new Rng(7), []);
      return { dmg: b.pending[b.pending.length - 1].dmg, base: atkOf(me) - Math.max(0, defenceOf(foe) - pierceOf(me)) };
    };
    const [p, q] = [dmg(), dmg(c.load)];
    near(q.dmg / p.dmg, q.base / p.base, 1.5 / p.dmg, `${c.mode} a real blow rises as the attack does`);
    return ['atk'];
  },
  barracksQuilt: (c) => {
    const want = said(c.words, /\+([\d.]+)% health/, 'health') / 100;
    const a = begun(c.mode).b;
    const b = begun(c.mode, c.load).b;
    party(b).forEach((x, i) => {
      assert.equal(x.maxHp, Math.round(party(a)[i].maxHp * (1 + want)), `${c.mode} ${x.def} health`);
      assert.equal(x.hp, x.maxHp, 'and it starts full');
    });
    return ['hp'];
  },
  scribeInkwell: (c) => {
    const want = said(c.words, /\+([\d.]+) mana/, 'mana');
    near(begun(c.mode, c.load).b.spells.mana - begun(c.mode).b.spells.mana, want, 1e-9, `${c.mode} the king's first mana`);
    return ['mana'];
  },
  scoutLedger: (c) => {
    const want = said(c.words, /\+([\d.]+)% more/, 'weakness') / 100;
    const a = begun(c.mode).b;
    const b = begun(c.mode, c.load).b;
    const w = matched(b, 'weak');
    if (!b.foeArmy) {
      // (the daily and a quest battle have no army's weakness: the Ledger has nothing to add to; docs/notes/fix-paid-relics.md, open 1)
      for (const x of party(b)) assert.equal(blow(b, x), blow(a, party(a).find((y) => y.def === x.def)!), `${c.mode}: no weakness, no change`);
      return ['weak'];
    }
    assert.ok(w, `${c.mode}: a hero the army is weak to`);
    near(blow(b, w) / blow(a, matched(a, 'weak')!) - 1, want, 0.0015, `${c.mode} a weak hero's blow`);
    const plain = party(b).find((x) => !matchOf(b.foeArmy, x.def));
    if (plain) assert.equal(blow(b, plain), blow(a, party(a).find((y) => y.def === plain.def)!), 'a hero of no matched class is as it was');
    return ['weak'];
  },
  mourningBell: (c) => {
    const want = said(c.words, /rises at ([\d.]+)% health/, 'the rise') / 100;
    near(said(c.words, /\(not ([\d.]+)%\)/, 'the rule without it') / 100, REVIVE_HP, 1e-9, 'the plain rise');
    // (a hero the timer raises)
    const { b } = begun(c.mode, c.load, { calm: true });
    const x = party(b)[0];
    fell(b, foes(b)[0], x);
    assert.equal(x.alive, false);
    for (let i = 0; i < 80 && !x.alive; i++) stepBattle(b);
    assert.ok(x.alive, `${c.mode}: a life raises it`);
    near(x.hp / x.maxHp, want, 0.5 / x.maxHp + 1e-9, `${c.mode} health on rising`);
    // (and a party all down, raised at once)
    const all = begun(c.mode, c.load, { calm: true }).b;
    for (const h of party(all)) fell(all, foes(all)[0], h);
    for (const h of all.units.filter((u) => u.tag !== undefined && u.side === 'hero')) {
      if (!h.alive) partyFell(all, []);
      near(h.hp / h.maxHp, want, 0.5 / h.maxHp + 1e-9, `${c.mode} a party raised at once`);
    }
    return ['hp'];
  },
  runeLoupe: (c) => {
    const want = said(c.words, /\+([\d.]+)% greater/, 'runes') / 100;
    assert.match(c.words, /up to each number's cap/);
    // (each kind at each level, worn by a hero of the party: every number of it, against the same rune without the Loupe)
    for (const kind of RUNE_KINDS) {
      for (const lv of [1, 3, 5] as RuneLv[]) {
        const wear = (r: Run): void => void wearNew(r, party(begun(c.mode).b)[0].def, kind, lv);
        const a = party(begun(c.mode, undefined, { tweak: wear }).b)[0];
        const b = party(begun(c.mode, c.load, { tweak: wear }).b)[0];
        const bare = runeStats([{ id: 1, kind, lv }])! as unknown as Record<string, number>;
        for (const key of ['atk', 'hp', 'def', 'atkSpeed', 'moveSpeed', 'crit', 'regen', 'resist']) {
          if (!bare[key]) continue;
          const cap = (CAPS as Record<string, number>)[key] ?? Infinity;
          const got = (b.eq as unknown as Record<string, number>)[key];
          near(got, Math.min(cap, bare[key] * (1 + want)), 1e-9, `${c.mode} ${kind} ${lv} ${key} with the Loupe`);
          assert.ok(got >= (a.eq as unknown as Record<string, number>)[key] - 1e-12);
        }
        if (bare.atk) near(atkOf(b) / atkOf(a), (1 + bare.atk * (1 + want)) / (1 + bare.atk), 1e-9, `${c.mode} ${kind} ${lv}: the hero's attack`);
        if (kind === 'arcana') near(b.eq!.tal!.runePow, a.eq!.tal!.runePow * (1 + want), 1e-9, `${c.mode} arcana ${lv} skill power`);
      }
    }
    return ['rune'];
  },
  astroLens: (c) => {
    const want = said(c.words, /\+([\d.]+)% more/, 'spells') / 100;
    const cast = (load?: KeptLoadout): { heal: number; hit: number; def: number } => {
      const { b } = begun(c.mode, load, { calm: true });
      b.spells.mana = 10;
      const x = party(b)[0];
      x.maxHp = 1e6;
      x.hp = 1;
      assert.ok(castSpell(b, 'heal', x.u, x.v), 'Heal is cast');
      const heal = x.hp - 1;
      b.spells.mana = 10;
      const f = foes(b)[0];
      f.hp = f.maxHp = 1e9;
      assert.ok(castSpell(b, 'smite', f.u, f.v), 'Smite is cast');
      // (the bolt's own blow on it: the king's, not the ground's)
      let hit = 0;
      for (let i = 0; i < 30; i++) for (const e of stepBattle(b)) if (e.kind === 'hit' && e.to === f.id && e.by === 0) hit += e.dmg;
      return { heal, hit, def: defenceOf(f) };
    };
    const a = cast();
    const b = cast(c.load);
    assert.ok(a.heal > 1000 && a.hit > 50);
    near(b.heal / a.heal - 1, want, 2 / a.heal, `${c.mode} Heal`);
    // (a bolt is its power less the foe's defence, so the power is the blow and the defence together)
    near((b.hit + b.def) / (a.hit + a.def) - 1, want, 1.5 / a.hit, `${c.mode} Smite`);
    return ['spell'];
  },
  graveBell: (c) => {
    const want = said(c.words, /\+([\d.]+)% health and attack/, 'summons') / 100;
    const a = begun(c.mode, undefined, { calm: true }).b;
    const b = begun(c.mode, c.load, { calm: true }).b;
    // (everything a hero can call up: every summon kind in the game)
    const kinds = Object.values(UNITS).filter((d) => d.side === 'hero' && d.summon).map((d) => d.id);
    assert.ok(kinds.length > 5);
    for (const k of kinds) {
      const sa = addUnit(a, k, 0, 0);
      const sb = addUnit(b, k, 0, 0);
      assert.equal(sb.maxHp, Math.round(sa.maxHp * (1 + want)), `${c.mode} ${k} health`);
      assert.equal(sb.hp, sb.maxHp);
      near((sb.power ?? 1) / (sa.power ?? 1) - 1, want, 1e-9, `${c.mode} ${k} attack`);
      if (atkOf(sa) > 0) near(atkOf(sb) / atkOf(sa) - 1, want, 1e-9, `${c.mode} ${k}: the attack it strikes with`);
      sa.alive = sb.alive = false;
    }
    return ['summon'];
  },
  heraldHorn: (c) => {
    const want = said(c.words, /mana fills ([\d.]+)% faster/, 'the mana') / 100;
    const fill = (load?: KeptLoadout): number => {
      const { b } = begun(c.mode, load);
      b.spells.mana = 0;
      for (let i = 0; i < 100; i++) fillMana(b);
      return b.spells.mana;
    };
    near(fill(c.load) / fill() - 1, want, 2e-2, `${c.mode} ten seconds' mana`);
    return ['rate'];
  },
  lastLantern: (c) => {
    const atk = said(c.words, /\+([\d.]+)% attack/, 'attack') / 100;
    const guard = said(c.words, /land ([\d.]+)% lighter/, 'guard') / 100;
    const at = said(c.words, /With (\d+) lives or fewer/, 'lives');
    const withLives = (n: number, load?: KeptLoadout): Battle => begun(c.mode, load, { tweak: (r) => (r.lives = livesMax(r) - n) }).b;
    const took = (b: Battle): number => {
      const h = party(b)[0];
      h.hp = h.maxHp = 1e9;
      h.shield = undefined;
      hurt(b, foes(b)[0], h, 100000, false, false, []);
      return 1e9 - h.hp;
    };
    const lit = withLives(at, c.load);
    const dim = withLives(at + 1, c.load);
    const bare = withLives(at);
    assert.equal(lit.lives!.left, at);
    near(blow(lit, party(lit)[0]) / blow(bare, party(bare)[0]) - 1, atk, 0.0015, `${c.mode} attack with ${at} lives`);
    assert.equal(blow(dim, party(dim)[0]), blow(bare, party(bare)[0]), `${c.mode}: dark with ${at + 1} lives`);
    near(1 - took(lit) / took(bare), guard, 2e-4, `${c.mode} blows on heroes with ${at} lives`);
    assert.equal(took(dim), took(bare));
    return ['atk', 'guard'];
  },
  bloodWhetstone: (c) => {
    const per = said(c.words, /\+([\d.]+)% attack for each foe/, 'a foe') / 100;
    const max = said(c.words, /up to \+([\d.]+)%/, 'the most') / 100;
    // (the same kills in both fights, enough to pass the cap: more foes of the wave's own kind are brought on)
    const kills = Math.round(max / per) + 2;
    const fights = [begun(c.mode, undefined, { calm: true }).b, begun(c.mode, c.load, { calm: true }).b];
    const shares: number[] = [];
    for (let k = 0; k <= kills; k++) {
      const [a, b] = fights.map((f) => blow(f, party(f)[0]));
      shares.push(b / a - 1);
      for (const f of fights) {
        const extra = addUnit(f, foes(f)[0].def, 0, 0);
        fell(f, party(f)[0], extra);
      }
    }
    shares.forEach((s, k) => near(s, Math.min(max, per * k), 0.0015, `${c.mode} after ${k} foes felled`));
    return ['per', 'max'];
  },
  kinshipCord: (c) => {
    const want = said(c.words, /heroes \+([\d.]+)% attack/, 'attack') / 100;
    const two = /two strongest traits/.test(c.words);
    const a = begun(c.mode).b;
    const b = begun(c.mode, c.load).b;
    const kin = b.kr!.kin ?? [];
    assert.equal(kin.length, two ? 2 : 1, `${c.mode}: ${two ? 'two traits' : 'one trait'} count one hero more`);
    // (each counts one hero more in the fight's own count of the traits, and no other trait does)
    const plain = countTraits(kindsOf(a.units), featuredOf(a));
    for (const t of countTraits(kindsOf(b.units), featuredOf(b))) {
      const was = plain.find((p) => p.trait.id === t.trait.id)!.count;
      assert.equal(t.count, was + (kin.includes(t.trait.id) ? 1 : 0), `${c.mode} ${t.trait.id}`);
    }
    // (its heroes' attack: the traits' own bonus may have risen with the count, so the Cord's share is read against the fight's team bonus)
    const team = (f: Battle): number => f.traits?.atk ?? 1;
    party(b).forEach((x, i) => {
      const mine = kin.some((t) => countTraits([x.def]).some((q) => q.trait.id === t));
      near(atkOf(x) / team(b) / (atkOf(party(a)[i]) / team(a)) - 1, mine ? want : 0, 1e-9, `${c.mode} ${x.def}`);
    });
    return ['atk'];
  },
  spellCrown: (c) => {
    const want = said(c.words, /\+([\d.]+)% attack for/, 'attack') / 100;
    const secs = said(c.words, /for ([\d.]+) s,/, 'how long');
    const stacks = said(c.words, /stacking (\d+) times/, 'stacks');
    const fights = [begun(c.mode, undefined, { calm: true }).b, begun(c.mode, c.load, { calm: true }).b];
    const share = (): number => blow(fights[1], party(fights[1])[0]) / blow(fights[0], party(fights[0])[0]) - 1;
    near(share(), 0, 1e-9, 'nothing before a spell');
    for (let n = 1; n <= stacks + 1; n++) {
      for (const f of fights) {
        f.spells.mana = 10;
        f.spells.ready.heal = 0;
        const x = party(f)[0];
        x.hp = Math.max(1, x.hp - 1);
        assert.ok(castSpell(f, 'heal', x.u, x.v));
      }
      near(share(), want * Math.min(n, stacks), 0.0015, `${c.mode} after ${n} spells`);
    }
    for (const f of fights) f.t += secs * 1000 - 100;
    near(share(), want * stacks, 0.0015, 'still lit just short of its time');
    for (const f of fights) f.t += 100;
    near(share(), 0, 1e-9, `gone after ${secs} s`);
    return ['atk'];
  },
  weakCodex: (c) => {
    const want = said(c.words, /hits ×([\d.]+)/, 'the weakness');
    const plainMult = said(c.words, /\(not ×([\d.]+)\)/, 'the plain weakness');
    const ignores = /resistances are ignored/.test(c.words);
    assert.equal(ignores, c.rank >= 3);
    const a = begun(c.mode).b;
    const b = begun(c.mode, c.load).b;
    if (!b.foeArmy) {
      for (const x of party(b)) assert.equal(blow(b, x), blow(a, party(a).find((y) => y.def === x.def)!), `${c.mode}: no weakness, no change`);
      return ['weak'];
    }
    // (the same blows with the army's weakness switched off: what a blow is before any weakness)
    ARMY_WEAKNESS.on = false;
    const off = begun(c.mode).b;
    const plain = new Map(party(off).map((y) => [y.def, blow(off, y)]));
    ARMY_WEAKNESS.on = true;
    const none = (def: string): number => plain.get(def)!;
    const w = matched(b, 'weak')!;
    near(blow(a, matched(a, 'weak')!) / none(w.def), plainMult, 0.0015, `${c.mode} the weakness without the Codex`);
    near(blow(b, w) / none(w.def), want, 0.0015, `${c.mode} the weakness with it`);
    const r = matched(b, 'resist');
    if (c.mode === 'army') assert.ok(r, 'the army run has a hero its army resists');
    if (r) {
      const resisted = blow(a, matched(a, 'resist')!);
      assert.ok(resisted < none(r.def), 'a resisted blow is lighter');
      near(blow(b, r), ignores ? none(r.def) : resisted, 1, `${c.mode} a resisted class at rank ${c.rank}`);
    }
    return ['weak'];
  },
  marrowChalice: (c) => {
    const lives = said(c.words, /starts with (\d+) lives/, 'lives');
    const secs = said(c.words, /rises after ([\d.]+) s/, 'the rise');
    near(said(c.words, /\(not ([\d.]+) s\)/, 'the plain rise') * 1000, REVIVE_MS, 1e-9, 'the plain rise');
    assert.equal(said(c.words, /\(not (\d+)\)/, 'the plain lives'), LIVES);
    const { b, run } = begun(c.mode, c.load, { calm: true });
    assert.equal(livesLeft(run), lives, `${c.mode}: the run's lives`);
    assert.equal(b.lives!.left, lives, `${c.mode}: the fight's lives`);
    assert.equal(livesLeft(begun(c.mode).run), LIVES);
    const x = party(b)[0];
    fell(b, foes(b)[0], x);
    const t0 = b.t;
    for (let i = 0; i < 80 && !x.alive; i++) stepBattle(b);
    assert.ok(x.alive);
    near((b.t - t0) / 1000, secs, 1e-9, `${c.mode} seconds until a life raises it`);
    assert.equal(b.lives!.left, lives - 1);
    return ['lives', 'ms'];
  },
  greatEmber: (c) => {
    const want = said(c.words, /\+([\d.]+)% attack/, 'attack') / 100;
    const start = said(c.words, /start each wave at ([\d.]+)% health/, 'the price') / 100;
    for (const h of atkShares(c)) near(h.share, want, 1e-9, `${c.mode} ${h.def} attack`);
    for (const x of party(begun(c.mode, c.load).b)) assert.equal(x.hp, Math.round(x.maxHp * start), `${c.mode} ${x.def} starts the wave hurt`);
    return ['atk'];
  },
  phoenixFeather: (c) => {
    const want = said(c.words, /at ([\d.]+)% health/, 'the rise') / 100;
    const { b } = begun(c.mode, c.load, { calm: true });
    const [x, y] = party(b);
    const lives = b.lives!.left;
    const out: BattleEvent[] = [];
    x.shield = undefined;
    x.hp = 1;
    for (let i = 0; i < 40 && !out.some((e) => e.kind === 'kept'); i++) hurt(b, foes(b)[0], x, 1e12, false, false, out);
    assert.ok(x.alive, `${c.mode}: the first to fall rises at once`);
    near(x.hp / x.maxHp, want, 0.5 / x.maxHp + 1e-9, `${c.mode} its health`);
    assert.equal(b.lives!.left, lives, 'no life spent');
    fell(b, foes(b)[0], y);
    assert.equal(y.alive, false, 'once a wave: the second falls');
    // (and it is ready again the next wave: a new fight of the run)
    assert.equal(begun(c.mode, c.load).b.kr!.phoenix, undefined);
    return ['hp'];
  },
  karnokHourglass: (c) => {
    const secs = said(c.words, /turns back ([\d.]+) seconds/, 'the turn');
    const { b } = begun(c.mode, c.load, { big: true });
    const seen: { t: number; hp: Map<number, number> }[] = [];
    for (let i = 0; i < 90; i++) {
      stepBattle(b);
      seen.push({ t: b.t, hp: new Map(b.units.map((u) => [u.id, u.hp])) });
    }
    const all = party(b);
    for (const x of all.slice(1)) fell(b, foes(b)[0], x);
    const out: BattleEvent[] = [];
    const last = all[0];
    last.shield = undefined;
    for (let i = 0; i < 40 && !out.some((e) => e.kind === 'kept'); i++) hurt(b, foes(b)[0], last, 1e12, false, false, out);
    assert.ok(out.some((e) => e.kind === 'kept' && e.id === 'karnokHourglass'), `${c.mode}: the last hero's fall turns the fight back`);
    assert.equal(party(b).length, all.length, 'every hero stands again');
    // (each as it was about that long ago: the look back is taken every half second)
    const then = seen.filter((s) => b.t - s.t >= secs * 1000 - 500 && b.t - s.t <= secs * 1000);
    for (const x of party(b)) assert.ok(then.some((s) => s.hp.get(x.id) === x.hp), `${c.mode} ${x.def}'s health is what it was ${secs} s ago`);
    // (once a fight)
    b.t += 1000;
    for (const x of party(b)) fell(b, foes(b)[0], x);
    assert.equal(b.units.filter((u) => u.tag !== undefined && u.side === 'hero' && u.alive).length < all.length, true, 'the second time they fall');
    return ['ms'];
  },
  lichPhylactery: (c) => {
    const secs = said(c.words, /shade for ([\d.]+) s/, 'the shade');
    const share = said(c.words, /strikes at ([\d.]+)%/, 'its blows') / 100;
    const { b } = begun(c.mode, c.load, { calm: true });
    const x = party(b)[0];
    const was = blow(b, x);
    x.shield = undefined;
    for (let i = 0; i < 40 && x.shadeUntil === undefined; i++) hurt(b, foes(b)[0], x, 1e12, false, false, []);
    assert.ok(x.alive && x.shadeUntil !== undefined, `${c.mode}: it fights on as a shade`);
    assert.equal(hurt(b, foes(b)[0], x, 1e12, false, false, []), false, 'a shade cannot be hurt');
    near(blow(b, x) / was, share, 0.0015, `${c.mode} a shade's blow`);
    const t0 = b.t;
    for (let i = 0; i < 200 && x.alive; i++) stepBattle(b);
    assert.equal(x.alive, false);
    near((b.t - t0) / 1000, secs, 1e-9, `${c.mode} seconds as a shade`);
    return ['ms', 'atk'];
  },
  firstCrown: (c) => {
    assert.match(c.words, /first two spells that cost mana each fight cost none, and are ready again at once/);
    const { b } = begun(c.mode, c.load);
    const at = party(b)[0];
    b.spells.mana = 0;
    // (a Basic costs none in any case, and is not one of the two)
    assert.ok(castSpell(b, 'shieldBash', at.u, at.v));
    const held = b.spells.mana;
    for (let i = 0; i < 2; i++) {
      assert.equal(costOf(b, 'shield'), 0, `${c.mode}: free`);
      assert.ok(canAfford(b, 'shield') && castSpell(b, 'shield', at.u, at.v), `${c.mode}: cast ${i + 1}`);
      assert.equal(b.spells.mana, held, 'nothing spent');
      assert.equal(b.spells.ready.shield <= b.t, true, 'and ready again');
    }
    assert.equal(costOf(b, 'shield'), SPELLS.shield.cost, 'and no third');
    b.spells.mana = MANA_MAX;
    assert.ok(castSpell(b, 'shield', at.u, at.v) && b.spells.ready.shield > b.t);
    const bare = begun(c.mode).b;
    assert.equal(costOf(bare, 'shield'), SPELLS.shield.cost);
    return [];
  },
  gravesong: (c) => {
    const heal = said(c.words, /heals ([\d.]+)% of its health/, 'the heal') / 100;
    const others = said(c.words, /every other hero standing ([\d.]+)%/, "the others' heal") / 100;
    const per = said(c.words, /gains \+([\d.]+)% attack/, 'attack') / 100;
    const max = said(c.words, /up to \+([\d.]+)%/, 'the most') / 100;
    const fights = [begun(c.mode, undefined, { calm: true }).b, begun(c.mode, c.load, { calm: true }).b];
    const kills = Math.round(max / per) + 2;
    for (let k = 0; k <= kills; k++) {
      const [a, b] = fights.map((f) => blow(f, party(f)[0]));
      near(b / a - 1, Math.min(max, per * k), 0.0015, `${c.mode} the killer after ${k} foes`);
      near(blow(fights[1], party(fights[1])[1]) / blow(fights[0], party(fights[0])[1]) - 1, 0, 1e-9, 'another hero gains none of it');
      for (const f of fights) {
        const [x, y] = party(f);
        x.hp = Math.round(x.maxHp / 2);
        y.hp = Math.round(y.maxHp / 2);
        const before = [x.hp, y.hp];
        fell(f, x, addUnit(f, foes(f)[0].def, 0, 0));
        if (f === fights[1]) {
          near((x.hp - before[0]) / x.maxHp, heal, 0.5 / x.maxHp + 1e-9, `${c.mode} the killer's heal`);
          near((y.hp - before[1]) / y.maxHp, others, 0.5 / y.maxHp + 1e-9, `${c.mode} another hero's heal`);
        }
      }
    }
    return ['heal', 'all', 'per', 'max'];
  },
};

for (const mode of MODES) {
  test(`kept relics: each relic at each rank gives what its card says, in ${mode === 'army' ? 'an army run' : mode === 'daily' ? 'the daily' : mode === 'road' ? 'the Long Road' : 'a quest battle'}`, () => {
    for (const id of KEPT_IDS) {
      const measure = MEASURES[id];
      assert.ok(measure, `${id} has no measure in test/fix-paid-relics.test.ts: add one, so its card is held to the fight`);
      for (let rank = 1; rank <= ranksOf(id); rank++) {
        const held = measure({ mode, load: loadAt(id, rank), rank, words: keptRule(id, rank) });
        for (const key of Object.keys(KEPT[id].n)) assert.ok(held.includes(key), `${id}: its number "${key}" is not held to the fight`);
      }
    }
  });
}

test("kept relics: a fight with the party's relics off is the plain fight, and each mode's run carries what is set", () => {
  for (const mode of MODES) {
    const a = begun(mode).b;
    assert.equal(a.kr, undefined, mode);
    assert.equal(a.keptRelics, undefined, mode);
    const three: KeptLoadout = [{ id: 'squireSignet', rank: 2 }, { id: 'barracksQuilt', rank: 3 }, { id: 'scribeInkwell', rank: 4 }];
    assert.deepEqual(begun(mode, three).b.keptRelics, three, mode);
  }
});

test('kept relics: the next-rank line on a card reads the same numbers as the rule, and names only what changes', () => {
  for (const id of KEPT_IDS) {
    for (let r = 1; r < ranksOf(id); r++) {
      const lines = rankDiff(id, r, r + 1);
      const [now, next] = [keptRule(id, r), keptRule(id, r + 1)];
      for (const line of lines) {
        const [, from, to] = /(\S+ ?s?) → (\S+ ?s?)$/.exec(line) ?? [];
        assert.ok(from && to && from !== to, `${id} ${r}: "${line}" shows a change`);
        // (each side's number is on that rank's own card)
        const num = (s: string): string => /[\d.]+/.exec(s)![0];
        const on = (rule: string, n: string, add = 0): boolean => new RegExp(`(^|[^\\d.])${String(Number(n) + add).replace('.', '\\.')}([^\\d.]|\\.$|$)`).test(rule);
        const lives = line.startsWith('Lives');
        assert.ok(on(now, num(from), lives ? LIVES : 0), `${id} ${r}: "${line}": ${num(from)} is not on the card "${now}"`);
        assert.ok(on(next, num(to), lives ? LIVES : 0), `${id} ${r + 1}: "${line}": ${num(to)} is not on the card "${next}"`);
      }
      // (a rank that changes the card's words has a line, unless the change is a rule's words alone: the Cord's second trait, the Codex's resistances)
      if (now.replace(/[^\d.×%]/g, '') !== next.replace(/[^\d.×%]/g, '')) assert.ok(lines.length > 0, `${id} ${r}: the numbers change and no line says so`);
    }
  }
  // (FIX-PAID: these two read wrong before: half lives, and a Whetstone step that showed no change)
  assert.deepEqual(rankDiff('marrowChalice', 1, 2), ['Lives +1 → +2', 'Rise after 4 s → 3.7 s']);
  assert.deepEqual(rankDiff('marrowChalice', 2, 3), ['Rise after 3.7 s → 3.3 s']);
  assert.deepEqual(rankDiff('bloodWhetstone', 2, 3), ['A foe +2.5% → +3%', 'Most +15% → +18%']);
});

test('kept relics: the Marrow Chalice still gives whole lives, +1 +2 +2 +3 +3 (FIX-RULES), in every mode; none in a quest battle with no lives', () => {
  for (const mode of MODES) {
    [1, 2, 2, 3, 3].forEach((n, i) => {
      const { run, b } = begun(mode, loadAt('marrowChalice', i + 1));
      assert.equal(livesMax(run), LIVES + n, `${mode} rank ${i + 1}`);
      assert.equal(b.lives!.left, LIVES + n);
    });
  }
  // (the Long Road: walking on refills them to the same)
  const road = begun('road', loadAt('marrowChalice', 5)).run;
  road.lives = 7;
  road.cleared = road.over = true;
  walkOn(road);
  assert.equal(livesLeft(road), LIVES + 3);
  // (FIX-PAID: a quest battle whose paper says "No lives" has none, whatever the king carries; it had the Chalice's one to three)
  const none = allQuestBattles().filter((q) => q.rules?.noHearts);
  assert.ok(none.length > 0);
  let fought = 0;
  for (const qb of none) {
    const m = save();
    (m.quests = blankQuests()).won = [qb.id];
    m.unlocked = Object.values(UNITS).filter((d) => d.side === 'hero' && !d.summon).map((d) => d.id);
    const run = startQuestBattle(m, qb.id, m.party);
    if (!run) continue;
    fought++;
    assert.equal(livesLeft(run), 0, `${qb.id} without the Chalice`);
    for (let rank = 1; rank <= RANK_MAX; rank++) {
      run.keptRelics = loadAt('marrowChalice', rank);
      assert.equal(livesLeft(run), 0, `${qb.id}: no lives with the Chalice at rank ${rank}`);
      assert.equal(startStage(run).lives!.left, 0);
    }
  }
  assert.ok(fought > 0, 'a no-lives battle was begun');
});

// ---- part 1: shards, ranks and what they cost ------------------------------------------------------------------------------------

const RANKED = KEPT_IDS.filter((id) => KEPT[id].rarity !== 'unique');
const UNIQUES = KEPT_IDS.filter((id) => KEPT[id].rarity === 'unique');

test('shards: each rank costs what the card shows, no shard is lost on the way, and a shard past the last rank is crowns', () => {
  for (const id of RANKED) {
    const m = save();
    const r = reliquaryOf(m);
    const starter = STARTER_RELICS.includes(id);
    assert.equal(r.ranks[id] ?? 0, starter ? 1 : 0, `${id} begins ${starter ? 'at rank I' : 'locked'}`);
    let given = 0;
    let spent = 0;
    // (a shard at a time, as the altar and the chests trickle them in)
    for (let rank = r.ranks[id] ?? 0; rank < RANK_MAX; rank++) {
      const need = shardsNeed(id, rank)!;
      assert.ok(need > 0);
      for (let i = 1; i <= need; i++) {
        const crowns = m.crowns;
        const g = addShards(m, id, 1);
        given++;
        assert.equal(m.crowns, crowns, `${id}: no crowns below the last rank`);
        assert.equal(g.to, i < need ? rank : rank + 1, `${id}: rank ${rank} needs exactly ${need}`);
        assert.equal(r.shards[id] ?? 0, i < need ? i : 0, `${id}: the shards held are the shards given`);
      }
      spent += need;
    }
    assert.equal(given, spent);
    assert.equal(r.ranks[id], RANK_MAX);
    assert.equal(shardsNeed(id, RANK_MAX), undefined);
    // (past the last rank: each shard its rarity's crowns, none held, the rank as it was)
    const rate = OVER_CROWNS[KEPT[id].rarity as keyof typeof OVER_CROWNS];
    assert.ok(rate > 0);
    for (const n of [1, 2, 7]) {
      const crowns = m.crowns;
      assert.deepEqual(shardsPeek(m, id, n), { to: RANK_MAX, crowns: n * rate });
      const g = addShards(m, id, n);
      assert.equal(g.crowns, n * rate);
      assert.equal(m.crowns - crowns, n * rate, `${id}: ${n} shards past rank V pay ${n * rate} crowns`);
      assert.equal(r.shards[id], undefined);
      assert.equal(r.ranks[id], RANK_MAX);
    }
    // (and the same in one heap: a locked relic given everything at once, with some to spare)
    const all = save();
    const total = [0, 1, 2, 3, 4].slice(reliquaryOf(all).ranks[id] ?? 0).reduce((s, rank) => s + shardsNeed(id, rank)!, 0);
    const peek = shardsPeek(all, id, total + 3);
    const was = all.crowns;
    const heap = addShards(all, id, total + 3);
    assert.deepEqual([heap.to, heap.crowns], [RANK_MAX, 3 * rate]);
    assert.deepEqual(peek, { to: heap.to, crowns: heap.crowns }, 'the peek is what the open gives');
    assert.equal(all.crowns - was, 3 * rate);
    // (a heap that stops short keeps its change)
    const short = save();
    addShards(short, id, total - 1);
    assert.equal(reliquaryOf(short).ranks[id], RANK_MAX - 1);
    assert.equal(reliquaryOf(short).shards[id], shardsNeed(id, RANK_MAX - 1)! - 1);
  }
});

test('shards: a Unique takes none and is named by no seller; every seller draws only relics that take shards', () => {
  for (const id of UNIQUES) {
    const m = save();
    const crowns = m.crowns;
    assert.deepEqual([addShards(m, id, 5).to, m.crowns, reliquaryOf(m).shards[id]], [0, crowns, undefined], id);
    assert.equal(shardsNeed(id, 0), undefined);
    assert.equal(ranksOf(id), 1);
  }
  for (const id of Object.values(ARMY_RELIC)) assert.ok(RANKED.includes(id), `an army's own relic takes shards: ${id}`);
  const drawn = new Set<KeptId>();
  for (let seed = 1; seed <= 400; seed++) {
    for (const kind of Object.keys(CHEST_BUNDLES) as (keyof typeof CHEST_BUNDLES)[]) drawn.add(chestRelics(seed, kind)!.id);
    for (const x of relicShelf(seed, DAY + (seed % 7), 6)) drawn.add(x.id);
    drawn.add(traderRelic(seed, 'caravan', seed)!.id);
    for (const x of firstClearRelic(seed, ARMY, 3, 3)) drawn.add(x.id);
  }
  const m = save();
  m.stones = 600;
  for (const p of altarPull(m, 600)) drawn.add(p.id);
  for (const id of drawn) assert.ok(RANKED.includes(id), `${id} is drawn and takes shards`);
  // (and every relic that takes shards can be come by)
  for (const id of RANKED) assert.ok(drawn.has(id), `${id} is never drawn`);
});

test('shards: the Relic Altar charges a raven a pull for the shards its line says, and its pity comes when it says', () => {
  for (const seed of [1, 2, 3]) {
    const m = startedMeta(seed);
    m.stones = ALTAR_PITY * 2 + 1;
    const crowns = m.crowns;
    let over = 0;
    for (let i = 1; i <= ALTAR_PITY * 2; i++) {
      const had: number = m.stones ?? 0;
      const held = (id: KeptId): number => reliquaryOf(m).shards[id] ?? 0;
      const [p] = altarPull(m, 1);
      assert.equal(had - (m.stones ?? 0), ALTAR_COST, 'a raven a pull');
      assert.equal(p.n, ALTAR_SHARDS);
      assert.equal(p.pity, i % ALTAR_PITY === 0);
      if (p.pity) assert.equal(KEPT[p.id].rarity, 'legendary', `pull ${i} is a Legendary's`);
      assert.ok(Object.keys(ALTAR_ODDS).includes(KEPT[p.id].rarity));
      over += p.crowns;
      assert.ok(p.to > p.from || p.crowns > 0 || held(p.id) > 0, 'the shards went somewhere');
    }
    assert.equal(m.crowns - crowns, over);
    m.stones = 0;
    assert.deepEqual(altarPull(m, 1), [], 'no raven, no pull');
  }
});

test("shards: Hester's shelf and the caravan charge their price for their bundle; a bundle of a relic at its last rank says what it will come to", () => {
  const m = save();
  m.crowns = 1e6;
  m.stall = { day: DAY, sold: {}, spent: 1e6 };
  const wares = stockOf(m, DAY).relics;
  assert.equal(wares.length, SHELF.length + (m.castle.armoury >= 5 ? 1 : 0));
  for (const w of wares) {
    if (w.type !== 'relic') continue;
    const row = SHELF.find((s) => s.rarity === KEPT[w.relic].rarity)!;
    assert.deepEqual([w.n, w.price], [row.n, row.price], `${w.key}: the shelf's own bundle and price`);
    const r = reliquaryOf(m);
    const before = { crowns: m.crowns, rank: r.ranks[w.relic] ?? 0, held: r.shards[w.relic] ?? 0 };
    assert.equal(overWarning(m, w.relic, w.n), '', 'nothing to warn of below the last rank');
    const got = buyWare(m, w.key, DAY);
    if (!got) continue; // (a standing the save has not reached)
    assert.equal(before.crowns - m.crowns, w.price, `${w.key}: the price is what is charged`);
    assert.ok(got.type === 'relic' && got.gain.n === w.n && got.gain.crowns === 0);
    // (the shards are all there: in the rank they bought, or held)
    let owed = before.held + w.n;
    for (let rank = before.rank; rank < (r.ranks[w.relic] ?? 0); rank++) owed -= shardsNeed(w.relic, rank)!;
    assert.equal(r.shards[w.relic] ?? 0, owed, `${w.key}: every shard counted`);
  }
  // (the same shelf with every relic at its last rank: the sheet says the shards will be crowns, and how many; they are)
  const top = save();
  top.crowns = 1e6;
  top.stall = { day: DAY, sold: {}, spent: 1e6 };
  for (const id of RANKED) addShards(top, id, 500);
  for (const w of stockOf(top, DAY).relics) {
    if (w.type !== 'relic') continue;
    const worth = w.n * OVER_CROWNS[KEPT[w.relic].rarity as keyof typeof OVER_CROWNS];
    assert.match(overWarning(top, w.relic, w.n), new RegExp(`highest rank: these shards would come to ${worth} crowns instead`));
    const crowns = top.crowns;
    // (and since the shop's half of FIX-PAID the sale is refused outright: it was at a loss every time, `worth` back for the price)
    assert.ok(worth < w.price);
    assert.equal(buyWare(top, w.key, DAY), null, `${w.key}: not sold at its last rank`);
    assert.equal(top.crowns, crowns, `${w.key}: nothing taken`);
  }
  assert.ok(CARAVAN_RELIC.n * OVER_CROWNS.epic < CARAVAN_RELIC.price);
});

test('shards: a chest, a first clear and the bosses’ trophies say so when their shards are past the last rank and come as crowns', () => {
  for (const id of RANKED) {
    const rate = OVER_CROWNS[KEPT[id].rarity as keyof typeof OVER_CROWNS];
    // (below the last rank: the plain line, as it was)
    const low = save();
    assert.equal(relicLoot(low, { id, n: 1 }, false).text, `1 relic shards · ${KEPT[id].name}`);
    // (at it: the peek and the open say the same crowns, and the open pays them)
    const m = save();
    addShards(m, id, 500);
    const crowns = m.crowns;
    const peek = relicLoot(m, { id, n: 4 }, false);
    assert.equal(m.crowns, crowns, 'a peek pays nothing');
    const open = relicLoot(m, { id, n: 4 }, true);
    assert.equal(peek.text, open.text);
    assert.equal(open.text, `4 relic shards · ${KEPT[id].name}${overWords(4 * rate)}`);
    assert.match(open.text, new RegExp(`${4 * rate} crowns instead`));
    assert.equal(m.crowns - crowns, 4 * rate);
  }
  assert.equal(overWords(0), '');
  // (the bosses' trophies of an army whose own relic is at its last rank)
  const m = save();
  const own = ARMY_RELIC[ARMY];
  addShards(m, own, 500);
  const run = armyRun(5, ARMY, HEROES);
  run.trophies = [1, 2, 3];
  const crowns = m.crowns;
  const home = settleFinds(m, run)!;
  const worth = 3 * TROPHY_SHARDS * OVER_CROWNS[KEPT[own].rarity as keyof typeof OVER_CROWNS];
  assert.deepEqual(home.relics, { id: own, n: 3 * TROPHY_SHARDS, rank: RANK_MAX, crowns: worth });
  assert.equal(m.crowns - crowns, worth);
  const fresh = save();
  const run2 = armyRun(5, ARMY, HEROES);
  run2.trophies = [1];
  assert.equal(settleFinds(fresh, run2)!.relics!.crowns, undefined, 'no crowns named when every shard counted');
});

// ---- part 2: the runes --------------------------------------------------------------------------------------------------------------

/** A rune of a level made the game's way: level I runes into the bag, merged up two at a time. Returns its id. */
function forge(s: RuneState, kind: RuneKind, lv: number): number {
  if (lv === 1) {
    const r: Rune = { id: s.next++, kind, lv: 1 };
    addRune(s, r);
    return r.id;
  }
  const onto = forge(s, kind, lv - 1);
  const dropped = forge(s, kind, lv - 1);
  const made = mergeRunes(s, dropped, onto);
  assert.ok(made && made.lv === lv && made.kind === kind && made.id === onto, `two ${kind} ${lv - 1} make one ${kind} ${lv}`);
  return made.id;
}
/** Forge a rune on a run and set it on a hero kind. */
function wearNew(run: Run, hero: string, kind: RuneKind, lv: number): number {
  const id = forge(run.runes!, kind, lv);
  assert.ok(setRune(run.runes!, hero, id));
  return id;
}
/** The hero of a kind on the field. */
const heroOf = (b: Battle, kind: string): Unit => b.units.find((u) => u.side === 'hero' && u.def === kind && u.tag !== undefined)!;
/** The numbers on a rune's card, by what they are. */
function runeSaid(kind: RuneKind, lv: number): Record<string, number> {
  const words = runeText({ kind, lv: lv as RuneLv });
  const out: Record<string, number> = {};
  const take = (key: string, re: RegExp, k = 0.01): void => {
    const hit = re.exec(words);
    if (hit) out[key] = Number(hit[1]) * k;
  };
  take('atk', /\+([\d.]+)% attack(?! speed)/);
  take('def', /\+([\d.]+) defence/, 1);
  take('hp', /\+([\d.]+)% hp/);
  take('pow', /\+([\d.]+)% skill power/);
  take('atkSpeed', /\+([\d.]+)% attack speed/);
  take('moveSpeed', /\+([\d.]+)% move speed/);
  take('crit', /\+([\d.]+)% crit chance/);
  take('regen', /mends ([\d.]+)% hp a second/);
  take('resist', /\+([\d.]+)% resist/);
  assert.ok(Object.keys(out).length > 0, `${kind} ${lv}: "${words}" names a number`);
  return out;
}
const WEARER = 'knight';

/** Hold a worn rune's card to the fight: the wearer in the fight with the rune against the same fight without it. */
function holdRune(mode: Mode, kind: RuneKind, lv: number): void {
  const what = `${mode} ${kind} ${lv}`;
  const wear = (r: Run): void => void wearNew(r, WEARER, kind, lv);
  const says = runeSaid(kind, lv);
  const bare = (o: { calm?: boolean; big?: boolean } = {}): Battle => begun(mode, undefined, o).b;
  const worn = (o: { calm?: boolean; big?: boolean } = {}): Battle => begun(mode, undefined, { ...o, tweak: wear }).b;
  const a = heroOf(bare(), WEARER);
  const x = heroOf(worn(), WEARER);
  assert.ok(a && x, `${what}: the ${WEARER} fights`);
  assert.equal(a.eq, undefined, 'the plain fight has no rune on it');
  // (every number the card names is measured below; a number it does not name is not given)
  const measured = new Set<string>();
  const others = party(worn()).filter((u) => u.def !== WEARER);
  party(bare()).filter((u) => u.def !== WEARER).forEach((u, i) => assert.deepEqual([atkOf(others[i]), others[i].maxHp, others[i].eq], [atkOf(u), u.maxHp, u.eq], `${what}: only the wearer has it`));
  if (says.atk !== undefined) {
    near(atkOf(x) / atkOf(a) - 1, says.atk, 1e-9, `${what} attack`);
    // (a real blow: the same swing of the wearer at the same foe, by the fight's own `swing`; the blow is its attack less the foe's defence)
    const dmg = (b: Battle): { dmg: number; base: number } => {
      const me = heroOf(b, WEARER);
      const foe = foes(b)[0];
      swing(b, me, foe, new Rng(7), []);
      return { dmg: b.pending[b.pending.length - 1].dmg, base: atkOf(me) - Math.max(0, defenceOf(foe) - pierceOf(me)) };
    };
    const [p, q] = [dmg(bare({ big: true })), dmg(worn({ big: true }))];
    near(q.dmg / p.dmg, q.base / p.base, 1.5 / p.dmg, `${what} a real blow`);
    measured.add('atk');
  } else assert.equal(atkOf(x), atkOf(a), `${what}: attack as it was`);
  if (says.hp !== undefined) {
    // (to the point or two the rounding leaves: the health is made whole twice, once with the rune and once with the traits)
    near(x.maxHp, a.maxHp * (1 + says.hp), 2, `${what} health`);
    assert.equal(x.hp, x.maxHp);
    measured.add('hp');
  } else assert.equal(x.maxHp, a.maxHp, `${what}: health as it was`);
  if (says.def !== undefined) {
    near(defenceOf(x) - defenceOf(a), says.def, 1e-9, `${what} defence`);
    // (a real blow taken: a foe strong enough to feel it swings at the wearer in both fights)
    const taken = (b: Battle): { dmg: number; base: number } => {
      const me = heroOf(b, WEARER);
      const foe = foes(b)[0];
      foe.power = 500 / UNITS[foe.def].atk;
      swing(b, foe, me, new Rng(7), []);
      return { dmg: b.pending[b.pending.length - 1].dmg, base: atkOf(foe) - Math.max(0, defenceOf(me) - pierceOf(foe)) };
    };
    const [p, q] = [taken(bare({ big: true })), taken(worn({ big: true }))];
    assert.ok(q.dmg < p.dmg, `${what}: a blow lands lighter`);
    near(q.dmg / p.dmg, q.base / p.base, 1.5 / p.dmg, `${what} a real blow taken`);
    measured.add('def');
  } else assert.equal(defenceOf(x), defenceOf(a), `${what}: defence as it was`);
  if (says.resist !== undefined) {
    // (a burn or a poison's bite: the fight's own `hurt`, as an ailment's)
    const bite = (b: Battle): number => {
      const me = heroOf(b, WEARER);
      me.shield = undefined;
      const was = me.hp;
      hurt(b, foes(b)[0], me, 1000, false, false, [], 'dot');
      return was - me.hp;
    };
    near(1 - bite(worn({ big: true })) / bite(bare({ big: true })), says.resist, 0.0015, `${what} resist`);
    measured.add('resist');
  }
  if (says.pow !== undefined) {
    near(x.eq!.tal!.runePow, says.pow, 1e-9, `${what} skill power`);
    // (and its skill does hit harder: the first skill blow of the same charged cast)
    const skill = (b: Battle): number => {
      const me = heroOf(b, WEARER);
      me.charge = 100;
      for (let i = 0; i < 400; i++) for (const e of stepBattle(b)) if (e.kind === 'hit' && e.by === me.id && e.src === 'skill') return e.dmg;
      return 0;
    };
    const [p, q] = [skill(bare({ big: true })), skill(worn({ big: true }))];
    assert.ok(p > 0 && q > p, `${what}: its skill hits harder (${q} against ${p})`);
    measured.add('pow');
  }
  if (says.atkSpeed !== undefined) {
    // (the time a blow takes, by the fight's own `swing`)
    const ms = (b: Battle): number => {
      const me = heroOf(b, WEARER);
      me.hasteUntil = undefined;
      swing(b, me, foes(b)[0], new Rng(7), []);
      return me.busyUntil - b.t;
    };
    const [p, q] = [ms(bare({ big: true })), ms(worn({ big: true }))];
    near(p / q - 1, says.atkSpeed, 0.5 / q + 1e-3, `${what} attack speed`);
    measured.add('atkSpeed');
  }
  if (says.moveSpeed !== undefined) {
    // (its first step of the fight, the same step in both; level V's flourish is a burst of haste at the start, which only shortens it)
    const step = (b: Battle): number => {
      const me = heroOf(b, WEARER);
      for (let i = 0; i < 300; i++) {
        stepBattle(b);
        if (me.step) return me.step.ms;
      }
      return 0;
    };
    // (FIX-PAID 2, `MOVE_EVEN`: a quickened step is its share off the step as the tick has it, the wait owed to the next; over a walk that is
    //  the card's share of the steps really taken, which `fix-paid-moves` counts)
    const [p, q] = [Math.ceil(step(bare({ big: true })) / TICK_MS) * TICK_MS, step(worn({ big: true }))];
    assert.ok(p > 0 && q > 0);
    if (lv < 5) near(p / q - 1, says.moveSpeed, 1 / q + 1e-3, `${what} move speed`);
    else assert.ok(p / q - 1 >= says.moveSpeed - 1 / q - 1e-3, `${what} move speed`);
    measured.add('moveSpeed');
  }
  if (says.crit !== undefined) {
    const [p, q] = [bare(), worn()];
    near(critOf(q, heroOf(q, WEARER)).chance - critOf(p, heroOf(p, WEARER)).chance, says.crit, 1e-9, `${what} crit chance`);
    measured.add('crit');
  }
  if (says.regen !== undefined) {
    // (ten seconds of a real fight with the wearer hurt and the foes harmless: what it mends of itself a second)
    const mend = (b: Battle): number => {
      const me = heroOf(b, WEARER);
      me.maxHp = 100000;
      me.hp = 50000; // (hurt, but far enough from death that a burn's share of this made-up health does not end the ten seconds early)
      me.eq?.abilities.splice(0); // (its signature and flourish mend too: the number on the card is the steady mending alone)
      let got = 0;
      const t0 = b.t;
      for (let i = 0; i < 100; i++) for (const e of stepBattle(b)) if (e.kind === 'heal' && e.to === me.id && e.by === me.id) got += e.amount;
      assert.ok(me.alive, `${what}: the wearer lives through the ten seconds`);
      return got / me.maxHp / ((b.t - t0) / 1000);
    };
    near(mend(worn({ calm: true })) - mend(bare({ calm: true })), says.regen, 1e-5, `${what} mending a second`);
    measured.add('regen');
  }
  assert.deepEqual([...measured].sort(), Object.keys(says).sort(), `${what}: every number on its card is measured`);
}

test('runes: each kind at each level, worn in a real fight, gives what its card says (an army run)', () => {
  for (const kind of RUNE_KINDS) for (let lv = 1; lv <= 5; lv++) holdRune('army', kind, lv);
});
test('runes: and in the daily, on the Long Road and in a quest battle (each kind at levels I, III and V)', () => {
  for (const mode of ['daily', 'road', 'quest'] as const) for (const kind of RUNE_KINDS) for (const lv of [1, 3, 5]) holdRune(mode, kind, lv);
});

test('runes: a higher level is never worse, and the card tells a number at its cap (Hawk, Wellspring, Bulwark’s resist)', () => {
  for (const kind of RUNE_KINDS) {
    for (let lv = 2; lv <= 5; lv++) {
      const [lo, hi] = [runeSaid(kind, lv - 1), runeSaid(kind, lv)];
      const stats = runeStats([{ id: 1, kind, lv: lv as RuneLv }])!;
      const was = runeStats([{ id: 1, kind, lv: (lv - 1) as RuneLv }])!;
      for (const key of Object.keys(hi)) {
        assert.ok(hi[key] >= lo[key], `${kind} ${lv}: ${key} is not less than at ${lv - 1}`);
        const cap = (CAPS as Record<string, number>)[key];
        // (a number that does not rise is one at its cap, and only there)
        if (hi[key] === lo[key]) assert.equal(hi[key], cap, `${kind} ${lv}: ${key} stands still only at its cap`);
        if (cap !== undefined) assert.ok(hi[key] <= cap + 1e-12);
      }
      // (its signature is stronger at every level, and level V adds its flourish)
      assert.ok(stats.abilities[0].s > was.abilities[0].s, `${kind} ${lv}: its signature grows`);
      assert.equal(stats.abilities.length, lv === 5 ? 2 : 1);
    }
  }
});

test('runes: taken off, the bonus is gone and the rune is in the bag; set again, it is back', () => {
  for (const kind of RUNE_KINDS) {
    for (const lv of [1, 4]) {
      let id = 0;
      const plain = heroOf(begun('army').b, WEARER);
      const on = begun('army', undefined, { tweak: (r) => (id = wearNew(r, WEARER, kind, lv)) });
      assert.deepEqual(on.run.runes!.worn[WEARER].map((r) => r.id), [id]);
      const off = begun('army', undefined, {
        tweak: (r) => {
          const mine = wearNew(r, WEARER, kind, lv);
          assert.ok(takeOffRune(r.runes!, WEARER, mine));
          assert.deepEqual(r.runes!.worn, {}, 'no hero wears it');
          assert.deepEqual(r.runes!.bag.map((q) => [q.id, q.kind, q.lv]), [[mine, kind, lv]], 'it is in the bag, as it was');
        },
      });
      const x = heroOf(off.b, WEARER);
      assert.deepEqual([x.eq, atkOf(x), x.maxHp, defenceOf(x)], [plain.eq, atkOf(plain), plain.maxHp, defenceOf(plain)], `${kind} ${lv}: taken off, nothing of it is left`);
      const again = begun('army', undefined, {
        tweak: (r) => {
          const mine = wearNew(r, WEARER, kind, lv);
          takeOffRune(r.runes!, WEARER, mine);
          assert.equal(dropRune(r.runes!, mine, { kind: WEARER }), 'set');
        },
      });
      assert.deepEqual(heroOf(again.b, WEARER).eq, heroOf(on.b, WEARER).eq, `${kind} ${lv}: set again, the same`);
    }
  }
});

test('runes: two of a kind and level make one of the next with exactly that level’s numbers; nothing else merges; level V is never merged away', () => {
  for (const kind of RUNE_KINDS) {
    for (let lv = 2; lv <= 5; lv++) {
      // (a rune merged up to the level is the level's rune: in the fight, the same hero as with one found at that level)
      const merged = heroOf(begun('army', undefined, { tweak: (r) => void wearNew(r, WEARER, kind, lv) }).b, WEARER);
      const found = heroOf(begun('army', undefined, { tweak: (r) => (addRune(r.runes!, { id: r.runes!.next++, kind, lv: lv as RuneLv }), void setRune(r.runes!, WEARER, r.runes!.next - 1)) }).b, WEARER);
      assert.deepEqual(merged.eq, found.eq, `${kind} ${lv}`);
      assert.deepEqual([atkOf(merged), merged.maxHp], [atkOf(found), found.maxHp]);
    }
    // (a merge onto a worn rune stays worn; two runes become one)
    const s: RuneState = { bag: [], worn: {}, next: 1 };
    const a = forge(s, kind, 2);
    setRune(s, WEARER, a);
    const b = forge(s, kind, 2);
    assert.equal(mergeRunes(s, b, a)!.lv, 3);
    assert.deepEqual([s.bag.length, s.worn[WEARER].map((r) => [r.id, r.lv])], [0, [[a, 3]]]);
    // (not with another kind, nor another level)
    const other = RUNE_KINDS[(RUNE_KINDS.indexOf(kind) + 1) % RUNE_KINDS.length];
    const o3 = forge(s, other, 3);
    const k2 = forge(s, kind, 2);
    const count = allRunes(s).length;
    assert.equal(mergeRunes(s, o3, a), null, 'another kind');
    assert.equal(mergeRunes(s, k2, a), null, 'another level');
    assert.equal(allRunes(s).length, count, 'a refused merge loses nothing');
  }
  // (two level V runes of a kind: no merge by a drag, a tap, Merge all, or a full bag; both are still there)
  for (const kind of RUNE_KINDS) {
    const s: RuneState = { bag: [], worn: {}, next: 1 };
    const [v1, v2] = [{ id: s.next++, kind, lv: 5 as RuneLv }, { id: s.next++, kind, lv: 5 as RuneLv }];
    addRune(s, v1);
    addRune(s, v2);
    assert.equal(canMerge(v1, v2), false);
    assert.equal(mergeRunes(s, v1.id, v2.id), null);
    assert.equal(dropRune(s, v1.id, { rune: v2.id }), null);
    assert.deepEqual(mergeAll(s), []);
    assert.deepEqual(s.bag.map((r) => [r.id, r.lv]), [[v1.id, 5], [v2.id, 5]]);
    // (worn together, both count)
    setRune(s, WEARER, v1.id);
    setRune(s, WEARER, v2.id);
    assert.equal(s.worn[WEARER].length, 2);
  }
});

test('runes: a wearer who falls keeps its runes: nothing while it is down, everything again when a life raises it, and into the next wave', () => {
  const wear = (r: Run): void => {
    // (a run begun before ONE-RUNE, three runes on one hero, so every one of them is seen to come back)
    delete r.runes!.slots;
    wearNew(r, WEARER, 'bulwark', 3);
    wearNew(r, WEARER, 'wellspring', 2);
    wearNew(r, WEARER, 'ember', 2);
  };
  const { b, run } = begun('army', undefined, { tweak: wear, calm: true });
  const x = heroOf(b, WEARER);
  const was = { eq: JSON.stringify(x.eq), maxHp: x.maxHp, atk: atkOf(x), worn: JSON.stringify(run.runes!.worn) };
  fell(b, foes(b)[0], x);
  assert.equal(x.alive, false);
  // (down: it mends nothing and strikes nothing)
  let whileDown = 0;
  for (let i = 0; i < 80 && !x.alive; i++) for (const e of stepBattle(b)) if ((e.kind === 'heal' && e.to === x.id && !x.alive) || (e.kind === 'swing' && e.by === x.id)) whileDown++;
  assert.equal(whileDown, 0);
  assert.ok(x.alive, 'a life raises it');
  assert.deepEqual([JSON.stringify(x.eq), x.maxHp, atkOf(x)], [was.eq, was.maxHp, was.atk], 'risen, it has every rune’s numbers');
  // (and they work: Wellspring II mends its share a second again)
  // (hurt, but not so badly that its once-a-fight spring answers: the steady mending alone)
  x.hp = Math.round(x.maxHp * 0.6);
  let mended = 0;
  for (let i = 0; i < 50; i++) for (const e of stepBattle(b)) if (e.kind === 'heal' && e.to === x.id && e.by === x.id) mended += e.amount;
  near(mended / x.maxHp / 5, runeSaid('wellspring', 2).regen, 2e-3, 'mending a second after rising');
  // (the wave won with the wearer down: the runes are still its kind's, and it wears them in the next wave)
  fell(b, foes(b)[0], x);
  for (const u of b.units) if (u.side === 'foe') u.alive = false;
  b.phase = 'won';
  noteFight(run, b);
  finish(run, true, 1);
  assert.equal(run.stage, 2);
  const worn = run.runes!.worn[WEARER].map((r) => `${r.kind}${r.lv}`);
  assert.deepEqual(worn, ['bulwark3', 'wellspring2', 'ember2']);
  const next = startStage(run);
  autoDeploy(next, run, base('army').m);
  fight(next);
  const y = heroOf(next, WEARER);
  const want = [runeSaid('bulwark', 3).hp, runeSaid('bulwark', 3).def, runeSaid('wellspring', 2).regen, runeSaid('ember', 2).atk];
  [y.eq!.hp, y.eq!.def, y.eq!.regen, y.eq!.atk].forEach((v, i) => near(v, want[i], 1e-9, `the next wave, number ${i}`));
});

test('runes: the bag holds six; a seventh merges with a twin in the bag, else the lowest is broken for gold; a rune taken off is always kept', () => {
  const full = (): { run: Run; s: RuneState } => {
    const run = JSON.parse(JSON.stringify(base('army').run)) as Run;
    const s = run.runes!;
    (['ember', 'hawk', 'gale', 'arcana', 'bulwark', 'wellspring'] as RuneKind[]).forEach((kind, i) => addRune(s, { id: s.next++, kind, lv: (i < 5 ? 2 : 1) as RuneLv }));
    assert.equal(s.bag.length, BAG_MAX);
    return { run, s };
  };
  const drop = (run: Run, kind: RuneKind, lv: number): ReturnType<typeof stow> => stow(run, runeGear({ id: run.runes!.next++, kind, lv: lv as RuneLv }, 'charm'));
  const lvs = (s: RuneState): string => s.bag.map((r) => `${r.kind}${r.lv}`).sort().join(' ');
  // (a twin in the bag: merged, no gold, nothing broken)
  let { run, s } = full();
  let gold = run.gold;
  let res = drop(run, 'wellspring', 1)!;
  assert.deepEqual([res.merged?.lv, res.broke, run.gold - gold, s.bag.length], [2, undefined, 0, BAG_MAX]);
  assert.equal(lvs(s), 'arcana2 bulwark2 ember2 gale2 hawk2 wellspring2');
  // (no twin, and it is the least: the new rune is broken, its gold paid, the bag as it was, and the run says so)
  res = drop(run, 'ember', 1)!;
  assert.deepEqual([res.merged, res.broke?.lv, res.broke?.kind, run.gold - gold, s.bag.length], [undefined, 1, 'ember', BREAK_GOLD, BAG_MAX]);
  assert.equal(lvs(s), 'arcana2 bulwark2 ember2 gale2 hawk2 wellspring2');
  assert.ok(run.found?.some((f) => f.includes(`broken for ${BREAK_GOLD} gold`)));
  // (no twin, and it is better than the least: the least goes, for the same gold)
  ({ run, s } = full());
  gold = run.gold;
  res = drop(run, 'hawk', 4)!;
  assert.deepEqual([res.broke?.kind, res.broke?.lv, run.gold - gold, s.bag.length], ['wellspring', 1, BREAK_GOLD, BAG_MAX]);
  assert.ok(s.bag.some((r) => r.kind === 'hawk' && r.lv === 4));
  // (a rune taken off a hero with the bag full is kept: the bag holds a seventh, nothing is broken)
  ({ run, s } = full());
  // (a run begun before ONE-RUNE: three sockets to empty at once)
  delete s.slots;
  for (let i = 0; i < SOCKETS; i++) setRune(s, WEARER, s.bag[0].id);
  for (let i = 0; i < SOCKETS; i++) addRune(s, { id: s.next++, kind: 'gale', lv: 4 });
  assert.equal(s.bag.length, BAG_MAX);
  const total = allRunes(s).length;
  for (const r of [...s.worn[WEARER]]) assert.ok(takeOffRune(s, WEARER, r.id));
  assert.equal(s.bag.length, BAG_MAX + SOCKETS);
  assert.equal(allRunes(s).length, total, 'none lost');
  // (a fourth rune set on a hero sends one back to the bag, not away)
  for (let i = 0; i < SOCKETS + 1; i++) setRune(s, WEARER, s.bag[0].id);
  assert.equal(s.worn[WEARER].length, SOCKETS);
  assert.equal(allRunes(s).length, total);
});

test('runes: every won wave drops at least one and a boss’s two, but a run’s last wave none; a Long Road stretch’s last boss does, for the warband walks on with them', () => {
  /** Win the run's wave as the game settles it, and count the runes it dropped. */
  const win = (run: Run, m: Meta): number => {
    run.event = undefined;
    const b = startStage(run);
    autoDeploy(b, run, m);
    fight(b);
    for (const u of b.units) if (u.side === 'foe') u.alive = false;
    b.phase = 'won';
    noteFight(run, b);
    finish(run, true, 3);
    return (run.dropped ?? []).length;
  };
  assert.ok(RUNE_FLOOR.on);
  for (const mode of ['army', 'daily', 'quest'] as const) {
    const m = save();
    const run = runOf(mode, m);
    const drops: number[] = [];
    for (let i = 0; i < 40 && !run.over; i++) {
      const boss = startStage(run).units.some((u) => u.side === 'foe' && isBoss(u.def));
      const n = win(run, m);
      drops.push(n);
      if (!run.over) assert.ok(n >= (boss ? RUNE_FLOOR.boss : RUNE_FLOOR.wave), `${mode} wave ${drops.length}: ${n} rune${n === 1 ? '' : 's'}`);
      autoRound(run, m, true);
    }
    assert.ok(run.cleared, `${mode} is cleared`);
    assert.equal(drops[drops.length - 1], 0, `${mode}: the last wave drops none (no fight is left to wear it in)`);
  }
  // (the Long Road: the stretch's tenth wave is its last boss, and the road goes on)
  const m = save();
  const road = runOf('road', m);
  for (let leg = 1; leg <= 2; leg++) {
    for (let stage = 1; stage <= 10; stage++) {
      assert.equal(road.stage, stage);
      const n = win(road, m);
      assert.ok(n >= (stage === 5 || stage === 10 ? RUNE_FLOOR.boss : RUNE_FLOOR.wave), `the road, stretch ${leg} stage ${stage}: ${n}`);
      if (stage < 10) autoRound(road, m, true);
    }
    assert.ok(road.cleared && road.over);
    const held = allRunes(road.runes!).map((r) => r.id).sort();
    assert.ok(held.length > 0);
    walkOn(road);
    assert.deepEqual(allRunes(road.runes!).map((r) => r.id).sort(), held, 'walking on keeps every rune, worn and in the bag');
    autoRound(road, m, true);
  }
});

test('runes: an old run’s retired kinds (Warding, the Keystone) become Bulwark and Ember at their own level, and fight as those', () => {
  assert.deepEqual(RETIRED_KINDS, { warding: 'bulwark', keystone: 'ember' });
  for (const [old, now] of Object.entries(RETIRED_KINDS) as [string, RuneKind][]) {
    assert.ok(RUNE_KINDS.includes(now));
    for (let lv = 1; lv <= 5; lv++) {
      const run = JSON.parse(JSON.stringify(base('army').run)) as Run & { runes: unknown };
      (run as { runes: unknown }).runes = readRunes({ bag: [{ id: 7, kind: old, lv }], worn: { [WEARER]: [{ id: 3, kind: old, lv }] }, next: 8 });
      const s = (run as Run).runes!;
      assert.deepEqual(s.worn[WEARER], [{ id: 3, kind: now, lv }], `${old} ${lv} worn is ${now} ${lv} worn`);
      assert.deepEqual(s.bag, [{ id: 7, kind: now, lv }]);
      const b = startStage(run as Run);
      autoDeploy(b, run as Run, base('army').m);
      fight(b);
      const fresh = heroOf(begun('army', undefined, { tweak: (r) => (addRune(r.runes!, { id: 3, kind: now, lv: lv as RuneLv }), void setRune(r.runes!, WEARER, 3)) }).b, WEARER);
      assert.deepEqual(heroOf(b, WEARER).eq, fresh.eq, `${old} ${lv} fights as ${now} ${lv}`);
      // (and the two merge as any twins do, below V)
      if (lv < 5) assert.equal(mergeRunes(s, 7, 3)?.lv, lv + 1);
    }
  }
  // (a kind the game never had is dropped, and never crashes a fight)
  assert.deepEqual(readRunes({ bag: [{ id: 1, kind: 'nope', lv: 2 }], worn: {}, next: 2 }), { bag: [], worn: {}, next: 2 });
});
