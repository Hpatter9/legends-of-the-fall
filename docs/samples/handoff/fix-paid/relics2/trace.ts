import { save, baseRun, wear } from './lib';
import { fight, stepBattle } from '../../../../../src/sim/battle';
import { startStage } from '../../../../../src/sim/run';
import { autoDeploy } from '../../../../../src/sim/autoplay';
const m = save(); const run = baseRun(m); wear(run, 'knight', 'gale', 2);
const b = startStage(run); autoDeploy(b, run, m);
for (const u of b.units) { u.maxHp = u.hp = 1e9; if (u.side === 'foe') u.power = 1e-6; }
fight(b);
const k = b.units.find((u) => u.def === 'knight' && u.side === 'hero')!;
while (b.t < 20000) {
  for (const u of b.units) if (u.side === 'hero') { u.charge = 0; if (u.charge2 !== undefined) u.charge2 = 0; u.hasteUntil = undefined; }
  const t = b.t, busy = k.busyUntil;
  const ev = stepBattle(b).filter((e: any) => e.by === k.id || e.to === k.id);
  if (ev.length || k.busyUntil !== busy) console.log(t, 'busy', busy, '->', k.busyUntil, ev.map((e: any) => e.kind + (e.name ? ':' + e.name : '') + (e.what ? ':' + e.what : '')).join(','));
}
