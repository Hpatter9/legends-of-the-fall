// LONG-ROAD (docs/notes/long-road-1.md): the Long Road's words on the page: the Overlook's plate, the road page's rows, a waystone's reward
// lines and the loss card's choices. Pure: no Pixi, no DOM; the views are `roadView.ts`.

import { totalStars } from './sim/armies';
import type { Meta } from './sim/meta';
import { prizeName, prizeWords, type Prize } from './sim/roadPrizes';
import { lastWaystone, roadBudget, roadMarks, roadOf, roadOpen, ROAD_NEED, STRETCH, waystoneStage, type WaystonePay, type WaystoneReward } from './sim/road';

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
  for (const p of r.prizes ?? []) parts.push(prizeWords(p));
  return parts.join(' · ') + (r.mark ? ` · ${r.markKind === 'medal' ? 'the medal' : r.markKind === 'title' ? 'the title' : ''} ${r.mark}`.replace('  ', ' ') : '');
}

/** The ways onto the road: carry on a saved run, start again from the furthest waystone (with its gold), or from the beginning. */
export interface RoadStart {
  id: 'continue' | 'waystone' | 'beginning';
  title: string;
  line: string;
  from: number;
}
export function roadStarts(m: Meta, going: number | null, stone?: number | null): RoadStart[] {
  const out: RoadStart[] = [];
  if (going) out.push({ id: 'continue', title: `Continue · stage ${going}`, line: 'Your warband waits where you left it', from: -1 });
  // (LONG-ROAD 2: the waystone picked on the map, when it is lit; else the furthest claimed)
  const paid = lastWaystone(m);
  const w = stone && stone >= 1 && stone <= paid ? stone : paid;
  if (w > 0) out.push({ id: 'waystone', title: `Start from stage ${waystoneStage(w) + 1}`, line: `A fresh warband · ${roadBudget(w).toLocaleString('en-GB')} gold to hire with`, from: w });
  out.push({ id: 'beginning', title: 'Start from the beginning', line: `Stage 1 · ${roadBudget(0)} gold · try out new heroes (no extra rewards)`, from: 0 });
  return out;
}

/** The road page's line under its title. */
export function roadSub(m: Meta): string {
  const r = roadOf(m);
  if (!r.best) return `An endless road through every army's land. Every ${STRETCH}th stage is a waystone: it pays once, and you can start again from it.`;
  // (LONG-ROAD 3: the medals and titles won on the road, after the record)
  const marks = roadMarks(m);
  const won = [...marks.titles.map((t) => `Title: ${t}`), ...marks.medals.map((t) => `Medal: ${t}`)];
  return `Best: stage ${r.best} · waystones claimed: ${r.paid}${won.length ? ` · ${won.join(' · ')}` : ''}`;
}

/** The lines of a waystone's card: what it paid (or that it was paid before), and that the road can be begun from here. */
export function waystoneLines(p: WaystonePay): string[] {
  // (LONG-ROAD 2: a prize the save held already is not given again: the card says so, and the rest is paid)
  const same = (a: Prize, b: Prize) => a.kind === b.kind && a.id === b.id;
  const held = (p.reward.prizes ?? []).filter((x) => !p.given?.some((g) => same(g, x)));
  const paidNow: WaystoneReward = { ...p.reward, prizes: (p.reward.prizes ?? []).filter((x) => !held.includes(x)) };
  const lines = [p.paid ? `Reward: ${rewardWords(paidNow)}` : 'Already claimed: a waystone pays once.'];
  if (p.paid) for (const h of held) lines.push(`${prizeName(h)} is yours already, so the rest is paid.`);
  const late = (p.given ?? []).filter((g) => !(p.reward.prizes ?? []).some((x) => same(g, x)));
  if (late.length) lines.push(`Owed from an earlier waystone: ${late.map(prizeWords).join(' · ')}`);
  lines.push(`You can start from stage ${waystoneStage(p.n) + 1} any time.`);
  lines.push('Your lives are refilled to ten.');
  return lines;
}

/** The loss card's choices: restart from the last waystone (a fresh warband with its gold), from the beginning, or go home. */
export function lossChoices(m: Meta): RoadStart[] {
  return roadStarts(m, null);
}

/** ROAD-BACK (docs/notes/road-back.md; the owner: "Clicked the Long Road, then clicked Back. It put me back into the last battle I did,
 *  at the very end, and I wasn't able to back out"): where the road page's "‹ Back" goes. The page is opened from the home screen (the
 *  Overlook's signpost, a road quest's "Take me there", the road's opening notice), which hides itself as it hands over to the page; the
 *  board under it is still the last fight's, ended, with nothing to press. So Back opens the home screen again (on the Overlook) whenever it
 *  is hidden, and leaves it as it is when it still shows. A way on picked (carry on, a waystone, the beginning) is not a Back: the run or
 *  the War Council takes the page over. */
export type RoadBack = 'home' | 'stay' | 'none';
export const roadBack = (picked: boolean, homeShown: boolean): RoadBack => (picked ? 'none' : homeShown ? 'stay' : 'home');
