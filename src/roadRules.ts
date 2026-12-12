// LONG-ROAD (docs/notes/long-road-1.md): the Long Road's words on the page: the Overlook's plate, the road page's rows, a waystone's reward
// lines and the loss card's choices. Pure: no Pixi, no DOM; the views are `roadView.ts`.

import { totalStars } from './sim/armies';
import type { Meta } from './sim/meta';
import { lapOf, lastWaystone, legArmy, roadBudget, roadOf, roadOpen, ROAD_NEED, STRETCH, waystoneReward, waystoneStage, type WaystonePay, type WaystoneReward } from './sim/road';

/** The road's name. */
export const ROAD_NAME = 'The Long Road';

/** The Overlook's plate: its line under the name ("Best: stage 47", "Not walked yet", or what opens it). */
export function plateLine(m: Meta, going: string | null): string {
  if (!roadOpen(m)) return `${Math.min(totalStars(m), ROAD_NEED)}/${ROAD_NEED}★ to open`;
  if (going) return going;
  const best = roadOf(m).best;
  return best ? `Best: stage ${best}` : 'Not walked yet';
}

/** A saved road run's line: "Stage 23 · continue". */
export const goingLine = (stage: number): string => `Stage ${stage} · continue`;

/** A reward in words: "12 stones · 455 crowns · 1 tome", with its medal or title. */
export function rewardWords(r: WaystoneReward): string {
  const parts = [`${r.stones} stones`, `${r.crowns.toLocaleString('en-GB')} crowns`];
  if (r.shards) parts.push(`${r.shards} hero shard${r.shards === 1 ? '' : 's'}`);
  if (r.tomes) parts.push(`${r.tomes} tome${r.tomes === 1 ? '' : 's'}`);
  return parts.join(' · ') + (r.mark ? ` · ${r.mark}` : '');
}

/** One waystone's row on the road page: its stage, its army's stretch, and its reward (claimed, the next, or ahead). */
export interface WaystoneRow {
  n: number;
  stage: number;
  title: string;
  line: string;
  state: 'claimed' | 'next' | 'ahead';
}

/** The waystones the road page lists: the last claimed, the next, and two after it (four, so it never runs long). */
export function waystoneRows(m: Meta): WaystoneRow[] {
  const paid = lastWaystone(m);
  const first = Math.max(1, paid);
  const rows: WaystoneRow[] = [];
  for (let n = first; n <= paid + 3; n++) {
    const state = n <= paid ? 'claimed' : n === paid + 1 ? 'next' : 'ahead';
    rows.push({
      n,
      stage: waystoneStage(n),
      title: `Waystone ${n} · stage ${waystoneStage(n)}`,
      line: `${legArmy(n).name}'s last boss${lapOf(n) > 1 ? `, lap ${lapOf(n)}` : ''} · ${state === 'claimed' ? 'claimed' : rewardWords(waystoneReward(n))}`,
      state,
    });
  }
  return rows;
}

/** The ways onto the road: carry on a saved run, start again from the furthest waystone (with its gold), or from the beginning. */
export interface RoadStart {
  id: 'continue' | 'waystone' | 'beginning';
  title: string;
  line: string;
  from: number;
}
export function roadStarts(m: Meta, going: number | null): RoadStart[] {
  const out: RoadStart[] = [];
  if (going) out.push({ id: 'continue', title: `Continue · stage ${going}`, line: 'Your warband waits where you left it', from: -1 });
  const w = lastWaystone(m);
  if (w > 0) out.push({ id: 'waystone', title: `Start from stage ${waystoneStage(w) + 1}`, line: `A fresh warband · ${roadBudget(w).toLocaleString('en-GB')} gold to hire with`, from: w });
  out.push({ id: 'beginning', title: 'Start from the beginning', line: `Stage 1 · ${roadBudget(0)} gold · try out new heroes (no extra rewards)`, from: 0 });
  return out;
}

/** The road page's line under its title. */
export function roadSub(m: Meta): string {
  const r = roadOf(m);
  if (!r.best) return `An endless road through every army's land. Every ${STRETCH}th stage is a waystone: it pays once, and you can start again from it.`;
  return `Best: stage ${r.best} · waystones claimed: ${r.paid}`;
}

/** The lines of a waystone's card: what it paid (or that it was paid before), and that the road can be begun from here. */
export function waystoneLines(p: WaystonePay): string[] {
  const lines = [p.paid ? `Reward: ${rewardWords(p.reward)}` : 'Already claimed: a waystone pays once.'];
  lines.push(`You can start from stage ${waystoneStage(p.n) + 1} any time.`);
  lines.push('Your lives are refilled to ten.');
  return lines;
}

/** The loss card's choices: restart from the last waystone (a fresh warband with its gold), from the beginning, or go home. */
export function lossChoices(m: Meta): RoadStart[] {
  return roadStarts(m, null);
}
