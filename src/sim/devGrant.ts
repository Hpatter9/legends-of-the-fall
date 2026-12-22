// DEV-PAGE (docs/notes/dev-page.md): the Developer page's grants in Settings, for the owner's testing (the page is behind `DEV_PAGE` in
// `settings.ts`): crowns, shards of every hero or summoning stones, a hundred or a thousand a tap (the old developer grant, STORE-DEV,
// brought back after RELEASE-TRIM took it out), and Unlock all Eidolons. Pure rules on the meta; the page saves it and redraws.

import type { Meta } from './meta';
import { stonesOf } from './meta';
import { giveShards } from './unlock';
import { ALL_HEROES } from './units';
import { chains } from './eidolonChainData';
import { bindChain, chainDone, chainState, lastStepOf } from './eidolonChains';
import { blankQuests } from './quests';
import { bindEidolon, boundOf, chooseEidolon, chosenOf } from './warHorn';
import { eidolonIds } from './eidolons';

export type DevGift = 'crowns' | 'shards' | 'stones';

/** Add `n` crowns, `n` summoning stones, or `n` shards of every hero (rank shards for one owned, unlock shards for one not, so it may join;
 *  shards past a hero's cap turn to crowns, as a pull's do). Returns a line saying what was given. */
export function devGrant(m: Meta, what: DevGift, n: number): string {
  if (what === 'crowns') {
    m.crowns += n;
    return `+${n} crowns`;
  }
  if (what === 'stones') {
    m.stones = stonesOf(m) + n;
    return `+${n} ravens`;
  }
  let joined = 0;
  let crowns = 0;
  for (const kind of ALL_HEROES) {
    const g = giveShards(m, kind, n);
    if (g.joined) joined++;
    crowns += g.crowns;
  }
  return `+${n} replies from every hero` + (joined ? `, ${joined} answered your call` : '') + (crowns ? `, ${crowns} crowns from full heroes` : '');
}

/**
 * Unlock all Eidolons: every Eidolon bound as its pact chain binds it. Each chain not yet done, in the chains' order, is carried to its end
 * as if played (begun, every part counted, every piece found, its trial won) and bound by the chain's own `bindChain`: so the Summoner's
 * chain list, the Pact Gallery, the Sanctum, the horn (handed over full at the first binding), its choice, the codex and the tutorials all
 * read the save as they would after six bindings, and each binding pays its gold chest. A chain part-way through is finished from where it
 * stands. An Eidolon whose chain is not written is bound as the horn binds one. The Eidolon the save had chosen stays chosen. Safe to press
 * again: a bound chain is left alone. Returns a line saying what was done.
 */
export function unlockAllEidolons(m: Meta): string {
  const chosen = chosenOf(m);
  const before = boundOf(m).length;
  const q = (m.quests ??= blankQuests());
  for (const c of chains()) {
    if (chainDone(m, c)) continue;
    // (carried to its end: every part counted and its piece found, its trial won; then the chain is ready, and binds as the Summoner's)
    const st = ((q.chains ??= {})[c.id] ??= { part: 0, progress: 0 });
    st.part = c.parts.length;
    st.progress = 0;
    if (lastStepOf(c)) st.trialWon = true;
    const pieces = (q.pieces ??= []);
    for (const p of c.parts) if (!pieces.includes(p.piece.id)) pieces.push(p.piece.id);
    if (!bindChain(m, c.id)) {
      // (a chain the save cannot carry to its binding this way: its Eidolon bound as the horn binds one, the chain marked done)
      bindEidolon(m, c.eidolon);
      chainState(m, c.id)!.bound = true;
    }
  }
  for (const id of eidolonIds()) if (!boundOf(m).includes(id)) bindEidolon(m, id);
  if (chosen) chooseEidolon(m, chosen);
  const now = boundOf(m).length - before;
  return now ? `Bound ${now} Eidolon${now === 1 ? '' : 's'}: all ${boundOf(m).length === 7 ? 'seven' : 'six'} answer the War Horn` : 'Every Eidolon is already bound';
}
