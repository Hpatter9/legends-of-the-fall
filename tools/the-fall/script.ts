import '../../src/sim/battle';
import { fight, place, stepBattle, canPlace } from '../../src/sim/battle';
import { startStage } from '../../src/sim/run';
import { fallMeta, fallRun } from '../../src/sim/theFallRun';
import { boostOf } from '../../src/sim/run';
import { heroRank } from '../../src/sim/meta'; import { heroStats } from '../../src/sim/talents';
import { levelOfKind } from '../../src/sim/levels';
const m = fallMeta();
for (const wave of [1, 2, 3]) {
  const run = fallRun(wave);
  const b = startStage(run);
  for (const h of run.roster) { let ok = false; for (let v = b.board.d - 3; v < b.board.d && !ok; v++) for (let u = 0; u < 8 && !ok; u++) if (canPlace(b, h.kind, u, v, h.id)) ok = place(b, h.kind, u, v, h.id, boostOf(h, heroRank(m, h.kind), levelOfKind(m, h.kind), heroStats(m, h.kind))); }
  b.autoUlt = false;
  console.log('wave', wave, 'placed', b.units.filter((u) => u.side === 'hero').length, 'foes', b.units.filter((u) => u.side === 'foe').map((u) => `${u.def}:${u.maxHp}`).join(' '), 'heroes', b.units.filter((u) => u.side === 'hero').map((u) => `${u.def}:${u.maxHp}`).join(' '));
  fight(b);
  let was = '';
  while (b.phase === 'fight' && b.t < 200000) {
    const ev = stepBattle(b);
    const s = JSON.stringify({ ask: b.fall!.ask, ult: b.fall!.ult, spell: b.fall!.spell, close: b.fall!.close, cl: b.fall!.cleared, ri: b.fall!.risen });
    for (const e of ev) if (e.kind === 'hit' && e.killed && b.units.find((u) => u.id === e.to)?.side === 'hero') console.log('  ', b.t, 'hero falls', b.units.find((u) => u.id === e.to)?.def, 'lives', b.lives?.left);
    if (s !== was || b.t % 5000 === 0) { was = s; console.log('  ', b.t, s, 'foes', b.units.filter((u) => u.alive && u.side === 'foe').length, 'hero hp', b.units.filter((u) => u.side === 'hero' && u.owner === undefined).map((u) => (u.alive ? Math.round((100 * u.hp) / u.maxHp) : 'x')).join(' ')); }
  }
  console.log('  end', b.phase, b.t);
}
