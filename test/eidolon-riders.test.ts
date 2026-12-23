// EIDOLON-RIDERS (docs/notes/eidolon-riders.md): the owner's new effect for each Eidolon, in the game's own statuses. Askel's foes burn and
// are weakened; Aurelan's are blinded (the new twelfth ailment: their attacks miss) and his heroes healed half their health; Nivra's
// frozen; Voltara's stunned and then slowed; Gorm's heroes guarded and shielded; Vaelkhar's strike the hardest of the six, with no rider.
// Each number is a named constant (`EFFECT`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, stepBattle, type Battle, type BattleEvent, type Unit } from '../src/sim/battle';
import { AIL, ailmentsOf, blindFor, blindMiss, hasAil } from '../src/sim/ailments';
import { armEidolon, EFFECT, EIDOLONS, mightOf, STRIKE } from '../src/sim/eidolons';
import { orderEidolon, replayLog } from '../src/sim/orders';
import { REST } from '../src/sim/statRest';
import { EYES_AT, eyesOf, partAlpha, shownAilments, STATUS_STYLES } from '../src/render/statusStyles';
import { NODE_LINES } from '../src/hornFanRules';

function arena(): Battle {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  return b;
}
const spawn = (b: Battle, def: string, u: number, v: number, boost = {}): Unit => addUnit(b, def, u, v, boost);
/** Arm, order and step until the strike's last hit and its effect have landed (a shaped strike lands one hit a tick). */
function call(b: Battle, id: string): BattleEvent[] {
  assert.ok(armEidolon(b, id));
  assert.ok(orderEidolon(b, id));
  const out: BattleEvent[] = [];
  for (let i = 0; i < 4; i++) out.push(...stepBattle(b));
  return out;
}
const until = (u: Unit, kind: string) => ailmentsOf(u).find((a) => a.kind === kind)?.until ?? 0;

/** The effects' times as written: the herald (STATS batch 6) lengthens them by the heroes' best CHA; held off here. */
function plain(t: { after: (fn: () => void) => void }): void {
  REST.herald = false;
  t.after(() => void (REST.herald = true));
}

test('Askel: every foe left burns and is weakened, the burn laid by the strongest hero; the scorched ground smoulders', (t) => {
  plain(t);
  const b = arena();
  const h = spawn(b, 'knight', 3, 9);
  const elite = spawn(b, 'eliteGorrak', 2, 1);
  const out = call(b, 'askel');
  assert.ok(elite.alive, 'an elite outlives the strike');
  assert.ok(hasAil(elite, 'burn', b.t) && hasAil(elite, 'weak', b.t));
  const burn = ailmentsOf(elite).find((a) => a.kind === 'burn')!;
  assert.equal(burn.by, h.id);
  assert.ok(until(elite, 'weak') <= b.t + EFFECT.WEAK_MS && until(elite, 'burn') <= b.t + EFFECT.BURN_MS);
  assert.ok((elite.power ?? 1) < 1, 'its attack is cut');
  assert.ok(!out.some((e) => e.kind === 'mark' && e.what === 'eidolonWarm'), 'no warmth on the heroes now');
  assert.deepEqual(b.zones, [], 'no burning ground in the sim: the foes burn');
});

test('Nivra: every foe left is frozen, a boss too (through the boss rules, so for less)', (t) => {
  plain(t);
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const elite = spawn(b, 'eliteGorrak', 2, 1);
  const boss = spawn(b, 'orcWarlord', 5, 1);
  call(b, 'nivra');
  assert.ok(hasAil(elite, 'freeze', b.t) && hasAil(boss, 'freeze', b.t));
  assert.ok(until(boss, 'freeze') < until(elite, 'freeze'), 'a boss holds the shorter');
  assert.ok(until(elite, 'freeze') <= b.t + EFFECT.FREEZE_MS);
});

test('Aurelan: every foe left is blinded, every hero healed half its health up to full, the fallen stay down', (t) => {
  plain(t);
  const b = arena();
  const low = spawn(b, 'knight', 3, 9);
  const high = spawn(b, 'archer', 4, 9);
  const fell = spawn(b, 'cleric', 5, 9);
  fell.alive = false;
  fell.hp = 0;
  low.hp = Math.round(low.maxHp * 0.1);
  high.hp = Math.round(high.maxHp * 0.8);
  const elite = spawn(b, 'eliteGorrak', 2, 1);
  const lowWas = low.hp;
  call(b, 'aurelan');
  assert.ok(hasAil(elite, 'blind', b.t));
  assert.equal(low.hp, lowWas + Math.round(low.maxHp * EFFECT.HEAL), 'half its health');
  assert.equal(high.hp, high.maxHp, 'no more than full');
  assert.equal(fell.alive, false, 'no rising now');
  assert.equal(low.shield, undefined, 'no shield now');
});

test('the blind: every `every`th attack a blinded fighter makes misses (a dodge), counted from when it took hold; it wears off', () => {
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const foe = spawn(b, 'orcGrunt', 3, 8);
  assert.equal(blindMiss(b, foe), false, 'not blinded: no miss, nothing counted');
  assert.ok(blindFor(b, foe, 3000, undefined, 2));
  assert.deepEqual([1, 2, 3, 4].map(() => blindMiss(b, foe)), [false, true, false, true]);
  assert.ok(shownAilments(foe, b.t).includes('blind'), 'the board shows it');
  assert.ok(STATUS_STYLES.blind.parts.icon && STATUS_STYLES.blind.parts.halo);
  b.t += 3500;
  assert.equal(blindMiss(b, foe), false, 'worn off');
  assert.equal(AIL.BLIND_EVERY, 1, 'by default every one misses');
  assert.equal(EFFECT.BLIND_EVERY, 1);
});

test('the blind in a fight: a blinded foe lands about half its blows', () => {
  const swings = (blind: boolean): { hits: number; dodges: number } => {
    const b = arena();
    const h = spawn(b, 'knight', 3, 9, { hp: 100000 });
    const foe = spawn(b, 'orcBrute', 3, 8);
    if (blind) blindFor(b, foe, 60000, undefined, 2);
    let hits = 0;
    let dodges = 0;
    for (let i = 0; i < 150; i++)
      for (const e of stepBattle(b)) {
        if (e.kind === 'hit' && e.by === foe.id && e.to === h.id && e.src === 'blow') hits++;
        if (e.kind === 'dodge' && e.to === h.id) dodges++;
      }
    return { hits, dodges };
  };
  const seen = swings(false);
  const blind = swings(true);
  assert.ok(seen.hits > 4, `it swings (${seen.hits})`);
  assert.ok(blind.hits < seen.hits * 0.7, `${blind.hits} of ${seen.hits}`);
  assert.ok(blind.dodges > seen.dodges);
});

test('Voltara: every foe left is stunned, then slowed after the stun ends', (t) => {
  plain(t);
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const elite = spawn(b, 'eliteGorrak', 2, 1);
  call(b, 'voltara');
  const stun = until(elite, 'stun');
  assert.ok(stun > b.t);
  assert.ok((elite.slowUntil ?? 0) > stun, 'slowed past the stun');
  assert.ok((elite.slowUntil ?? 0) - stun <= EFFECT.SLOW_MS + 100);
});

test('Gorm: every hero guarded (a share less damage) and shielded for a share of its health; nothing laid on the foes', (t) => {
  plain(t);
  const b = arena();
  const h = spawn(b, 'knight', 3, 9);
  const boss = spawn(b, 'orcWarlord', 4, 1);
  call(b, 'gorm');
  assert.equal(h.auraGuard?.share, EFFECT.GUARD);
  assert.ok((h.auraGuard?.until ?? 0) > b.t + EFFECT.GUARD_MS - 500);
  assert.equal(h.shield?.hp, Math.round(h.maxHp * EFFECT.SHIELD));
  assert.ok(!hasAil(boss, 'burn', b.t) && !hasAil(boss, 'freeze', b.t), 'nothing laid on the foes (the pillars\' throw is the strike\'s own hold)');
});

test('Vaelkhar: no rider, and his strike takes the most of the six off an elite and a boss', (t) => {
  plain(t);
  const took: Record<string, number> = {};
  for (const e of EIDOLONS) {
    const b = arena();
    const h = spawn(b, 'knight', 3, 9);
    h.hp = 1;
    const boss = spawn(b, 'orcWarlord', 4, 1);
    const out = call(b, e.id);
    took[e.id] = (boss.maxHp - boss.hp) / boss.maxHp;
    if (e.id === 'vaelkhar') {
      assert.ok(!hasAil(boss, 'burn', b.t) && !hasAil(boss, 'freeze', b.t) && !hasAil(boss, 'weak', b.t) && !hasAil(boss, 'blind', b.t), 'no status (the chains\' pin is the strike\'s own hold)');
      assert.equal(h.hp, 1, 'no heal or drain');
      assert.ok(!out.some((x) => x.kind === 'mark' && x.what === 'eidolonDrain'));
    }
  }
  for (const id of Object.keys(took)) if (id !== 'vaelkhar') assert.ok(took.vaelkhar > took[id] + 0.05, `${id} ${took[id].toFixed(2)} vs ${took.vaelkhar.toFixed(2)}`);
  const b = arena();
  b.eidolon = { id: 'vaelkhar' };
  assert.equal(mightOf(b, 'vaelkhar'), EFFECT.MIGHT);
  assert.equal(mightOf(b, 'askel'), 1);
  assert.ok(STRIKE.BOSS * EFFECT.MIGHT < 1, 'a boss still outlives his strike');
});

test('the effects replay from the log: a called fight played again from its orders ends the same', () => {
  for (const id of ['askel', 'aurelan', 'voltara']) {
    const play = (): string => {
      const b = arena();
      spawn(b, 'knight', 3, 9);
      spawn(b, 'archer', 4, 9);
      spawn(b, 'eliteGorrak', 2, 1);
      spawn(b, 'orcBrute', 5, 2);
      armEidolon(b, id);
      for (let i = 0; i < 5; i++) stepBattle(b);
      orderEidolon(b, id);
      for (let i = 0; i < 120 && b.phase === 'fight'; i++) stepBattle(b);
      return JSON.stringify(b.units.map((u) => [u.id, u.hp, u.alive]));
    };
    assert.equal(play(), play(), id);
  }
  assert.equal(typeof replayLog, 'function');
});

test('the horn fan\'s lines say what each now does', () => {
  assert.deepEqual(Object.keys(NODE_LINES).sort(), [...EIDOLONS.map((e) => e.id), 'duchess'].sort());
  assert.match(NODE_LINES.askel, /burn/i);
  assert.match(NODE_LINES.askel, /weak/i);
  assert.match(NODE_LINES.aurelan, /blind/i);
  assert.match(NODE_LINES.aurelan, /heal/i);
  assert.match(NODE_LINES.nivra, /freez/i);
  assert.match(NODE_LINES.voltara, /stun/i);
  assert.match(NODE_LINES.voltara, /slow/i);
  assert.match(NODE_LINES.gorm, /shield/i);
  assert.match(NODE_LINES.vaelkhar, /damage|hardest|strike/i);
  // (the seventh, behind her switch: DUCHESS-EIDOLON)
  assert.match(NODE_LINES.duchess, /mend.*rais/i);
});

test('the blind\'s glare is laid on the eyes, by sheet (a default for the rest), and drawn as light at its own alpha', () => {
  const halo = STATUS_STYLES.blind.parts.halo!;
  assert.ok(halo.head && halo.light);
  assert.equal(partAlpha(halo), halo.alpha, 'not thinned');
  assert.equal(eyesOf('hk_imp'), EYES_AT);
  assert.equal(eyesOf(undefined), EYES_AT);
  assert.ok(eyesOf('hk_orc_warlord') < EYES_AT, 'a spiked helm stands over his eyes');
  assert.ok(eyesOf('karasu_tengu') > EYES_AT, 'a bird\'s head carries them high');
  assert.ok(EYES_AT > 0.6 && EYES_AT < 0.95);
});
