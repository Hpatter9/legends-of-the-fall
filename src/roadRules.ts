// LONG-ROAD (docs/notes/long-road-1.md): the Long Road's words on the page: the Overlook's plate, the road page's rows, a waystone's reward
// lines and the loss card's choices. Pure: no Pixi, no DOM; the views are `roadView.ts`.

import { livesLine } from './livesKeptRules';
import { totalStars } from './sim/armies';
import type { Meta } from './sim/meta';
import { prizeName, prizeWords, type Prize } from './sim/roadPrizes';
import { lastWaystone, roadBudget, roadMarks, roadOf, roadOpen, roadStage, ROAD_NEED, STRETCH, waystoneStage, type WaystonePay, type WaystoneReward } from './sim/road';
import type { Run } from './sim/run';
import { oaths, pleas, ravens } from './ravenWords';
import { UNITS } from './sim/units';
import { LIVES } from './sim/lives';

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
  const parts = [ravens(r.stones), `${r.crowns.toLocaleString('en-GB')} crowns`];
  if (r.shards) parts.push(`${pleas(r.shards)} from a hero`);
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
export function roadStarts(m: Meta, going: number | null, stone?: number | null, saved: readonly number[] = [], lives: number | null = null): RoadStart[] {
  const out: RoadStart[] = [];
  if (going) out.push({ id: 'continue', title: `Continue · stage ${going}`, line: lives === null ? 'Your warband waits where you left it' : `Your warband waits · ${livesLine(lives)}`, from: -1 });
  // (LONG-ROAD 2: the waystone picked on the map, when it is lit; else the furthest claimed)
  const paid = lastWaystone(m);
  const w = stone && stone >= 1 && stone <= paid ? stone : paid;
  // (LONG-ROAD 5: a waystone with its snapshot takes the run up as it stood there; one without (an old save's) hires afresh with its gold)
  if (w > 0) out.push({ id: 'waystone', title: `Start from stage ${waystoneStage(w) + 1}`, line: saved.includes(w) ? CHECKPOINT_LINE : `A fresh warband · ${roadBudget(w).toLocaleString('en-GB')} gold to hire with`, from: w });
  out.push({ id: 'beginning', title: 'Start from the beginning', line: `Stage 1 · ${roadBudget(0)} gold · try out new heroes (no extra rewards)`, from: 0 });
  return out;
}

/** LONG-ROAD 5: how long the checkpoint banner stays (ms). */
export const CHECKPOINT_MS = 3600;

/** LONG-ROAD 5: a waystone passed, in the camp's card: what it paid (the card says once that the run is saved there). */
export const passedLines = (p: WaystonePay): string[] => waystoneLines(p).filter((l) => !l.startsWith('You can start from') && !l.startsWith('Your lives are'));

/** LONG-ROAD 5: a waystone start's line when it has its snapshot. */
export const CHECKPOINT_LINE = 'Your run as it stood: the same heroes, runes, Boons and gold';

/** LONG-ROAD 5: the checkpoint banner's words as the run walks straight on past a waystone: its title, and what it paid in short. */
export function checkpointWords(p: WaystonePay): { title: string; line: string } {
  const title = `Checkpoint reached · Waystone ${p.n}`;
  if (!p.paid) return { title, line: `Stage ${waystoneStage(p.n)} · your run is saved here · lives refilled` };
  const r = p.reward;
  return { title, line: `${ravens(r.stones)} · ${r.crowns.toLocaleString('en-GB')} crowns${r.mark ? ` · ${r.mark}` : ''} · run saved · lives refilled` };
}

/** The road page's line under its title. */
export function roadSub(m: Meta): string {
  const r = roadOf(m);
  if (!r.best) return `An endless road through every army's land. Every ${STRETCH}th stage is a waystone: it pays once, and you can start again from it.`;
  // (LONG-ROAD 3: the medals and titles won on the road, after the record)
  const marks = roadMarks(m);
  // (FIX-LATE-GAME: of the numbered titles, one every tenth waystone for ever, only the newest: the list pushed the ways to start off the page)
  const numbered = marks.titles.filter((t) => t.startsWith('Long Road: waystone'));
  const titles = marks.titles.filter((t) => !numbered.includes(t) || t === numbered[numbered.length - 1]);
  const won = [...titles.map((t) => `Title: ${t}`), ...marks.medals.map((t) => `Medal: ${t}`)];
  return `Best: stage ${r.best} · waystones claimed: ${r.paid}${won.length ? ` · ${won.join(' · ')}` : ''}`;
}

/** The lines of a waystone's card: what it paid (or that it was paid before), and that the road can be begun from here. */
// (FIX-RULES: `lives` is the run's real all, `livesMax`: ten, or more with the Marrow Chalice set; the words say that number)
export function waystoneLines(p: WaystonePay, lives: number = LIVES): string[] {
  // (LONG-ROAD 2: a prize the save held already is not given again: the card says so, and the rest is paid)
  const same = (a: Prize, b: Prize) => a.kind === b.kind && a.id === b.id;
  const held = (p.reward.prizes ?? []).filter((x) => !p.given?.some((g) => same(g, x)));
  // (FIX-LATE-GAME: with every hero collected the shards are an owned hero's: its line says what they were, below, not "pleas from a hero")
  const paidNow: WaystoneReward = { ...p.reward, ...(p.oaths !== undefined ? { shards: 0 } : {}), prizes: (p.reward.prizes ?? []).filter((x) => !held.includes(x)) };
  const lines = [p.paid ? `Reward: ${rewardWords(paidNow)}` : 'Already claimed: a waystone pays once.'];
  if (p.paid && p.oaths !== undefined) lines.push(oathLine(p));
  if (p.paid) for (const h of held) lines.push(`${prizeName(h)} is yours already, so the rest is paid.`);
  const late = (p.given ?? []).filter((g) => !(p.reward.prizes ?? []).some((x) => same(g, x)));
  if (late.length) lines.push(`Owed from an earlier waystone: ${late.map(prizeWords).join(' · ')}`);
  lines.push(`You can start from stage ${waystoneStage(p.n) + 1} any time.`);
  lines.push(`Your lives are refilled to ${lives === 10 ? 'ten' : lives}.`);
  return lines;
}

/** FIX-LATE-GAME: the stage a lost run's card names ("The run ends at stage 210"): a road run's is its stage on the road, not its wave
 *  in the stretch (the card said "stage 10" for a run stopped at stage 210); any other run's is the furthest it got. */
export const endStage = (run: Pick<Run, 'mode' | 'stage' | 'best'>): number => (run.mode?.kind === 'road' ? roadStage(run.mode.leg, run.best) : run.best);

/** FIX-LATE-GAME: a waystone's shards on a save with every hero collected: renewed oaths for the hero they went to, and crowns for those
 *  past its cap ("2 renewed oaths from Knight", "Knight has nothing left to learn: 80 crowns instead"). */
export function oathLine(p: WaystonePay): string {
  const name = (p.shardKind && UNITS[p.shardKind]?.name) || 'a hero';
  const parts: string[] = [];
  if (p.oaths) parts.push(`${oaths(p.oaths)} from ${name}`);
  if (p.oathCrowns) parts.push(p.oaths ? `${p.oathCrowns.toLocaleString('en-GB')} crowns for the rest` : `${name} has nothing left to learn: ${p.oathCrowns.toLocaleString('en-GB')} crowns instead`);
  return parts.join(' · ');
}

/** The loss card's choices: restart from the last waystone (the run as it stood there, or a fresh warband with its gold), from the beginning,
 *  or go home. */
export function lossChoices(m: Meta, saved: readonly number[] = []): RoadStart[] {
  return roadStarts(m, null, null, saved);
}

/** ROAD-BACK (docs/notes/road-back.md; the owner: "Clicked the Long Road, then clicked Back. It put me back into the last battle I did,
 *  at the very end, and I wasn't able to back out"): where the road page's "‹ Back" goes. The page is opened from the home screen (the
 *  Overlook's signpost, a road quest's "Take me there", the road's opening notice), which hides itself as it hands over to the page; the
 *  board under it is still the last fight's, ended, with nothing to press. So Back opens the home screen again (on the Overlook) whenever it
 *  is hidden, and leaves it as it is when it still shows. A way on picked (carry on, a waystone, the beginning) is not a Back: the run or
 *  the War Council takes the page over. */
export type RoadBack = 'home' | 'stay' | 'none';
export const roadBack = (picked: boolean, homeShown: boolean): RoadBack => (picked ? 'none' : homeShown ? 'stay' : 'home');

/** ROAD-BOONS, FIX-RUNS: what the page does with a road run's pick of Boons that is waiting to be shown:
 *  - `show`: the next wave's deploy is up with nothing over it: the pick is raised;
 *  - `wait`: the deploy is up under the wave's result card or another card: look again in a moment;
 *  - `later`: there is no deploy to raise it over (the next fight has begun, or the camp is up): the offer stays on the run, and is
 *    looked for again at the next deploy.
 *  Before, only the cards were looked at, never the fight: a notice still up as the player began the next fight (the king's level
 *  plate, say) made the pick wait, and it then opened in the middle of that fight, which went on unseen under it. */
export type BoonPickNow = 'show' | 'wait' | 'later';
export const boonPickNow = (s: { phase: string; campUp: boolean; resultUp: boolean; cardUp: boolean }): BoonPickNow =>
  s.phase !== 'deploy' || s.campUp ? 'later' : s.resultUp || s.cardUp ? 'wait' : 'show';
