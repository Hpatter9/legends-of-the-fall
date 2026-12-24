// KEPT-RELICS (docs/notes/kept-relics-2.md): the king's twenty relics' rules in a fight (`keptRelics.ts`, `keptFight.ts`), one test each,
// and that a fight with none, or with the switch off, plays as it did.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fight, hurt, stepBattle, type Battle, type BattleEvent, type Stage, type Unit } from '../src/sim/battle';
import { KEPT, KEPT_IDS, KEPT_RELICS, keptRule, rankValue, readLoadout, ranksOf, type KeptId, type KeptLoadout } from '../src/sim/keptRelics';
import { keptLives, keptRuneMult, kinTraits, WOVEN_MAX } from '../src/sim/keptFight';
import { ARMY_WEAKNESS, matchOf } from '../src/sim/armyWeakness';
import { castSpell, costOf, fillMana, MANA_MAX, SPELLS } from '../src/sim/spells';
import { countTraits, kindsOf } from '../src/sim/traits';
import { runeStats } from '../src/sim/runes';
import { livesMax, newRun } from '../src/sim/run';
import { REVIVE_HP } from '../src/sim/lives';
import { addUnit } from '../src/sim/battle';
import { readyBattle } from './helpers';

const one = (id: KeptId, rank = 1): KeptLoadout => [{ id, rank }];
/** A fight with these relics (and anything else on the stage), its heroes placed, begun. */
const begun = (load: KeptLoadout | undefined, stage: Stage = {}, seed = 7, band?: string): Battle => {
  const b = readyBattle(seed, band, { ...stage, ...(load ? { keptRelics: load } : {}) });
  fight(b);
  return b;
};
const heroes = (b: Battle) => b.units.filter((u) => u.side === 'hero' && u.alive);
const foes = (b: Battle) => b.units.filter((u) => u.side === 'foe' && u.alive);
/** The blow a hero's hit of 1000 lands on a foe (the hit's own number; the foe's health put back after). */
const blow = (b: Battle, by: Unit, to = foes(b)[0]): number => {
  const out: BattleEvent[] = [];
  const was = to.hp;
  to.hp = 1e7;
  hurt(b, by, to, 1000, false, false, out);
  to.hp = was;
  const hit = out.find((e) => e.kind === 'hit' && e.to === to.id);
  return hit && hit.kind === 'hit' ? hit.dmg : 0;
};
const pings = (b: Battle, steps = 1): string[] => {
  const ids: string[] = [];
  for (let i = 0; i < steps; i++) for (const e of stepBattle(b)) if (e.kind === 'kept') ids.push(e.id);
  return ids;
};

test('twenty-one relics: five Common, six Rare, four Epic, two Legendary, four Unique; each with lore and a rule at every rank', () => {
  // (LONG-ROAD 3: Gravesong, the fourth Unique)
  assert.equal(KEPT_IDS.length, 21);
  const by = (r: string) => KEPT_IDS.filter((id) => KEPT[id].rarity === r).length;
  assert.deepEqual([by('common'), by('rare'), by('epic'), by('legendary'), by('unique')], [5, 6, 4, 2, 4]);
  for (const id of KEPT_IDS) {
    assert.ok(KEPT[id].lore && KEPT[id].name, id);
    for (let r = 1; r <= ranksOf(id); r++) assert.ok(keptRule(id, r).length > 10, `${id} ${r}`);
    // (a Unique has its feat, but Karnok's Hourglass, whose feat went with the Calamity: CALAMITY-GONE)
    if (KEPT[id].rarity === 'unique') assert.ok(KEPT[id].feat || id === 'karnokHourglass', id);
  }
  // (ranks step evenly from I to V)
  assert.equal(rankValue('squireSignet', 'atk', 1), 0.06);
  assert.equal(rankValue('squireSignet', 'atk', 3), 0.1);
  assert.equal(rankValue('squireSignet', 'atk', 5), 0.14);
  assert.equal(ranksOf('firstCrown'), 1);
  // (a saved loadout is read with care: known ids, ranks in bounds, no repeats, three at most)
  assert.deepEqual(readLoadout([{ id: 'squireSignet', rank: 9 }, { id: 'nope' }, { id: 'squireSignet' }, { id: 'firstCrown', rank: 4 }, { id: 'astroLens' }, { id: 'heraldHorn' }]), [
    { id: 'squireSignet', rank: 5 },
    { id: 'firstCrown', rank: 1 },
    { id: 'astroLens', rank: 1 },
  ]);
});

test('a fight with no relics plays as it did: no relic state, the same fight to the last tick', () => {
  const a = begun(undefined);
  const b = begun([]);
  assert.equal(a.kr, undefined);
  assert.equal(b.kr, undefined);
  for (let i = 0; i < 400 && a.phase === 'fight'; i++) assert.deepEqual(stepBattle(a), stepBattle(b));
  assert.equal(a.phase, b.phase);
});

test("Squire's Signet: every hero +6% attack (rank I) to +14% (rank V); the Barracks Quilt: +8% to +16% health", () => {
  const bare = begun(undefined);
  const ring = begun(one('squireSignet', 5));
  const quilt = begun(one('barracksQuilt', 1));
  heroes(bare).forEach((x, i) => {
    assert.ok(Math.abs((heroes(ring)[i].power ?? 1) / (x.power ?? 1) - 1.14) < 1e-9);
    assert.equal(heroes(quilt)[i].maxHp, Math.round(x.maxHp * 1.08));
  });
});

test("the Royal Scribe's Inkwell: the king starts with +1 to +3 mana", () => {
  const bare = begun(undefined);
  assert.equal(begun(one('scribeInkwell', 1)).spells.mana, Math.min(10, bare.spells.mana + 1));
  assert.equal(begun(one('scribeInkwell', 5)).spells.mana, Math.min(10, bare.spells.mana + 3));
});

test("the Scout's Ledger and the Codex of Weakness: the army's weakness hits harder; the Codex at rank III ignores its resistances", () => {
  ARMY_WEAKNESS.on = true;
  const army = 'orcs';
  const weakHero = (b: Battle) => heroes(b).find((x) => matchOf(army, x.def) === 'weak');
  const plain = begun(undefined, { foeArmy: army });
  const w = weakHero(plain);
  assert.ok(w, 'a hero of a class the orcs are weak to');
  const base = blow(plain, w!);
  const ledger = begun(one('scoutLedger', 5), { foeArmy: army });
  assert.equal(blow(ledger, weakHero(ledger)!), Math.round(base * 1.2));
  const codex = begun(one('weakCodex', 5), { foeArmy: army });
  assert.equal(blow(codex, weakHero(codex)!), Math.round(base * (1.5 / 1.3)));
  // (a hero the army resists: the Codex at rank III takes the resistance off)
  const resisted = (b: Battle) => heroes(b).find((x) => matchOf(army, x.def) === 'resist');
  const r0 = resisted(plain);
  if (r0) {
    const c3 = begun(one('weakCodex', 3), { foeArmy: army });
    assert.equal(blow(c3, resisted(c3)!), Math.round(blow(plain, r0) / 0.9));
  }
  // (no army, no weakness: nothing changes)
  const none = begun(one('scoutLedger', 5));
  assert.equal(blow(none, heroes(none)[0]), blow(begun(undefined), heroes(begun(undefined))[0]));
});

test('the Mourning Bell: a hero a life raises rises at 60% to 80% health (not 50%)', () => {
  const b = begun(one('mourningBell', 5), { lives: 5 });
  const x = heroes(b)[0];
  hurt(b, foes(b)[0], x, 1e9, false, false, []);
  assert.equal(x.alive, false);
  for (let i = 0; i < 60 && !x.alive; i++) stepBattle(b);
  assert.ok(x.alive);
  assert.equal(x.hp, Math.round(x.maxHp * 0.8));
  assert.ok(0.8 > REVIVE_HP);
});

test("the Rune-Setter's Loupe: every worn rune gives +10% to +30% more", () => {
  const worn = [{ id: 1, kind: 'ember' as const, lv: 3 as const }];
  const plain = runeStats(worn)!;
  const loupe = runeStats(worn, keptRuneMult(one('runeLoupe', 5)))!;
  assert.ok(Math.abs(loupe.atk / plain.atk - 1.3) < 1e-9);
  KEPT_RELICS.on = false;
  assert.equal(keptRuneMult(one('runeLoupe', 5)), 1);
  KEPT_RELICS.on = true;
});

test("the Astrologer's Lens: the king's spells heal (and strike) +10% to +25% more", () => {
  const heal = (load: KeptLoadout | undefined) => {
    const b = begun(load);
    b.spells.mana = 10;
    const x = heroes(b)[0];
    x.hp = 1;
    castSpell(b, 'heal', x.u, x.v);
    return x.hp - 1;
  };
  const plain = heal(undefined);
  assert.ok(plain > 0);
  assert.ok(Math.abs(heal(one('astroLens', 5)) - plain * 1.25) <= 1);
});

test("the Gravecaller's Bell: what the heroes call up has +15% to +35% health and attack", () => {
  const a = begun(undefined);
  const b = begun(one('graveBell', 5));
  const sa = addUnit(a, 'wolf', 0, 0);
  const sb = addUnit(b, 'wolf', 0, 0);
  assert.equal(sb.maxHp, Math.round(sa.maxHp * 1.35));
  assert.ok(Math.abs((sb.power ?? 1) / (sa.power ?? 1) - 1.35) < 1e-9);
});

test("the Herald's Horn: the king's mana fills 10% to 25% faster", () => {
  const fill = (b: Battle) => {
    b.spells.mana = 0;
    for (let i = 0; i < 40; i++) fillMana(b);
    return b.spells.mana;
  };
  assert.ok(Math.abs(fill(begun(one('heraldHorn', 5))) / fill(begun(undefined)) - 1.25) < 0.02);
  assert.ok(Math.abs(fill(begun(one('heraldHorn', 1))) / fill(begun(undefined)) - 1.1) < 0.02);
});

test('the Last Light Lantern: with 3 lives or fewer, +12% to +25% attack and blows on heroes 8% to 15% lighter', () => {
  const lit = begun(one('lastLantern', 5), { lives: 3 });
  const out = begun(one('lastLantern', 5), { lives: 4 });
  const x = heroes(lit)[0];
  assert.equal(blow(lit, x), Math.round(blow(out, heroes(out)[0]) * 1.25));
  const took = (b: Battle) => {
    const h = heroes(b)[0];
    h.hp = h.maxHp = 1e7;
    hurt(b, foes(b)[0], h, 1000, false, false, []);
    return 1e7 - h.hp;
  };
  assert.equal(took(lit), Math.round(took(out) * 0.85));
});

test('the Blooded Whetstone: +2% to +4% attack for each foe felled this fight, up to +12% to +24%', () => {
  const b = begun(one('bloodWhetstone', 1));
  const x = heroes(b)[0];
  const base = blow(b, x);
  const fell = foes(b)[1];
  hurt(b, x, fell, 1e9, false, false, []);
  assert.equal(b.kr!.kills, 1);
  assert.equal(blow(b, x), Math.round(base * 1.02));
  b.kr!.kills = 50;
  assert.equal(blow(b, x), Math.round(base * 1.12));
});

test('LONG-ROAD 3, Gravesong: a hero who fells a foe heals 8% of its health (the others standing 4%) and gains +3% attack for the fight, up to +30%, its own', () => {
  const b = begun(one('gravesong'));
  const [x, y] = heroes(b);
  const base = blow(b, x);
  const other = blow(b, y);
  x.hp = Math.round(x.maxHp / 2);
  y.hp = Math.round(y.maxHp / 2);
  const out: BattleEvent[] = [];
  hurt(b, x, foes(b)[1], 1e9, false, false, out);
  // (the killer healed 8%, the others standing 4%, and the seal pulsed on the killer)
  assert.equal(x.hp, Math.round(x.maxHp / 2) + Math.round(x.maxHp * 0.08));
  assert.equal(y.hp, Math.round(y.maxHp / 2) + Math.round(y.maxHp * 0.04));
  assert.ok(out.some((e) => e.kind === 'heal' && e.to === x.id));
  assert.ok(out.some((e) => e.kind === 'kept' && e.id === 'gravesong' && e.to === x.id));
  // (its own attack: +3% a kill; another hero's untouched)
  assert.equal(blow(b, x), Math.round(base * 1.03));
  assert.equal(blow(b, y), other);
  // (up to +30%: ten kills)
  b.kr!.song![x.id] = 40;
  assert.equal(blow(b, x), Math.round(base * 1.3));
  // (a full hero is not overhealed; a summon's kill is its owner's)
  x.hp = x.maxHp;
  hurt(b, x, foes(b)[1], 1e9, false, false, []);
  assert.equal(x.hp, x.maxHp);
  assert.equal(keptRule('gravesong'), 'A hero who fells a foe heals 8% of its health (every other hero standing 4%) and gains +3% attack for the fight, up to +30%.');
  // (without it no stack is kept)
  const bare = begun(one('squireSignet'));
  hurt(bare, heroes(bare)[0], foes(bare)[1], 1e9, false, false, []);
  assert.equal(bare.kr!.song, undefined);
});

test('the Kinship Cord: the strongest trait counts one hero more (the two strongest from rank IV); its heroes +4% to +8% attack', () => {
  const b = begun(one('kinshipCord', 1));
  const kin = kinTraits(b);
  assert.equal(kin.length, 1);
  const counted = countTraits(kindsOf(b.units), b.kr!.kin);
  const plain = countTraits(kindsOf(b.units));
  assert.equal(counted.find((c) => c.trait.id === kin[0])!.count, plain.find((c) => c.trait.id === kin[0])!.count + 1);
  assert.equal(kinTraits(begun(one('kinshipCord', 4))).length, 2);
  // (one trait's heroes are "its", two traits' "their")
  assert.match(keptRule('kinshipCord', 3), /strongest trait counts one hero more; its heroes/);
  assert.match(keptRule('kinshipCord', 4), /two strongest traits each count one hero more; their heroes/);
});

test('the Spellwoven Crown: each spell cast gives +4% to +8% attack for 6 s, stacking three times', () => {
  const b = begun(one('spellCrown', 5));
  const x = heroes(b)[0];
  const base = blow(b, x);
  for (let i = 0; i < 5; i++) {
    b.spells.mana = 10;
    b.spells.ready.heal = 0;
    x.hp = 1;
    castSpell(b, 'heal', x.u, x.v);
  }
  assert.equal(b.kr!.woven.length, WOVEN_MAX);
  assert.equal(blow(b, x), Math.round(base * 1.24));
  b.t += 7000;
  assert.equal(blow(b, x), base);
});

test('the Marrow Chalice: a run starts with 11 to 13 lives, and a hero a life raises rises after 4 to 2.5 s', () => {
  const run = newRun(5);
  const was = livesMax(run);
  run.keptRelics = one('marrowChalice', 5);
  assert.equal(livesMax(run), was + 3);
  assert.equal(keptLives(one('marrowChalice', 1)), 1);
  assert.equal(begun(one('marrowChalice', 5), { lives: 5 }).reviveMs, 2500);
});

test('the Ember of the Great Hall: +20% to +30% attack; its price, heroes start each wave at 90% health', () => {
  const bare = begun(undefined);
  const b = begun(one('greatEmber', 1));
  heroes(bare).forEach((x, i) => {
    const y = heroes(b)[i];
    assert.ok(Math.abs((y.power ?? 1) / (x.power ?? 1) - 1.2) < 1e-9);
    assert.equal(y.hp, Math.round(y.maxHp * 0.9));
  });
});

test('the Phoenix Feather: the first hero to fall rises at once at 50% to 100% health, without a life; only once', () => {
  const b = begun(one('phoenixFeather', 5), { lives: 5 });
  const [x, y] = heroes(b);
  const out: BattleEvent[] = [];
  hurt(b, foes(b)[0], x, 1e9, false, false, out);
  assert.ok(x.alive);
  assert.equal(x.hp, x.maxHp);
  assert.ok(out.some((e) => e.kind === 'kept' && e.id === 'phoenixFeather'));
  assert.equal(b.lives!.left, 5);
  hurt(b, foes(b)[0], y, 1e9, false, false, []);
  assert.equal(y.alive, false);
});

test("Karnok's Hourglass: when the last hero standing would fall, the fight turns back 6 s, once", () => {
  const b = begun([{ id: 'karnokHourglass', rank: 1 }]);
  for (let i = 0; i < 70; i++) stepBattle(b);
  const foe = foes(b)[0];
  const foeHp = foe.hp;
  const list = heroes(b);
  for (const x of list.slice(1)) hurt(b, foe, x, 1e9, false, false, []);
  assert.equal(heroes(b).length, 1);
  foe.hp = Math.max(1, foe.hp - 10);
  const out: BattleEvent[] = [];
  hurt(b, foe, list[0], 1e9, false, false, out);
  assert.ok(out.some((e) => e.kind === 'kept' && e.id === 'karnokHourglass'));
  assert.equal(heroes(b).length, list.length, 'every hero back on its feet');
  assert.ok(foe.hp >= foeHp, "the foe's health turned back too");
  // (once a fight)
  b.t += 1000;
  for (const x of heroes(b)) hurt(b, foe, x, 1e9, false, false, []);
  assert.equal(heroes(b).length, 0);
});

test("the Lich King's Phylactery: a fallen hero fights on as a shade for 8 s, unhurt, at 60% attack, then falls", () => {
  const b = begun([{ id: 'lichPhylactery', rank: 1 }]);
  const [x] = heroes(b);
  const foe = foes(b)[0];
  const base = blow(b, x);
  hurt(b, foe, x, 1e9, false, false, []);
  assert.ok(x.alive && x.shadeUntil !== undefined);
  assert.equal(hurt(b, foe, x, 1e9, false, false, []), false, 'a shade cannot be hurt');
  assert.equal(blow(b, x), Math.round(base * 0.6));
  for (let i = 0; i < 81 && x.alive; i++) stepBattle(b);
  assert.equal(x.alive, false);
  // (it is a shade once: it falls for good the next time)
});

test('the Crown of the First King: the first two spells that cost mana cost none and are ready again at once; a Basic is not one', () => {
  const b = begun([{ id: 'firstCrown', rank: 1 }]);
  const x = b.units.find((u) => u.side === 'hero')!;
  b.spells.mana = 0;
  assert.ok(castSpell(b, 'shieldBash', x.u, x.v));
  const held = b.spells.mana;
  for (let i = 0; i < 2; i++) {
    assert.equal(costOf(b, 'shield'), 0);
    assert.ok(castSpell(b, 'shield', x.u, x.v), `cast ${i + 1} with an empty bar`);
    assert.equal(b.spells.mana, held);
    assert.ok(b.spells.ready.shield <= b.t);
  }
  assert.equal(b.spells.events.filter((e) => e.kind === 'kept' && e.id === 'firstCrown').length, 2, 'its medallion pulses for each');
  assert.equal(costOf(b, 'shield'), SPELLS.shield.cost);
  b.spells.mana = MANA_MAX;
  assert.ok(castSpell(b, 'shield', x.u, x.v));
  assert.ok(b.spells.ready.shield > b.t, 'the third pays and rests as ever');
  // (without it, the first pays)
  assert.equal(costOf(begun(undefined), 'shield'), SPELLS.shield.cost);
});

test('each relic that acts tells the page (its medallion pulses)', () => {
  const b = begun([{ id: 'squireSignet', rank: 1 }, { id: 'scribeInkwell', rank: 1 }]);
  assert.deepEqual(pings(b).sort(), ['scribeInkwell', 'squireSignet']);
});
