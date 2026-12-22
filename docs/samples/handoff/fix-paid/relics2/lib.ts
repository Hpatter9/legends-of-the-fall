import { fight, stepBattle, BLOW_EVEN, type Battle, type Unit } from '../../../../../src/sim/battle';
import { startedMeta, type Meta } from '../../../../../src/sim/meta';
import { armyRun, startStage, type Run } from '../../../../../src/sim/run';
import { autoDeploy, autoRound } from '../../../../../src/sim/autoplay';
import { HEROES, UNITS } from '../../../../../src/sim/units';
import { xpFor } from '../../../../../src/sim/levels';
import { addRune, mergeRunes, setRune, type RuneKind, type RuneState, type Rune } from '../../../../../src/sim/runes';
export { BLOW_EVEN, UNITS, HEROES };
export const save = (lv = 10): Meta => { const m = startedMeta(1); for (const k of HEROES) m.xp[k] = xpFor(lv); return m; };
export function forge(s: RuneState, kind: RuneKind, lv: number): number {
  if (lv === 1) { const r: Rune = { id: s.next++, kind, lv: 1 }; addRune(s, r); return r.id; }
  const onto = forge(s, kind, lv - 1); const dropped = forge(s, kind, lv - 1);
  return mergeRunes(s, dropped, onto)!.id;
}
export function wear(run: Run, hero: string, kind: RuneKind, lv: number) { const id = forge(run.runes!, kind, lv); if (!setRune(run.runes!, hero, id)) throw new Error('set'); }
export function baseRun(m: Meta, seed = 101, army = 'beasts'): Run { const run = armyRun(seed, army, HEROES); run.gold += 3000; autoRound(run, m, false); return run; }
/** blows of each hero kind in a calm fight to the time limit, skills muted */
export function blows(m: Meta, was: Run, tweak: (r: Run) => void, o: { ms?: number; haste?: boolean } = {}): Record<string, { n: number; first: number; last: number; gaps: number; sum: number; hist: Record<number, number> }> {
  const run = JSON.parse(JSON.stringify(was)) as Run; tweak(run);
  const b = startStage(run); autoDeploy(b, run, m);
  for (const u of b.units) { u.maxHp = u.hp = 1e9; if (u.side === 'foe') u.power = 1e-6; }
  fight(b);
  const out: Record<string, { n: number; first: number; last: number; gaps: number; sum: number; hist: Record<number, number> }> = {};
  const id = new Map<number, Unit>();
  for (const u of b.units) if (u.side === 'hero' && u.tag !== undefined) id.set(u.id, u);
  const prev = new Map<number, { t: number; moved: number | undefined }>();
  while (b.phase === 'fight' && b.t < (o.ms ?? 120000)) {
    for (const u of b.units) if (u.side === 'hero') { u.charge = 0; if (u.charge2 !== undefined) u.charge2 = 0; if (!o.haste) u.hasteUntil = undefined; } else u.busyUntil = 1e12;
    const t0 = b.t;
    for (const e of stepBattle(b)) if (e.kind === 'swing' && id.has(e.by)) {
      const u = id.get(e.by)!; const k = u.def;
      const r = (out[k] ??= { n: 0, first: t0, last: t0, gaps: 0, sum: 0, hist: {} }); r.n++; r.last = t0;
      const p = prev.get(u.id);
      if (p && p.moved === u.movedAt && t0 - p.t <= 2 * UNITS[k].atkMs) { r.gaps++; r.sum += t0 - p.t; r.hist[t0 - p.t] = (r.hist[t0 - p.t] ?? 0) + 1; }
      prev.set(u.id, { t: t0, moved: u.movedAt });
    }
  }
  return out;
}
