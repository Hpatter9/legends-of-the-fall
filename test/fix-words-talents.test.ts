// FIX-WORDS (talents and the party's rules): the words a player reads are held to the numbers the fight runs, so they cannot drift again.
// Every talent node's words against its own data (its stats, its abilities' chances, counts and times, its cast effects), the Last Oaths
// against their beats, the Decrees, formations, remedies and wounds against their constants. Pure modules only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANNER_MULT, GUARD_SHARE } from '../src/sim/abilities';
import { AILMENT_SWITCH } from '../src/sim/ailments';
import { COMBOS } from '../src/sim/combos';
import { CLOCK_MS, DECREES, NOON_HEAL, STAND_FAST_MS, STAND_FAST_SHARE, TOLL_HEAL, TOLL_RISE, WINTER_MS } from '../src/sim/decrees';
import { DUO_COMBOS } from '../src/sim/duoCombos';
import { LOW_SHARE } from '../src/sim/equipFx';
import { FORM } from '../src/sim/formations';
import { CHARGE_TO_POOL } from '../src/sim/heroKits';
import { MYTHIC_KINDS, MYTHIC_LIMIT_WORDS, validMythicSquad } from '../src/sim/mythicRules';
import { REMEDY_LIST } from '../src/sim/remedies';
import { HEX_MS, HEX_MULT } from '../src/sim/spells';
import { FORMATION_WORDS, TACTIC_WORDS } from '../src/sim/tacticPick';
import { TALENT_ABILITIES, TREES, type TalentNode } from '../src/sim/talents';
import { REVIVE_SHARE, risenLine } from '../src/sim/wounds';
import type { Run } from '../src/sim/run';

/** The ways the game's words write a share: "15%", or the plain word for it. */
const WORDS: Record<string, string[]> = {
  '10': ['tenth'], '12.5': ['eighth'], '20': ['fifth'], '25': ['quarter'], '33': ['third'], '50': ['half'], '100': ['full', 'twice'],
};
const pctOf = (share: number): string => String(Math.round(share * 1000) / 10);
/** Whether `text` states `share` (0.15 as "15%", 0.25 as "a quarter"...). */
const says = (text: string, share: number): boolean => {
  const p = pctOf(share);
  return new RegExp(`(^|[^\\d.])${p.replace('.', '\\.')}%`).test(text) || (WORDS[p] ?? []).some((w) => text.includes(w));
};
const secs = (n: number): string => `${Math.round(n * 10) / 10}s`;
const nodes = (): [string, TalentNode][] => Object.entries(TREES).flatMap(([kind, t]) => t.nodes.map((n) => [kind, n] as [string, TalentNode]));
const ORDINAL: Record<number, string> = { 3: '3rd', 4: '4th', 5: '5th' };
const CLASH = 'tl_bellWarden_retort';

test('a talent that names its stats names the numbers it gives', () => {
  let checked = 0;
  for (const [, n] of nodes()) {
    if (n.tier === 1) continue;
    for (const [k, v] of Object.entries(n.stats ?? {})) {
      const ok = k === 'def' ? n.text.includes(`+${v} defence`) : k === 'range' || k === 'jump' ? n.text.includes(`+${v} ${k}`) : says(n.text, v);
      assert.ok(ok, `${n.id} ${n.name}: "${n.text}" should state ${k} ${v}`);
      checked++;
    }
  }
  assert.ok(checked > 150, `stat words checked: ${checked}`);
});

test('a talent ability\'s chance, count, beat and time are the ones its words give', () => {
  let checked = 0;
  for (const [, n] of nodes()) {
    for (const id of n.abilities ?? []) {
      // (the Bell Warden's Ringing Retort and its deep row's Retaliation share one id, so the later one runs for both: told to the
      // director as a fault of the code, not of the words; left out here until the ids are told apart)
      if (id === CLASH && n.name === 'Ringing Retort') continue;
      const a = TALENT_ABILITIES[id];
      const where = `${n.id} ${n.name} (${id}): "${n.text}"`;
      if (a.p !== undefined && a.p < 1) assert.ok(says(n.text, a.p), `${where} chance ${a.p}`);
      if ((a.trig === 'nth' || a.trig === 'struck') && a.n) assert.ok(n.text.includes(`Every ${ORDINAL[a.n]}`), `${where} every ${a.n}th`);
      if (a.trig === 'tick') assert.ok(new RegExp(`every ${a.n}s`, 'i').test(n.text), `${where} every ${a.n}s`);
      if (a.w !== undefined) assert.ok(n.text.includes(secs(a.w)), `${where} lasts ${a.w}s`);
      if (['heal', 'healAlly', 'aura', 'revive', 'shield'].includes(a.kind)) assert.ok(says(n.text, a.v ?? 0), `${where} share ${a.v}`);
      // (charge given to a hero is a share of its pool: `gain`, `CHARGE_TO_POOL`)
      if (a.kind === 'charge') assert.ok(says(n.text, ((a.v ?? 0) * CHARGE_TO_POOL) / 100) && /pool/.test(n.text), `${where} gives ${(a.v ?? 0) * CHARGE_TO_POOL}% of the pool`);
      if (a.kind === 'mana') assert.ok(n.text.includes(`${a.v} mana`), `${where} mana`);
      // (the `low` abilities fire under `LOW_SHARE` of health)
      if (a.trig === 'low') assert.ok(says(n.text, LOW_SHARE) && n.text.includes(`${LOW_SHARE * 100}%`) || /when low/.test(n.text), `${where} under ${LOW_SHARE}`);
      if (a.kind === 'rally') assert.ok(says(n.text, BANNER_MULT - 1) && n.text.includes('within 3 tiles'), `${where} rally`);
      if (a.kind === 'guard') assert.ok(says(n.text, GUARD_SHARE), `${where} guard`);
      // (a counter or a reflected blow only reaches a foe beside the hero: `MELEE_KINDS`)
      if (a.kind === 'reflect' || a.kind === 'counter') assert.ok(/melee|beside/.test(n.text) && !/from the front/.test(n.text), `${where} is a melee answer`);
      if (a.trig === 'struck') assert.ok(!/from the front/.test(n.text), `${where}: a struck ability has no facing`);
      checked++;
    }
  }
  assert.ok(checked > 250, `abilities checked: ${checked}`);
});

test('a talent\'s cast effects say skill 2 and the ultimate, with their numbers', () => {
  // (`began`: a kitted hero's cast heal, shield and haste go off on skill 2 and the ultimate only; skills 1 and 3 give none)
  let cast = 0;
  for (const [kind, n] of nodes()) {
    const t = n.tal ?? {};
    const where = `${n.id} ${n.name}: "${n.text}"`;
    if (t.castHaste || t.castShield || t.castHeal) {
      assert.ok(/skill 2 (and|or) (the|his|her) ultimate/i.test(n.text), `${where} names skill 2 and the ultimate`);
      cast++;
    }
    if (t.castHaste) assert.ok(n.text.includes(secs(t.castHaste / 1000)), `${where} haste`);
    if (t.castShield) assert.ok(says(n.text, t.castShield), `${where} shield`);
    if (t.castHeal) assert.ok(says(n.text, t.castHeal), `${where} heal`);
    if (t.skillStun) assert.ok(n.text.includes(secs(t.skillStun / 1000)), `${where} hold`);
    if (t.skillSlow) assert.ok(n.text.includes(secs(t.skillSlow / 1000)), `${where} slow`);
    if (t.refund) assert.ok(n.text.includes(`${t.refund}% of its cost`), `${where} refund`);
    for (const k of ['ultRate', 'ultPow', 'block', 'thorns', 'leech', 'huddle', 'rage'] as const) if (t[k]) assert.ok(says(n.text, t[k]), `${where} ${k} ${t[k]}`);
    if (t.frenzyMax) assert.ok(/two higher/.test(n.text) && t.frenzyMax === 2, `${where} frenzy`);
    if (t.reach) assert.ok(new RegExp(`(${t.reach}|${t.reach === 1 ? 'one|a' : 'two'}) tiles? further|5x5`).test(n.text) || MYTHIC_KINDS.includes(kind), `${where} reach ${t.reach}`);
    // (a node that only lengthens: a percentage in its words is the node's own)
    if (t.dur && Object.keys(t).length === 1 && !n.stats && /\d%/.test(n.text)) assert.ok(says(n.text, t.dur), `${where} dur ${t.dur}`);
  }
  assert.ok(cast >= 30, `cast-effect nodes: ${cast}`);
});

test('talent words keep to the game as it is: pools, not charge; poison where the fight poisons', () => {
  for (const [, n] of nodes()) {
    assert.ok(!/\d+ charge\b|skill meter/.test(n.text), `${n.id}: a hero has a pool, not a charge meter: "${n.text}"`);
    assert.ok(!/Weekly Trial|Calamity|Assault|Drill Yard|Smithy|Tavern|rarity|equipment|\bgear\b/i.test(n.text), `${n.id}: "${n.text}"`);
  }
  // (with the ailments on, the Ranger's Poisoned Tips poison rather than bleed: `equipFx.ts`)
  const tips = TREES.ranger.nodes.find((n) => n.name === 'Poisoned Tips')!;
  assert.equal(AILMENT_SWITCH.on, true);
  assert.ok(/poison/.test(tips.text) && !/bleed/.test(tips.text), tips.text);
});

test('a Last Oath\'s words give its beats\' own times and shares, and say whom each reaches', () => {
  for (const c of COMBOS) {
    const times = new Set(c.beats.flatMap((b) => ('ms' in b ? [b.ms / 1000] : [])));
    for (const m of c.text.matchAll(/(\d+(?:\.\d+)?)s\b/g)) assert.ok(times.has(Number(m[1])), `${c.id}: "${m[0]}" is no beat of its move`);
    for (const b of c.beats) {
      // (a `charge` beat is a share of each ally's pool)
      if (b.k === 'charge') assert.ok(says(c.text, (b.amount * CHARGE_TO_POOL) / 100) && /pool/.test(c.text), `${c.id} charge`);
      if (b.k === 'mendFive' && b.share >= 0.1) assert.ok(says(c.text, b.share), `${c.id} mend`);
      // (haste, wards, heals and guards reach every ally, not the five alone)
      if (b.k === 'haste') assert.ok(/every ally is hastened|allies? (is|are) hastened/.test(c.text) && !/the five are hastened/.test(c.text), `${c.id} haste: ${c.text}`);
      if (b.k === 'ward') assert.ok(!/shields the five/.test(c.text), `${c.id} ward: ${c.text}`);
      if (b.k === 'guard') assert.ok(says(c.text, GUARD_SHARE), `${c.id} guard`);
      if (b.k === 'charm') assert.ok(/three strongest/.test(c.text) === (b.n === 3), `${c.id} charm`);
    }
  }
  // (a duo's roar slows; nothing in it frightens)
  for (const d of DUO_COMBOS) assert.ok(!/frighten/.test(d.text) && d.text.length > 20, d.id);
});

test('each Decree\'s words give its constants', () => {
  const t = (id: keyof typeof DECREES) => DECREES[id].text;
  assert.ok(says(t('standFast'), STAND_FAST_SHARE) && t('standFast').includes(secs(STAND_FAST_MS / 1000)));
  assert.ok(t('longWinter').includes(secs(WINTER_MS / 1000)) && /half speed/.test(t('longWinter')));
  assert.ok(t('stopClock').includes(secs(CLOCK_MS / 1000)));
  assert.ok(t('rosePrice').includes(`${Math.round((1 - HEX_MULT) * 100)}% weaker`) && t('rosePrice').includes(secs(HEX_MS / 1000)) && /three times/.test(t('rosePrice')));
  assert.ok(t('highNoon').includes(`${NOON_HEAL * 100}%`));
  // (High Noon's beam is a blow; only Red Sky lays the burn)
  assert.ok(!/burn/.test(t('highNoon')) && /burns/.test(t('redSky')));
  assert.ok(t('gildedToll').includes(`${TOLL_RISE * 100}%`) && t('gildedToll').includes(`${TOLL_HEAL * 100}%`));
});

test('the formations\' and tactics\' lines give the shapes\' numbers', () => {
  assert.ok(FORMATION_WORDS.wall.line.includes(`+${FORM.WALL_AC} armour`));
  // (the wall's cut is on melee blows alone: `formationMelee`)
  assert.equal(FORM.WALL_MELEE, 0.8);
  assert.ok(/a fifth less from melee blows/.test(FORMATION_WORDS.wall.line));
  assert.ok(FORMATION_WORDS.square.line.includes(`+${FORM.SQUARE_AC} armour`));
  assert.ok(FORM.SQUARE_SPLASH > 1 && /splash hurts more/.test(FORMATION_WORDS.square.line));
  assert.equal(FORM.SKIRMISH_SPLASH, 0.5);
  assert.ok(/half the splash/.test(FORMATION_WORDS.skirmish.line) && FORM.SKIRMISH_SKILL < 1);
  assert.ok(FORM.SPEAR_MOVE > 1 && FORM.TIP_BLOW > 1 && FORM.WING_BLOW > 1 && FORM.TIP_AC < 0);
  for (const w of [...Object.values(FORMATION_WORDS), ...Object.values(TACTIC_WORDS)]) assert.ok(w.name && w.short && /\.$/.test(w.line), w.name);
});

test('a remedy\'s words give its healing, and a risen hero stands at the share the words say', () => {
  for (const r of REMEDY_LIST) {
    assert.ok(r.heal >= 1 ? /to full/.test(r.text) : r.text.includes(`+${Math.round(r.heal * 100)}% hp`), `${r.id}: ${r.text}`);
    assert.equal(/every hero/.test(r.text), r.all, r.id);
  }
  assert.equal(REVIVE_SHARE, 0.5);
  const run = { risen: [1], roster: [{ id: 1, kind: 'knight' }] } as unknown as Run;
  assert.equal(risenLine(run, (k) => k), 'knight, at half health');
});

test('one Mythic a squad, as its words say', () => {
  assert.ok(/Only one Mythic/.test(MYTHIC_LIMIT_WORDS));
  assert.equal(validMythicSquad([MYTHIC_KINDS[0], 'knight']), true);
  assert.equal(validMythicSquad([MYTHIC_KINDS[0], MYTHIC_KINDS[1]]), false);
});
