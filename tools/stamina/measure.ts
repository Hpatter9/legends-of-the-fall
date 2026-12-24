// A day's play against the stamina rules themselves (`src/sim/stamina.ts`: the real clock, charges, level-ups and refills), for a new save's
// first day and a year-old save's, at 20, 60 and 180 minutes, in one sitting and in three (8:00, 13:00, 20:00), under three settings.
//
// The assumptions (estimates, not measured on a phone; a change here changes every table):
// - A new player: 40 s a wave (fighting about 19 s at ×1, from second-hour.md's 35 minutes for its first runs; the hand-over and the deploy the
//   rest); every third army run lost at wave 9; the guided run and the Daily free.
// - A year-old player: their ten auto runs first, 9 s a wave at ×3; then by hand at ×2, 25 s a wave; every run won; the king at the cap.
// - Both start the day on a full bar. A player who cannot start a run leaves that sitting there and then (a stop).

import { beginStamina, buyRefill, canStart, chargeWave, forgiveFirstLoss, settleStamina, STAMINA, type RefillKind } from '../../src/sim/stamina';
import { newMeta, type Meta } from '../../src/sim/meta';
import { KING_AT, KING_CAP, waveXp } from '../../src/sim/king';

const WAVES = 15;
const SETTINGS = [
  { name: 'A. cap 60, 5 min', cap: 60, every: 5 },
  { name: 'B. cap 90, 4 min', cap: 90, every: 4 },
  { name: 'C. cap 120, 3 min', cap: 120, every: 3 },
];
const S = 1000;
interface Out { stops: number; runs: number; waves: number; played: number; bought: number }

function day(who: 'new' | 'year', minutes: number, sittings: number, refills: RefillKind | null): Out {
  const m: Meta = newMeta(1);
  if (who === 'year') m.king = { xp: KING_AT[KING_CAP] };
  let now = 8 * 3600 * S;
  settleStamina(m, now);
  const out: Out = { stops: 0, runs: 0, waves: 0, played: 0, bought: 0 };
  let autos = who === 'year' ? 10 : 0;
  let daily = true;
  let seed = 1;
  for (let sit = 0; sit < sittings; sit++) {
    now = Math.max(now, [8, 13, 20][sit] * 3600 * S);
    let left = (minutes / sittings) * 60 * S;
    while (left > 0) {
      const auto = !daily && autos > 0;
      const guided = who === 'new' && seed === 1;
      const free = guided || daily;
      const waves = daily && !guided ? 10 : WAVES;
      if (!free && !canStart(m, waves, now)) {
        m.crowns = m.stones = 1e9;
        if (refills && buyRefill(m, refills, 20270105, now)) {
          out.bought++;
          continue;
        }
        out.stops++;
        break;
      }
      if (auto) autos--;
      beginStamina(m, 'army', seed, 1, free ? 0 : waves, now);
      const lost = who === 'new' && !free && seed % 3 === 0;
      for (let w = 1; w <= (lost ? 9 : waves) && left > 0; w++) {
        chargeWave(m, 'army', seed, w, now);
        const took = (who === 'new' ? 40 : auto ? 9 : 25) * S;
        now += took;
        left -= took;
        out.played += took;
        out.waves++;
        (m.king ??= { xp: 0 }).xp += waveXp({ won: !(lost && w === 9), tier: 0, boss: w === 8 || w === waves, auto, casts: 2, firstClear: guided && w === waves });
      }
      if (lost) forgiveFirstLoss(m, seed, now);
      if (!guided) daily = false;
      out.runs++;
      seed++;
    }
  }
  return out;
}

const pad = (s: string | number, n: number): string => String(s).padEnd(n);
for (const s of SETTINGS) {
  STAMINA.CAP = s.cap;
  STAMINA.REFILL = s.cap;
  STAMINA.EVERY_MS = s.every * 60 * S;
  console.log(`\n${s.name} (a full bar back in ${((s.cap * s.every) / 60).toFixed(1)} h)`);
  console.log(`${pad('player', 10)}${pad('wants', 9)}${pad('sittings', 10)}${pad('stops', 7)}${pad('played', 10)}${pad('waves', 7)}| with the day's crown refills: ${pad('stops', 7)}${pad('played', 10)}bought`);
  for (const who of ['new', 'year'] as const)
    for (const min of [20, 60, 180])
      for (const sit of [1, 3]) {
        const a = day(who, min, sit, null);
        const b = day(who, min, sit, 'crowns');
        const mins = (o: Out): string => `${Math.min(min, Math.round(o.played / 60000))} min`;
        console.log(`${pad(who, 10)}${pad(`${min} min`, 9)}${pad(sit, 10)}${pad(a.stops, 7)}${pad(mins(a), 10)}${pad(a.waves, 7)}|${' '.repeat(31)}${pad(b.stops, 7)}${pad(mins(b), 10)}${b.bought}`);
      }
  // (the pace model's daily player: 13 army runs a day, ten of them auto, about 40 minutes: what the bar lets them play)
  const lets = (sit: number, r: RefillKind | null): number => Math.min(13, day('year', 60, sit, r).runs - 1);
  console.log(`army runs of the pace model's 13 a day: one sitting ${lets(1, null)}, three ${lets(3, null)}; with crown refills ${lets(1, 'crowns')} and ${lets(3, 'crowns')}`);
}
