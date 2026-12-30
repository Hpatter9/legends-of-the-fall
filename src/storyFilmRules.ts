// FILM-WIRE-2 (docs/notes/film-wire-2.md): which of the game's story films (the films that are not an Eidolon chain's) plays where, and
// when each has had its one turn. The films are in `src/films/` by name, and the build tells the page which are in (`__FILMS__`), so a film
// not made yet (the Golem Forge's warlord, until it landed) is simply not found, and its moment goes on as before:
// - `<army>-warlord`: a warlord's entrance, the first time a save meets an army's last boss (not a quest battle's or a nemesis's), before
//   the short entrance (WARLORD-FILMS 1 to 3);
// - `army-broken-<army>`: an army's first clear, in place of its old scene, before the scene's end card (ARMY-BROKEN-FILMS);
// - `keep-grows-<stage>`: the keep rising a stage (1 to 5), once ever a stage, before the building's card (KEEP-GROWS-FILMS);
// - `the-long-road`: the first set-out on the Long Road, once, before the War Council (ENDING-ROAD-FILMS);
// - `the-ending`: the first time all nine armies are beaten, once; the player's ruler's own cut (`films/ending/the-ending-<ruler>.mp4`,
//   fetched when due, never kept offline) with the Iron Stag's (kept offline) in its place when it cannot be had (ENDING-ROAD-FILMS);
// - `intro`: a brand-new save, after its first battle (the Fall; after the title card's Begin where there is none), once: the legend as a shadow play (INTRO-SHADOW, `docs/notes/intro-shadow.md`).
// - `king-<ruler>`: a king won by their quest (KING-FIRST 7), once, as the last part is handed in, before its Quest complete card (SHADOW-PLAY).
// They play by default, as the Eidolon films do: the Cinematics setting governs only the old painted scenes. None plays in an auto-replay
// (`storyFilmsOn`): the ending's card at the camp covers a last clear made in Auto. Pure: no DOM; the save is handed in.

import { ARMIES } from './sim/armies';
import { keepLookOf } from './sim/keepMap';
import { KING_QUESTS, QUEST_KING_NAMES } from './sim/kingsOwned';
import { FILMS_HAD, filmNamed, type Film } from './eidolonFilmRules';

/** The rulers whose own cut of the ending the build copied (none in the store build, none outside a build). */
export const ENDING_CUTS: readonly string[] = typeof __ENDING_CUTS__ !== 'undefined' ? __ENDING_CUTS__ : [];

/** The keep's stages a film rises to. */
export const KEEP_STAGES = [1, 2, 3, 4, 5] as const;

/** The ruler the Iron Stag's ending (`the-ending.mp4`) shows. */
export const ENDING_RULER = 'iron_stag';

/** Every story film by name: what `src/films/` may hold beside the Eidolon chains' films. */
export const STORY_FILM_NAMES: readonly string[] = [
  ...ARMIES.map((a) => `${a.id}-warlord`),
  ...ARMIES.map((a) => `army-broken-${a.id}`),
  ...KEEP_STAGES.map((n) => `keep-grows-${n}`),
  ...Object.keys(KING_QUESTS).map((id) => `king-${id}`),
  'the-long-road',
  'the-ending',
  'intro',
];

/** SHADOW-PLAY: the tale of a king won by their quest, the one time that king joins (`king`: the ruler the quest just paid, if they joined by it). */
export function kingFilm(king: string | undefined, m: { films?: string[] }, have: readonly string[] = FILMS_HAD): Film | undefined {
  return king && KING_QUESTS[king] && !filmPlayed(m, `king-${king}`) ? filmNamed(`king-${king}`, have) : undefined;
}

/** Whether the story films start by themselves now: whenever the player is not in an auto-replay (the director's call: on by default,
 *  whatever the Cinematics setting, which governs the painted scenes). */
export const storyFilmsOn = (auto: boolean): boolean => !auto;

/** Whether a film has had its turn on this save. */
export const filmPlayed = (m: { films?: string[] }, name: string): boolean => !!m.films?.includes(name);

/** Mark a film as having had its turn (before it plays, so a page closed mid-film does not bring it back). */
export function markFilm(m: { films?: string[] }, name: string): void {
  if (!filmPlayed(m, name)) m.films = [...(m.films ?? []), name];
}

/** The army a fighter is the last boss of (its last wave's boss), if it is one. */
export function warlordArmy(def: string): string | undefined {
  return ARMIES.find((a) => {
    const w = a.waves[a.waves.length - 1];
    return w?.boss === 'final' && w.foes[0] === def;
  })?.id;
}

/** What the boss entrance knows of the boss it is about to bring on. */
export interface WarlordMeeting {
  def: string;
  /** A quest battle's own boss (a name of its own on a boss's look). */
  named: boolean;
  /** A nemesis. */
  nemesis: boolean;
  /** The save has met this boss before (`hasMet`, read before the entrance marks it). */
  met: boolean;
}

/** A warlord's film, the first time a save meets an army's last boss: none for a quest battle's or a nemesis's boss, a boss met before, a
 *  film that has had its turn, or an army whose film is not in (the Golem Forge's, until it lands). */
export function warlordFilm(b: WarlordMeeting, m: { films?: string[] }, have: readonly string[] = FILMS_HAD): Film | undefined {
  if (b.named || b.nemesis || b.met) return undefined;
  const army = warlordArmy(b.def);
  if (!army || filmPlayed(m, `${army}-warlord`)) return undefined;
  return filmNamed(`${army}-warlord`, have);
}

/** ARMY-FILMS: where each army's film begins its short version (seconds): as its warlord comes, his name under him. Read off the films. */
export const SHORT_FROM: Readonly<Record<string, number>> = {
  orcs: 11.1, undead: 10.2, beasts: 10.9, wildwood: 10.4, labyrinth: 10.4, ogres: 10.5, infernal: 9.8, yokai: 10.2, golems: 10.2,
};
/** The mark (among `Meta.films`) that an army's short film has had its turn. */
export const shortMark = (army: string): string => `${army}-warlord-short`;
/** What the save knows of an army, for its film. */
type ArmyFilmMeta = { films?: string[]; entrances?: string[]; armies?: Partial<Record<string, { best: number; clears: number }>> };
/** Whether the save has met an army's warlord (or beaten the army): its film would introduce someone it knows. */
function warlordKnown(army: string, m: ArmyFilmMeta): boolean {
  const waves = ARMIES.find((a) => a.id === army)?.waves;
  const boss = waves?.[waves.length - 1].foes[0];
  return !!m.armies?.[army]?.clears || (!!boss && !!m.entrances?.includes(boss));
}

/** The whole film, the first time a save opens an army's page (the owner: "An army's film plays the first time I select it"). It is the same film, with the
 *  same one turn, that a warlord met with it unseen still has (`warlordFilm`). */
export function armyFilm(army: string, m: ArmyFilmMeta, have: readonly string[] = FILMS_HAD): Film | undefined {
  const name = `${army}-warlord`;
  return !ARMIES.some((a) => a.id === army) || filmPlayed(m, name) || warlordKnown(army, m) ? undefined : filmNamed(name, have);
}

/** Its short version, as the first run against the army starts ("then a short version when my first run against it starts"): none for an army fought before. */
export function armyFilmShort(army: string, m: ArmyFilmMeta, have: readonly string[] = FILMS_HAD): Film | undefined {
  if (filmPlayed(m, shortMark(army)) || (m.armies?.[army]?.best ?? 0) > 0 || warlordKnown(army, m)) return undefined;
  const film = filmNamed(`${army}-warlord`, have);
  return film && SHORT_FROM[army] ? { ...film, from: SHORT_FROM[army] } : undefined;
}

/** The film that plays in place of an army's first-clear scene (`clear:<army>`), if its file is in. The scene's being seen is its once. */
export function armyBrokenFilm(sceneId: string, have: readonly string[] = FILMS_HAD): Film | undefined {
  const army = /^clear:(\w+)$/.exec(sceneId)?.[1];
  return army && ARMIES.some((a) => a.id === army) ? filmNamed(`army-broken-${army}`, have) : undefined;
}

/** The keep's stage now (0 to 5), by the castle's rank. */
export const keepStage = (rank: number, topRank: number): number => keepLookOf(rank, topRank);

/** A save from before the keep's films starts with its keep's stage as the highest told, so a stage it reached already never plays; a
 *  new save starts at 0. True when it was set. */
export function settleKeepFilm(m: { keepFilm?: number }, stage: number): boolean {
  if (typeof m.keepFilm === 'number' && Number.isFinite(m.keepFilm)) return false;
  m.keepFilm = stage;
  return true;
}

/** The keep's film for the stage it stands at after a build, once ever a stage: none for a stage at or below the highest whose film had
 *  its turn (a build that left the stage where it was; should a stage ever be leapt, only the one reached plays). */
export function keepGrowsFilm(stage: number, shown: number | undefined, have: readonly string[] = FILMS_HAD): Film | undefined {
  if (stage < 1 || stage <= (shown ?? 0)) return undefined;
  return filmNamed(`keep-grows-${stage}`, have);
}

/** The road's film, at a set-out that is not a carrying on of the run saved, once. */
export function roadFilm(start: string, filmed: boolean | undefined, have: readonly string[] = FILMS_HAD): Film | undefined {
  if (start === 'continue' || filmed) return undefined;
  return filmNamed('the-long-road', have);
}

/** Whether the ending is owed: every army beaten (a Normal clear of each) and its film not yet had its turn. */
export function endingDue(cleared: number, m: { films?: string[] }, armies = ARMIES.length): boolean {
  return cleared >= armies && !filmPlayed(m, 'the-ending');
}

/** The ending for a ruler: the ruler's own cut when the build has it (fetched when due, not kept offline), the Iron Stag's (kept offline)
 *  in its place when it cannot be fetched; the Iron Stag's alone for the Iron Stag, a ruler without a cut, or the store build. */
export function endingFilm(ruler: string, cuts: readonly string[] = ENDING_CUTS, have: readonly string[] = FILMS_HAD): Film | undefined {
  const stag = filmNamed('the-ending', have);
  if (ruler === ENDING_RULER || !cuts.includes(ruler)) return stag;
  const name = `the-ending-${ruler}`;
  return { name, url: `films/ending/${name}.mp4`, ...(stag ? { fallback: stag } : {}) };
}

/** The intro, on a brand-new save, once. */
export function introFilm(m: { films?: string[] }, have: readonly string[] = FILMS_HAD): Film | undefined {
  return filmPlayed(m, 'intro') ? undefined : filmNamed('intro', have);
}

/** The words of the card a story film is offered on under reduced motion (a "Watch" row and Continue). */
export interface FilmOffer {
  eyebrow: string;
  title: string;
  lines: string[];
  button: string;
}

/** Each story film's card under reduced motion. */
export function filmOffer(film: Film): FilmOffer {
  const n = film.name;
  const army = ARMIES.find((a) => n === `${a.id}-warlord` || n === `army-broken-${a.id}`);
  if (army && n.endsWith('-warlord')) return { eyebrow: 'A warlord comes', title: army.name, lines: ['Their warlord takes the field.'], button: 'Continue' };
  if (army) return { eyebrow: 'Army defeated', title: army.name, lines: ['Their warlord has fallen and their banner is down.'], button: 'Continue' };
  const keep = /^keep-grows-(\d)$/.exec(n);
  if (keep) return { eyebrow: 'The keep grows', title: `The keep, stage ${'I II III IV V VI'.split(' ')[+keep[1]]}`, lines: ['New stone rises over the old.'], button: 'Continue' };
  const king = /^king-(\w+)$/.exec(n)?.[1];
  if (king) return { eyebrow: 'A king\u2019s tale', title: `${QUEST_KING_NAMES[king]?.replace(/^the /, 'The ') ?? 'A king'}`, lines: ['Their quest is done, and their banner is yours.'], button: 'Continue' };
  if (n === 'the-long-road') return { eyebrow: 'The Long Road', title: 'Past the last army', lines: ['The road goes on. No one has seen its end.'], button: 'Set out' };
  if (n.startsWith('the-ending')) return { eyebrow: 'Nine armies beaten', title: 'The Last Keep stands', lines: ['The siege is lifted, and every bell in the keep rings.'], button: 'Continue' };
  return { eyebrow: 'Legends of the Last Keep', title: 'The story so far', lines: ['Nine armies have broken the kingdom. One keep still stands.'], button: 'Begin' };
}
