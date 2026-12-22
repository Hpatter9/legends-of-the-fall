// FIX-RULES (talents): the `pow` nodes' words are built from the code (a skill's tune and the node's `pow`), the Bell Warden's two talents
// have ids of their own (and an old save keeps what it bought), and the duos' effects are read by the fight as their words say.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addUnit, atkOf, startBattle, type Battle, type BattleEvent, type Unit } from '../src/sim/battle';
import { critOf, KITS, powered, POW_SHARE, type Skill } from '../src/sim/abilities';
import { dotOf } from '../src/sim/ailments';
import { dodgeShareOf } from '../src/sim/blow';
import { comboById, DUO_COMBOS, DUO_FX, duoBlow } from '../src/sim/duoCombos';
import { emptyStats } from '../src/sim/equipment';
import { HERO_KITS } from '../src/sim/heroKits';
import { xpFor } from '../src/sim/levels';
import { startedMeta } from '../src/sim/meta';
import { gradeBoost } from '../src/sim/run';
import { DEEP_KITS } from '../src/sim/talentsDeep';
import { learn, picksOf, pointsFree, pointsSpent, POW_NOTE, powShare, readTalents, TALENT_ABILITIES, talentStats, TREES } from '../src/sim/talents';

// (FIX-PAID 3: these two hold the older rule, a talent's `pow` added to the skill's tune, which is the game's while `POW_SHARE` is off; with it on
//  the figure is a true share, held by `fix-paid-pow`)
const added = (f: () => void) => (): void => {
  const was = POW_SHARE.on;
  POW_SHARE.on = false;
  try {
    f();
  } finally {
    POW_SHARE.on = was;
  }
};
const pct = (share: number): string => `${Math.round(share * 100)}%`;

test('every `pow` node says how much stronger its skill is: the pow over the skill\'s own tune, at skill level 1', added(() => {
  let n = 0;
  for (const [kind, t] of Object.entries(TREES)) {
    const hk = HERO_KITS()[kind];
    const slot = hk.slots.find((s) => s.skill.name === DEEP_KITS[kind].skill) ?? hk.s1;
    for (const node of t.nodes) {
      const pow = node.tal?.pow;
      if (!pow) continue;
      const want = pct(pow / slot.tune);
      assert.ok(!node.text.includes('{'), `${node.id}: "${node.text}"`);
      assert.ok(node.text.includes(`${want} `) && node.text.includes(POW_NOTE), `${node.id} ${node.name}: "${node.text}" should say ${want} (pow ${pow} over tune ${slot.tune})`);
      assert.equal(powShare(kind, pow), pow / slot.tune, node.id);
      // (no other "N% harder / stronger / deeper / more" stands in the words for the skill's strength)
      for (const m of node.text.matchAll(/(\d+)% (harder|stronger|deeper|more)\b/g)) {
        const ult = pct(pow / (KITS[kind].ultimate?.tuned?.power ?? 1));
        assert.ok(`${m[1]}%` === want || `${m[1]}%` === ult, `${node.id}: "${m[0]}" is neither the skill's ${want} nor the ultimate's ${ult}`);
      }
      n++;
    }
  }
  assert.ok(n >= 100, `pow nodes held: ${n}`);
  // (the words are read each time from the kits: the same words twice)
  assert.equal(TREES.samurai.nodes.find((x) => x.name === 'Twin Cuts')!.text, TREES.samurai.nodes.find((x) => x.name === 'Twin Cuts')!.text);
  // (the Yamabushi's Hurricane names its ultimate's share too: the pow over Tempest's tuned power)
  const hurricane = TREES.yamabushi.nodes.find((x) => x.name === 'Hurricane')!;
  assert.ok(hurricane.text.includes(`Tempest ${pct(0.2 / KITS.yamabushi.ultimate!.tuned!.power!)} harder`), hurricane.text);
}));

test('the rule the words are built on: a skill is cast at its tune plus the hero\'s pow', added(() => {
  const b = startBattle(5, 'skeletons');
  const me = addUnit(b, 'samurai', 3, 8, gradeBoost(1, 0, 1));
  let seen = 0;
  const spy: Skill = { name: 'Spy', text: '', need: 100, dealt: 0, taken: 0, perSec: 0, castMs: 100, anim: 'attack', cast: (_b, u) => ((seen = u.power ?? 1), true) };
  const tune = HERO_KITS().samurai.s1.tune;
  const base = me.power ?? 1;
  powered(b, me, spy, tune - 1, []);
  assert.ok(Math.abs(seen / base - tune) < 1e-9, 'without a talent: the tune');
  me.eq = { ...emptyStats(), tal: { pow: 0.35 } };
  powered(b, me, spy, tune - 1, []);
  assert.ok(Math.abs(seen / base - (tune + 0.35)) < 1e-9, 'with pow: tune + pow');
  // (so the share the words give: (tune + pow) / tune - 1)
  assert.ok(Math.abs((tune + 0.35) / tune - 1 - powShare('samurai', 0.35)) < 1e-9);
  assert.ok(Math.abs((me.power ?? 1) - base) < 1e-9, 'and the attack is put back after the cast');
}));

test('no two talents share an ability id, and the Bell Warden\'s two are their own', () => {
  const owner = new Map<string, string>();
  for (const t of Object.values(TREES))
    for (const n of t.nodes)
      for (const id of n.abilities ?? []) {
        assert.ok(!owner.has(id), `${id} is on both ${owner.get(id)} and ${n.id}`);
        owner.set(id, n.id);
        assert.ok(TALENT_ABILITIES[id], id);
      }
  const ring = TALENT_ABILITIES.tl_bellWarden_ringing;
  const retort = TALENT_ABILITIES.tl_bellWarden_retort;
  assert.deepEqual([ring.name, ring.trig, ring.kind, ring.n, ring.w], ['Ringing Retort', 'nth', 'stun', 3, 0.8]);
  assert.deepEqual([retort.name, retort.trig, retort.kind, retort.n, retort.v], ['Retaliation', 'struck', 'counter', 3, 0.8]);
  assert.equal(owner.get('tl_bellWarden_ringing'), 'bellWarden:3b');
  assert.equal(owner.get('tl_bellWarden_retort'), 'bellWarden:6b');
});

/** A save with the Bell Warden at level 100. */
function warden() {
  const m = startedMeta(5);
  if (!m.unlocked.includes('bellWarden')) m.unlocked.push('bellWarden');
  m.xp.bellWarden = xpFor(100);
  return m;
}
const names = (m: ReturnType<typeof warden>) => (talentStats(m, 'bellWarden')?.abilities ?? []).map((a) => `${a.id}:${a.name}`).sort();

test('an old save keeps what its Bell Warden bought: the picks are node ids, so each node now runs its own ability, once', () => {
  // (the three shapes an old save can hold: Ringing Retort alone, Retaliation alone, both)
  const shapes: Record<string, string[]> = {
    ringing: ['bellWarden:1a', 'bellWarden:1b', 'bellWarden:2a', 'bellWarden:3b'],
    retaliation: ['bellWarden:1a', 'bellWarden:1b', 'bellWarden:2a', 'bellWarden:3a', 'bellWarden:4a', 'bellWarden:5a', 'bellWarden:6b'],
    both: ['bellWarden:1a', 'bellWarden:1b', 'bellWarden:2a', 'bellWarden:3b', 'bellWarden:4a', 'bellWarden:5a', 'bellWarden:6b'],
  };
  const want: Record<string, string[]> = {
    ringing: ['tl_bellWarden_ringing:Ringing Retort'],
    retaliation: ['tl_bellWarden_retort:Retaliation'],
    both: ['tl_bellWarden_retort:Retaliation', 'tl_bellWarden_ringing:Ringing Retort'].sort(),
  };
  for (const [shape, picks] of Object.entries(shapes)) {
    // (the fresh save that learns the same nodes, for the points)
    const fresh = warden();
    for (const id of picks) assert.ok(learn(fresh, 'bellWarden', id), `${shape}: ${id}`);
    const old = warden();
    old.talents = readTalents({ bellWarden: { picks: [...picks], bought: 0 } }, old);
    assert.deepEqual(picksOf(old, 'bellWarden'), picks, `${shape}: no talent lost`);
    assert.equal(pointsSpent(old, 'bellWarden'), pointsSpent(fresh, 'bellWarden'), `${shape}: no point spent twice`);
    assert.equal(pointsFree(old, 'bellWarden'), pointsFree(fresh, 'bellWarden'), `${shape}: no point given back twice`);
    assert.deepEqual(names(old).filter((x) => /retort|ringing/.test(x)), want[shape], `${shape}: what it bought runs`);
    // (a second load changes nothing)
    const again = readTalents(JSON.parse(JSON.stringify(old.talents)), old);
    assert.deepEqual(again, old.talents, `${shape}: the same on a second load`);
  }
});

/** A fight with two heroes side by side and a foe row before them. */
function field(a: string, c: string): { b: Battle; x: Unit; y: Unit; foes: Unit[]; out: BattleEvent[] } {
  const b = startBattle(7, 'skeletons');
  const x = addUnit(b, a, 3, 8, gradeBoost(1, 0, 1));
  const y = addUnit(b, c, 4, 8, gradeBoost(1, 0, 1));
  b.phase = 'fight';
  // (orcs: the undead do not bleed)
  const foes = [addUnit(b, 'orcGrunt', 3, 7), addUnit(b, 'orcGrunt', 4, 7), addUnit(b, 'orcGrunt', 3, 6)];
  for (const f of foes) (f.maxHp = 100000), (f.hp = 100000);
  return { b, x, y, foes, out: [] };
}

test('Samurai & Kunoichi: his next blows make the foe bleed, her shroud is crit and dodge while it lasts', () => {
  const { b, x: samurai, y: kunoichi, foes, out } = field('samurai', 'kunoichi');
  const crit0 = critOf(b, kunoichi).chance;
  const dodge0 = dodgeShareOf(b, kunoichi);
  comboById('samurai_kunoichi')!.execute(b, kunoichi, samurai, false, out);
  assert.equal(samurai.kx?.bleedHits, 4);
  assert.ok(Math.abs(critOf(b, kunoichi).chance - crit0 - DUO_FX.SHROUD_CRIT) < 1e-9);
  assert.ok(Math.abs(dodgeShareOf(b, kunoichi) - dodge0 - DUO_FX.SHROUD_DODGE) < 1e-9);
  // (each of his four counted blows lays the bleed where none is; then no more)
  const far = foes[2];
  assert.equal(dotOf(far), undefined);
  duoBlow(b, samurai, far, 10, out);
  assert.equal(dotOf(far)?.kind, 'bleed');
  assert.equal(dotOf(far)?.dmg, Math.max(1, Math.round(atkOf(samurai) * DUO_FX.BLEED)));
  assert.equal(samurai.kx?.bleedHits, 3);
  for (let i = 0; i < 5; i++) duoBlow(b, samurai, far, 10, out);
  assert.equal(samurai.kx?.bleedHits, 0);
  // (the shroud ends: six seconds)
  b.t += 6000;
  assert.ok(Math.abs(critOf(b, kunoichi).chance - crit0) < 1e-9 && Math.abs(dodgeShareOf(b, kunoichi) - dodge0) < 1e-9);
});

test('Rifle Bot & Siege Bot: the counted shots splash half the blow on the foes beside the target', () => {
  const { b, x: rifle, y: siege, foes, out } = field('rifleBot', 'siegeBot');
  comboById('rifleBot_siegeBot')!.execute(b, rifle, siege, false, out);
  assert.equal(rifle.kx?.splashShots, 3);
  const [target, beside] = [foes[0], foes[1]];
  const before = beside.hp;
  const hp = target.hp;
  duoBlow(b, rifle, target, 40, out);
  // (half the blow, as `hurt` lands it: the foe's own guards may take a point off)
  const took = before - beside.hp;
  assert.ok(took >= Math.round(40 * DUO_FX.SPLASH) - 2 && took <= Math.round(40 * DUO_FX.SPLASH), `half the blow beside: ${took}`);
  assert.equal(target.hp, hp, 'the target takes only its blow');
  assert.equal(rifle.kx?.splashShots, 2);
  duoBlow(b, rifle, target, 40, out);
  duoBlow(b, rifle, target, 40, out);
  const spent = beside.hp;
  duoBlow(b, rifle, target, 40, out);
  assert.equal(beside.hp, spent, 'three rounds, no more');
});

test('Kitsune & Karasu: the phantasm is dodge while it lasts', () => {
  const { b, x: kitsune, y: karasu, out } = field('kitsune', 'karasu');
  const d0 = [dodgeShareOf(b, kitsune), dodgeShareOf(b, karasu)];
  comboById('kitsune_karasu')!.execute(b, kitsune, karasu, false, out);
  assert.ok(Math.abs(dodgeShareOf(b, kitsune) - d0[0] - DUO_FX.PHANTASM_DODGE) < 1e-9);
  assert.ok(Math.abs(dodgeShareOf(b, karasu) - d0[1] - DUO_FX.PHANTASM_DODGE) < 1e-9);
  b.t += 5000;
  assert.ok(Math.abs(dodgeShareOf(b, kitsune) - d0[0]) < 1e-9);
});

test('Knight & Peasant: the rally is the banner alone, so its end leaves the Knight as strong as he began', () => {
  const { b, x: knight, y: peasant, out } = field('knight', 'peasant');
  const base = knight.power ?? 1;
  comboById('knight_peasant')!.execute(b, peasant, knight, false, out);
  assert.ok(Math.abs((knight.power ?? 1) / base - 1.25) < 1e-9);
  assert.equal(knight.banner?.until, b.t + 8000);
  // (it set `rallyUntil` too: the king's Rally's end then took a share off him that the duo never gave)
  assert.equal(knight.rallyUntil, undefined);
});

test('Archer & Lightning Mage: the words promise only what runs (no reach is kept on the mage)', () => {
  const { b, x: archer, y: mage, out } = field('archer', 'lightningMage');
  comboById('archer_lightningMage')!.execute(b, archer, mage, false, out);
  assert.equal(mage.kx?.tempReach, undefined);
  assert.ok((archer.electrifiedUntil ?? 0) > b.t);
  for (const d of DUO_COMBOS) assert.ok(!/reach/.test(d.text), d.id);
});
