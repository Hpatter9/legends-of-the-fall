// EIDOLON-CINE-OFF (docs/notes/eidolon-cine-off.md): the Eidolon chains' films are off, whatever the Cinematics setting says (the owner:
// "remove the eidolon quest cinematics. They are terrible like the rest have been"). A chain's prologue over the home screen, the story
// before and after each of its battles (its parts and its trial, `chainBattleData.ts`) and the binding at the Summoner
// (`eidolonBinding.ts`) each become a plain card of the standard ornate menu saying what the film told, in a few lines (`eidolonCineCards.ts`
// draws them). The films' scripts stay in the code behind `CHAIN_FILMS` (a builder is redoing one chain's films; they may come back).
// The Eidolon's call in battle, the quest battles of the quest board and the chains' rules and rewards are untouched. Pure: no DOM.
// EIDOLON-FILM-WIRE: a card may carry its chain's new film (`film`, `eidolonFilmRules.ts`), which plays before the card shows.

import { filmOf, filmOfBattle, type Film } from './eidolonFilmRules';
import { chainById, type ChainDef } from './sim/eidolonChainData';
import { chainOfBattle } from './sim/eidolonChains';
import { stepOfBattle } from './sim/eidolonTrials';
import { eidolonById } from './sim/eidolons';
import { comeInCard, eveningCard, stableCard } from './duchessCards';
import { questBattleById, questBossOf } from './sim/questBattles';
import { UNITS } from './sim/units';

/** The chains' films: off. Turned on, the page plays them as before (the prologue, the battles' stories and the binding). */
export const CHAIN_FILMS = { on: false };

/** What a card says: its menu id, eyebrow, title, the line under it, its lines, and a picture (an Eidolon's card art), if any. */
export interface ChainCard {
  id: string;
  eyebrow: string;
  title: string;
  sub?: string;
  lines: string[];
  /** DUCHESS-EIDOLON: what is asked, under the lines. */
  deed?: string;
  /** A line under it: the way to it, where that is not plain. */
  hint?: string;
  /** An Eidolon whose card art (`eidolons/<id>-card.webp`) heads the card. */
  art?: string;
  /** The primary button's word. */
  button: string;
  /** EIDOLON-FILM-WIRE: the chain's film that plays before the card, when its file is in (`eidolonFilmRules.ts`). */
  film?: Film;
}

/** "a", "b and c", "a, b and c". */
const list = (xs: readonly string[]): string => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const words = (n: number): string => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][n] ?? String(n);

/** The prologue's card: who gives the chain, the Eidolon it binds, and the pieces to find. */
export function prologueCard(c: ChainDef): ChainCard {
  if (c.noGiver) return stableCard(c);
  const e = eidolonById(c.eidolon);
  const name = e?.name ?? c.eidolon;
  const pieces = c.parts.map((p) => p.piece.name);
  return {
    id: 'chainPrologue',
    eyebrow: 'An Eidolon stirs',
    title: c.title,
    sub: `${c.giver.name}, ${c.giver.title[0].toLowerCase()}${c.giver.title.slice(1)}`,
    lines: [
      c.giver.told
        ? `${c.giver.name} has led you to a stone that knocks back. Behind it lies ${name}${e?.title ? `, ${e.title}` : ''}.`
        : `${c.giver.name} asks you to bind ${name}${e?.title ? `, ${e.title}` : ''}.`,
      `Find the ${words(pieces.length)} piece${pieces.length === 1 ? '' : 's'} of the pact: ${list(pieces)}.`,
      ...(c.trial ? [`Then ${name} will test you before the binding.`] : []),
    ],
    button: 'Begin',
    film: filmOf(c.id, 'prologue'),
  };
}

/** The foe a chain battle ends on, by name: an Eidolon in its trial, else its boss's own name, else the boss fighter's. */
export function chainFoe(battle: string): string | undefined {
  const t = stepOfBattle(battle);
  if (t) return eidolonById(chainById(t.chain)?.eidolon ?? '')?.name ?? t.boss?.name;
  const qb = questBattleById(battle);
  if (!qb) return undefined;
  if (qb.boss) return `${qb.boss.name}, ${qb.boss.title}`;
  const boss = questBossOf(qb);
  return boss ? UNITS[boss]?.name : undefined;
}

/** Whether a quest battle is one of an Eidolon chain's (a part or its trial): its films are the chain's. */
export const isChainBattle = (battle: string): boolean => !!(chainOfBattle(battle) || stepOfBattle(battle));

/** A chain battle's card before its deploy (a part or its trial): the chain, the battle and its foe. Undefined for any other battle. */
export function battleCard(battle: string): ChainCard | undefined {
  if (!isChainBattle(battle)) return undefined;
  const qb = questBattleById(battle);
  const t = stepOfBattle(battle);
  const chain = t ? chainById(t.chain) : chainOfBattle(battle);
  if (chain?.noGiver) return eveningCard(chain);
  const foe = chainFoe(battle);
  return {
    id: 'chainBattle',
    eyebrow: chain ? chain.title : 'An Eidolon chain',
    title: qb?.title ?? battle,
    lines: [
      t ? `The trial: ${foe ?? 'the Eidolon'} rises to test you before the binding.` : `Your foe: ${foe ?? 'its guardian'}.`,
      t ? `Win, and ${foe ?? 'the Eidolon'} will answer your horn.` : 'Win, and the piece is yours.',
    ],
    button: 'To the field',
    film: filmOfBattle(battle),
  };
}

/** The binding's card: the Eidolon is bound, its card art, and the line it speaks as it is bound. */
export function bindingCard(c: ChainDef): ChainCard {
  if (c.noGiver) return comeInCard(c);
  const e = eidolonById(c.eidolon);
  const name = e?.name ?? c.eidolon;
  const spoken = c.binding?.find((b) => b.who === 'eidolon' && b.text)?.text;
  return {
    id: 'chainBinding',
    eyebrow: 'Bound',
    title: `${name} is bound`,
    sub: e?.title ? e.title[0].toUpperCase() + e.title.slice(1) : undefined,
    lines: [...(spoken ? [`“${spoken}”`] : []), `Call ${name} in battle with the War Horn, once it is full.`],
    art: c.eidolon,
    button: 'Continue',
    film: filmOf(c.id, 'binding'),
  };
}
