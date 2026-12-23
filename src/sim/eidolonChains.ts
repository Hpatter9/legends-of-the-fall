// The Eidolon chains (EIDOLON-CHAINS, batch 5 of the quests and Eidolons design, `docs/notes/eidolon-chains.md`): how a chain opens,
// begins, counts its parts, gives its pieces and ends in a binding at the Summoner. The data is in `eidolonChainData.ts`.
//
// - **One chain at a time** (the owner's rule): a chain is offered only while none is going, and only once the chain before it is bound
//   (or its Eidolon is bound some other way, as the dev flag does); then when its own opening holds (an army cleared) and it is
//   written. An older save is offered the first chain as soon as it loads with the Orc Warband cleared.
// - **Begun** by the giver's prologue (`beginChain`), its parts go in order: each counts the settled fights as a quest's goal does
//   (`goalGain`, from `noteChains`, called beside `noteQuests`), and the moment one is done its piece is found and its pay paid, and the
//   next part begins. Losing never takes progress away.
// - **The owner's rule on heroes:** a chain only asks for starter heroes (both packs, `chainBattleData.ts`), so it never waits on luck; a
//   part whose battle's cast cannot be filled at all still says so (`partBlocked`) rather than vanish.
// - **The trial** (EIDOLON-TRIAL, the owner's call for chains 2 to 6): a chain whose trial is written (`eidolonTrials.ts`) has one more
//   step once every piece is in: the fight against the Eidolon itself (`trialDue`). Won (`noteChains` sees its battle won), the chain is
//   ready to bind; lost, it waits, as a quest battle does. It finds no piece and pays nothing: the binding is its reward.
// - **Bound** at the Summoner (`bindChain`) once every piece is in (and its trial won): the Eidolon is bound and becomes the one the War
//   Horn calls.
//
// Pure rules: no Pixi, no DOM, no randomness (nothing is drawn: a chain's offer follows its rules alone).

import type { Meta } from './meta';
import { featureOpen } from './castleGates';
import { chainPartReward } from './questPay';
import { blankQuests, goalGain, needMet, payReward, type QuestFight } from './quests';
import { bindEidolon, boundOf, chooseEidolon } from './warHorn';
import { castOf, questBattleById } from './questBattles';
import { eidolonById } from './eidolons';
import { CHAINS, chainById, chains, type ChainDef, type ChainOpens, type ChainPart, type ChainState, type PieceDef } from './eidolonChainData';
import { stepOfChainId, trialOfChainId, type TrialDef, type TrialStep } from './eidolonTrials';

const stateOf = (m: Meta) => (m.quests ??= blankQuests());
export const chainState = (m: Meta, id: string): ChainState | undefined => m.quests?.chains?.[id];

/** Whether a chain is over: bound at the Summoner, or its Eidolon bound some other way. */
export const chainDone = (m: Meta, c: ChainDef): boolean => !!chainState(m, c.id)?.bound || boundOf(m).includes(c.eidolon);

/** Whether a chain's opening holds (beside the chain before it). */
export function opensMet(m: Meta, o: ChainOpens): boolean {
  return needMet(m, o);
}

/** The chain going: begun and not yet bound (one at a time, so at most one). */
export function activeChain(m: Meta): ChainDef | undefined {
  return chains().find((c) => !!chainState(m, c.id) && !chainDone(m, c));
}

/** The chain waiting to be begun at its giver: none while one is going; else the first not done, if it is written, the one before it is
 *  done and its opening holds. */
export function offeredChain(m: Meta): ChainDef | undefined {
  // (CASTLE-GATES: no Eidolon is sought before the Eidolon Shrine stands)
  if (!featureOpen(m, 'eidolons')) return undefined;
  if (activeChain(m)) return undefined;
  const i = chains().findIndex((c) => !chainDone(m, c));
  const c = chains()[i];
  if (!c || !c.parts.length || chainState(m, c.id)) return undefined;
  if (i > 0 && !chainDone(m, chains()[i - 1])) return undefined;
  return opensMet(m, c.opens) ? c : undefined;
}

/** Begin the chain on offer (the page does, as its prologue ends): its first part begins. False unless it is the one on offer. */
export function beginChain(m: Meta, id: string): boolean {
  const c = offeredChain(m);
  if (!c || c.id !== id) return false;
  (stateOf(m).chains ??= {})[id] = { part: 0, progress: 0 };
  return true;
}

/** The part going in the chain going, with its index and count (none once every piece is in, or no chain is going). */
export function currentPart(m: Meta): { chain: ChainDef; part: ChainPart; index: number; progress: number } | undefined {
  const c = activeChain(m);
  const st = c && chainState(m, c.id);
  const part = c && st ? c.parts[st.part] : undefined;
  return c && st && part ? { chain: c, part, index: st.part, progress: st.progress } : undefined;
}

/** A chain's trial (EIDOLON-TRIAL): written for it, and the chain one that ends in a trial. */
export const trialOf = (c: ChainDef): TrialDef | undefined => (c.trial ? trialOfChainId(c.id) : undefined);
/** A chain's last step after its pieces: its trial, or (Duchess's) the walk that is not a fight against her. */
export const lastStepOf = (c: ChainDef): TrialStep | undefined => (c.trial ? stepOfChainId(c.id) : undefined);

/** The steps of a chain in the log: its parts, and its trial as the last part when it has one ("Part 4 of 4: The Trial"). */
export const stepsOf = (c: ChainDef): number => c.parts.length + (lastStepOf(c) ? 1 : 0);

/** The trial waiting in the chain going: every piece in, its trial written and not yet won. */
export function trialDue(m: Meta): { chain: ChainDef; trial: TrialStep } | undefined {
  const c = activeChain(m);
  const st = c && chainState(m, c.id);
  const trial = c && lastStepOf(c);
  return c && st && trial && st.part >= c.parts.length && !st.trialWon ? { chain: c, trial } : undefined;
}

/** The chain whose every piece is in (and its trial won, if it has one), waiting for its binding at the Summoner. */
export function readyToBind(m: Meta): ChainDef | undefined {
  const c = activeChain(m);
  const st = c && chainState(m, c.id);
  return c && st && st.part >= c.parts.length && (!lastStepOf(c) || !!st.trialWon) ? c : undefined;
}

/** The pieces of a chain found so far, in order. */
export function piecesOf(m: Meta, c: ChainDef): PieceDef[] {
  const got = m.quests?.pieces ?? [];
  return c.parts.map((p) => p.piece).filter((p) => got.includes(p.id));
}

/** A piece found: the chain, the part's index and the piece (for the page's piece card). */
export interface PieceFound {
  chain: string;
  part: number;
  piece: PieceDef;
}

/** How many a part asks of this save: its goal's own count, but a part that counts heroes never asks for more than the save has. */
export const partNeed = (m: Meta, part: ChainPart): number => (part.roll ? Math.max(1, Math.min(part.goal.n, m.unlocked.length)) : part.goal.n);
/** A part's goal in words, for this save. */
export const partText = (m: Meta, part: ChainPart): string => (part.roll ? part.text.replace(String(part.goal.n), String(partNeed(m, part))) : part.text);

/** Count a settled fight towards the part going. A part done finds its piece, pays its reward, and the next part begins (its count from
 *  nothing). Returns the pieces found. Pure but for the meta. */
export function noteChains(m: Meta, f: QuestFight): PieceFound[] {
  // (EIDOLON-TRIAL: the trial won, the chain is ready to bind; nothing is found)
  const due = trialDue(m);
  if (due && goalGain({ kind: 'battle', n: 1, battle: due.trial.id }, f)) chainState(m, due.chain.id)!.trialWon = true;
  const cur = currentPart(m);
  if (!cur) return [];
  const st = chainState(m, cur.chain.id)!;
  // (QUEST-POSSIBLE: a part with a need counts nothing until the save meets it)
  if (partLocked(m, cur.part)) return [];
  const add = goalGain(cur.part.goal, f);
  if (!add) return [];
  const need = partNeed(m, cur.part);
  // (DUCHESS-EIDOLON: a part that counts heroes takes each who fought, once)
  if (cur.part.roll) st.progress = (st.roll = [...new Set([...(st.roll ?? []), ...f.heroes])]).length;
  else st.progress += add;
  st.progress = Math.min(need, st.progress);
  if (st.progress < need) return [];
  delete st.roll;
  const s = stateOf(m);
  if (!(s.pieces ??= []).includes(cur.part.piece.id)) s.pieces.push(cur.part.piece.id);
  // (QUESTS-3: a part also pays its share of the chain's campaign crowns and stones, the finale the most)
  payReward(m, chainPartReward(cur.chain.id, cur.index, cur.chain.parts.length, cur.part.reward), `chain:${cur.part.id}`);
  st.part += 1;
  st.progress = 0;
  return [{ chain: cur.chain.id, part: cur.index, piece: cur.part.piece }];
}

/** Bind the chain whose pieces are all in (the Summoner's ceremony): its Eidolon is bound and chosen to answer the War Horn, the chain is
 *  over (the next may open), and a gold chest is paid. False unless that chain is ready. */
export function bindChain(m: Meta, id: string): boolean {
  const c = readyToBind(m);
  if (!c || c.id !== id) return false;
  bindEidolon(m, c.eidolon);
  chooseEidolon(m, c.eidolon);
  chainState(m, id)!.bound = true;
  payReward(m, { chest: 'gold' }, `chain:${id}:bound`);
  return true;
}

/** Whether the part going asks for this quest battle (it may then be fought from the chain's card, as a quest taken lets one be). */
export function chainWantsBattle(m: Meta, battle: string): boolean {
  if (trialDue(m)?.trial.id === battle) return true;
  const g = currentPart(m)?.part.goal;
  return g?.kind === 'battle' && g.battle === battle;
}

/** DUCHESS-EIDOLON: a chain's last step lost for good, a replay of it too: counted, so what is told of it can change. */
export function noteStepLost(m: Meta, battle: string): void {
  const c = chains().find((x) => x.noGiver && lastStepOf(x)?.id === battle);
  const st = c && chainState(m, c.id);
  if (st) st.lost = (st.lost ?? 0) + 1;
}

/** The chain whose part (or trial) a battle is, if one is. */
export const chainOfBattle = (battle: string): ChainDef | undefined =>
  chains().find((c) => c.parts.some((p) => p.goal.kind === 'battle' && p.goal.battle === battle) || lastStepOf(c)?.id === battle);

/** QUEST-POSSIBLE: the lock's words for a part whose need the save does not meet yet (null: it counts). */
export const partLocked = (m: Meta, part: ChainPart): string | null => (part.needs && !needMet(m, part.needs) ? part.locked ?? 'Not open yet' : null);

/** A part that cannot be done with the heroes owned (its battle's cast cannot be filled): the heroes it asks for, in words' order. With every
 *  slot listing both starter packs this should not happen; the page shows the part greyed with them rather than hide it. */
export function partBlocked(m: Meta, part: ChainPart): string[] | null {
  if (part.goal.kind !== 'battle') return null;
  const qb = questBattleById(part.goal.battle);
  if (!qb || castOf(m, qb)) return null;
  return qb.cast.flatMap((s) => [...s.heroes, ...(s.standIns ?? [])]);
}

/** Whether the chains have anything to show yet (the log's Eidolons tab, the Pact Gallery's button): one offered, begun or bound. */
export const chainsShown = (m: Meta): boolean => !!offeredChain(m) || chains().some((c) => !!chainState(m, c.id) || chainDone(m, c));

/** Whether the Summoner has something waiting (the Recruit tab's badge): a chain to begin, or one to bind. */
export const summonerWaiting = (m: Meta): boolean => !!offeredChain(m) || !!readyToBind(m);

/** What the Summoner's plaque in the Sanctum says (SANCTUM-TIDY: one short row over the shards' scroll): a chain to hear, one to bind, or
 *  the part going. Null once nothing waits there, as after a binding while the next chain is unwritten or not yet open: then no plaque. */
export function hallPlaque(m: Meta): { kind: 'offer' | 'going' | 'bind'; title: string; line: string } | null {
  const name = (c: ChainDef): string => eidolonById(c.eidolon)?.name ?? c.title;
  const offer = offeredChain(m);
  // (DUCHESS-EIDOLON: hers is offered by no one: its own words)
  if (offer?.noGiver && offer.call) return { kind: 'offer', ...offer.call };
  if (offer) return { kind: 'offer', title: 'The Summoner beckons', line: 'tap to listen' };
  const ready = readyToBind(m);
  if (ready?.noGiver) return { kind: 'bind', title: ready.title, line: 'she is at the door' };
  if (ready) return { kind: 'bind', title: `Bind ${name(ready)}`, line: 'every piece is on the altar' };
  // (EIDOLON-TRIAL: every piece found, the Eidolon's own trial waits)
  const due = trialDue(m);
  if (due?.chain.noGiver) return { kind: 'going', title: due.chain.title, line: due.trial.part.title };
  if (due) return { kind: 'going', title: `${name(due.chain)} · ${due.chain.parts.length} of ${due.chain.parts.length} pieces`, line: `Part ${stepsOf(due.chain)}: ${due.trial.part.title}` };
  const cur = currentPart(m);
  if (cur?.chain.noGiver) return { kind: 'going', title: cur.chain.title, line: `${piecesOf(m, cur.chain).length} of ${cur.chain.parts.length} things found in the hay` };
  if (cur) return { kind: 'going', title: `${name(cur.chain)} · ${piecesOf(m, cur.chain).length} of ${cur.chain.parts.length} pieces`, line: `Part ${cur.index + 1}: ${cur.part.title}` };
  return null;
}

/** DUCHESS-EIDOLON: whether the six are bound (what her chain waits for, and what keeps it out of the log until then). */
export const sixDone = (m: Meta): boolean => CHAINS.every((c) => chainDone(m, c));

export { chainById, CHAINS };
