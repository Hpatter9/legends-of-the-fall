// FIX-SPEED (docs/notes/fix-speed.md): every sheet a run can put on the board, named before its fight is built, so the game can fetch
// and decode a run's own pictures first and never start a fight with a fighter missing. Pure: the tests play each army's waves against
// it. The list errs wide (a summon no hero here can call is still named: the set is small); it must never err narrow.

import { armyFoes } from '../sim/armies';
import { PHASE2 } from '../sim/bossPhases';
import { BOSS_BANDS, FOE_BANDS } from '../sim/foes';
import { waveArmyOf, type Run } from '../sim/run';
import { FALL_FOES, isFall } from '../sim/theFall';
import { UNITS } from '../sim/units';
import { awakenedSheet, battleSheet } from './awakenLook';
import { heroLook, rearView } from './heroFacing';
import { SUMMON_SHEETS, summonSheet } from './summonArt';

/** The kinds any side can raise in any fight, whoever is in it: the trait perks' and the king's spells' own, and what a slain foe or a
 *  copied hero is drawn as takes a sheet already in the fight. */
export const RAISED_KINDS: readonly string[] = ['graveWarrior', 'graveSpear', 'graveArcher', 'sentry', 'thrall', 'mirror', 'duchess'];

/** What a boss calls in beside its second form's own adds (`PHASE2`): the Demon Lord's and Vexor's imps, the Lich King's dead. */
export const CALLED_BY: Readonly<Record<string, string>> = { demonLord: 'imp', eliteVexor: 'imp', lichKing: 'skeleton' };

/** A quest battle's guests (the protect rule): any of them may stand with the heroes. */
const GUESTS = Object.keys(UNITS).filter((k) => k.startsWith('guest'));

/** The sheets a hero kind can wear in a fight: its own and its forms' (a merge can change its shape), each as it is and awakened (a
 *  mirror image and the duel's bar draw the plain one even of an awakened hero). */
export function heroSheets(kind: string, step: number): string[] {
  const def = UNITS[kind];
  if (!def) return [];
  const out = new Set<string>();
  for (let grade = 1; grade <= 4; grade++) {
    out.add(battleSheet(kind, 0, grade));
    out.add(battleSheet(kind, step, grade));
  }
  for (const s of [def.sheet, ...(def.forms ?? [])]) {
    out.add(s);
    out.add(awakenedSheet(s, step));
  }
  // (the Druid's tree form, and what the Kitsune turns foes into: looks borrowed mid-fight)
  if (kind === 'druid') for (const s of ['hero_res_treant', 'hero_res_treant2', 'hero_res_treant3']) out.add(s), out.add(awakenedSheet(s, step));
  if (kind === 'kitsune') out.add('kitsune');
  return [...out];
}

/** The sheet a unit of a kind is drawn in at a grade (a summon's own look, else the kind's sheet or a hero's battle sheet). */
export const unitSheet = (kind: string, grade: number, hero: boolean, step = 0): string => summonSheet(kind, grade) ?? (hero ? battleSheet(kind, step, grade) : UNITS[kind].sheet);

/** The foe kinds a run can meet: its army's, over every wave (a run with no army: every band's), the nemeses riding with it, what its
 *  bosses call in, and a quest battle's guests. */
export function foeKinds(run: Run): string[] {
  if (isFall(run)) return [...FALL_FOES];
  const army = waveArmyOf(run);
  const out = new Set<string>(army ? armyFoes(army) : [...Object.values(FOE_BANDS).flat(), ...BOSS_BANDS]);
  for (const n of run.nemesis?.members ?? []) out.add(n.base);
  for (const k of [...out]) {
    const adds = PHASE2[k]?.adds?.kind;
    if (adds) out.add(adds);
    if (CALLED_BY[k]) out.add(CALLED_BY[k]);
  }
  if (run.mode?.kind === 'quest') for (const g of [...GUESTS, 'standard']) out.add(g);
  return [...out].filter((k) => !!UNITS[k]);
}

/** Every sheet the run can draw on the board: its heroes (those hired and those its hires are drawn from), its foes, everything that
 *  can be raised or called, and each one's view from behind. `stepOf`: a hero kind's awakening step (0: none). */
export function fightSheets(run: Run, stepOf: (kind: string) => number = () => 0): string[] {
  const out = new Set<string>(SUMMON_SHEETS);
  for (const kind of new Set([...(run.pool ?? []), ...run.roster.map((h) => h.kind)])) for (const s of heroSheets(kind, stepOf(kind))) out.add(s);
  // (a shape or a summon a hero carries from its last fight, `carry.ts`: the Kitsune may walk on to another army still dressed as a foe of
  //  the last one, which this run's own army never names)
  for (const h of run.roster) {
    for (const f of h.form ?? []) if (f.def && UNITS[f.def]) out.add(UNITS[f.def].sheet);
    for (const c of [...(h.form ?? []), ...(h.summons ?? [])]) if (c.look) out.add(awakenedSheet(heroLook(h.kind, c.look), stepOf(h.kind)));
  }
  for (const kind of [...foeKinds(run), ...RAISED_KINDS]) if (UNITS[kind]) out.add(UNITS[kind].sheet);
  for (const s of [...out]) out.add(rearView(s));
  return [...out];
}
