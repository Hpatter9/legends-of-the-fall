// FILM-WIRE-2 (docs/notes/film-wire-2.md): which of the game's story films (the films that are not an Eidolon chain's) plays where, and
// when each has had its one turn. The films are in `src/films/` by name, and the build tells the page which are in (`__FILMS__`), so a film
// not made yet (the Golem Forge's warlord, the intro) is simply not found, and its moment goes on as before:
// - `<army>-warlord`: a warlord's entrance, the first time a save meets an army's last boss (not a quest battle's or a nemesis's), before
//   the short entrance (WARLORD-FILMS 1 to 3);
// - `army-broken-<army>`: an army's first clear, in place of its old scene, before the scene's end card (ARMY-BROKEN-FILMS);
// - `keep-grows-<stage>`: the keep rising a stage (1 to 5), once ever a stage, before the building's card (KEEP-GROWS-FILMS);
// - `the-long-road`: the first set-out on the Long Road, once, before the War Council (ENDING-ROAD-FILMS);
// - `the-ending`: the first time all nine armies are beaten, once; the player's ruler's own cut (`films/ending/the-ending-<ruler>.mp4`,
//   fetched when due, never kept offline) with the Iron Stag's (kept offline) in its place when it cannot be had (ENDING-ROAD-FILMS);
// - `intro`: a brand-new save, after the title card's Begin, once (INTRO-FILM);
// - a quest battle's own films, in place of its painted story before and after the fight (`QUEST_FILMS`): the Frost Witch's last battle,
//   "The Annotated Winter", as `witch-winter` and `witch-joins` (WITCH-FILM). They keep the story's once: it is told the first time.
// They play by default, as the Eidolon films do: the Cinematics setting governs only the old painted scenes. None plays in an auto-replay
// (`storyFilmsOn`): the ending's card at the camp covers a last clear made in Auto. Pure: no DOM; the save is handed in.

import { ARMIES } from './sim/armies';
import { keepLookOf } from './sim/keepMap';
import { FILMS_HAD, filmNamed, type Film } from './eidolonFilmRules';

/** The rulers whose own cut of the ending the build copied (none in the store build, none outside a build). */
export const ENDING_CUTS: readonly string[] = typeof __ENDING_CUTS__ !== 'undefined' ? __ENDING_CUTS__ : [];

/** The keep's stages a film rises to. */
export const KEEP_STAGES = [1, 2, 3, 4, 5] as const;

/** The ruler the Iron Stag's ending (`the-ending.mp4`) shows. */
export const ENDING_RULER = 'iron_stag';

/** WITCH-FILM (docs/notes/witch-film.md): the quest battles' stories made films, by the story's key (`quest:<battle>` before the fight,
 *  `questAfter:<battle>` after it, the keys the Scenes list and the previews already use). */
export const QUEST_FILMS: Readonly<Record<string, string>> = {
  'quest:kbWitchWinter': 'witch-winter',
  'questAfter:kbWitchWinter': 'witch-joins',
};

/** Every story film by name: what `src/films/` may hold beside the Eidolon chains' films. */
export const STORY_FILM_NAMES: readonly string[] = [
  ...ARMIES.map((a) => `${a.id}-warlord`),
  ...ARMIES.map((a) => `army-broken-${a.id}`),
  ...KEEP_STAGES.map((n) => `keep-grows-${n}`),
  'the-long-road',
  'the-ending',
  'intro',
  ...Object.values(QUEST_FILMS),
];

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

/** A quest battle's story as a film (`quest:<battle>` or `questAfter:<battle>`), when its file is in; else its painted scene plays. */
export function questFilm(key: string, have: readonly string[] = FILMS_HAD): Film | undefined {
  const name = QUEST_FILMS[key];
  return name ? filmNamed(name, have) : undefined;
}

/** A row of the Scenes list for a quest battle's film: its story's key, and whether the save has had it (told, or the battle won). */
export interface QuestFilmRow {
  id: string;
  title: string;
  text: string;
  seen: boolean;
}

/** The quest films' rows in the Scenes list, each to watch again once its moment has come: the story before a battle once told, the
 *  story after it once the battle is won. Only the films in the build. */
export function questFilmRows(q: { told?: string[]; won?: string[] } | undefined, have: readonly string[] = FILMS_HAD): QuestFilmRow[] {
  const rows: QuestFilmRow[] = [];
  for (const key of Object.keys(QUEST_FILMS)) {
    if (!questFilm(key, have)) continue;
    const [kind, battle] = key.split(':');
    const after = kind === 'questAfter';
    const words = QUEST_FILM_WORDS[QUEST_FILMS[key]];
    rows.push({ id: key, title: words.title, text: words.blurb, seen: !!(after ? q?.won : q?.told)?.includes(battle) });
  }
  return rows;
}

/** The quest films' words: the Scenes list's row, and the card offered under reduced motion, which keeps every line the story has. */
const QUEST_FILM_WORDS: Readonly<Record<string, { title: string; blurb: string; offer: FilmOffer }>> = {
  'witch-winter': {
    title: 'The Annotated Winter',
    blurb: 'The Frost Witch\'s quest: the Last Reader comes to close her book.',
    offer: {
      eyebrow: 'The Annotated Winter',
      title: 'The Last Reader',
      lines: ['The heart of the Wildwood.', 'The Frost Witch: \u201cThe oldest spirit in the wood has read everything I ever wrote. It has come to close the book.\u201d',
        'The Last Reader, Who Closes Every Book: \u201cThe end. Turn the page.\u201d'],
      button: 'To the field',
    },
  },
  'witch-joins': {
    title: 'The Frost Witch',
    blurb: 'The Frost Witch\'s quest: a new chapter, about a keep that would not fall.',
    offer: {
      eyebrow: 'The Annotated Winter',
      title: 'The Frost Witch',
      lines: ['\u201cNot the end, then. A new chapter. I have always wanted to write one about a keep that would not fall.\u201d',
        '\u201cI shall need to study it closely. From the inside. Find me a desk and a very cold room.\u201d', 'The Frost Witch joins your banner.'],
      button: 'Continue',
    },
  },
};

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
  const quest = QUEST_FILM_WORDS[n];
  if (quest) return quest.offer;
  const army = ARMIES.find((a) => n === `${a.id}-warlord` || n === `army-broken-${a.id}`);
  if (army && n.endsWith('-warlord')) return { eyebrow: 'A warlord comes', title: army.name, lines: ['Their warlord takes the field.'], button: 'To the field' };
  if (army) return { eyebrow: 'Army defeated', title: army.name, lines: ['Their warlord has fallen and their banner is down.'], button: 'Continue' };
  const keep = /^keep-grows-(\d)$/.exec(n);
  if (keep) return { eyebrow: 'The keep grows', title: `The keep, stage ${'I II III IV V VI'.split(' ')[+keep[1]]}`, lines: ['New stone rises over the old.'], button: 'Continue' };
  if (n === 'the-long-road') return { eyebrow: 'The Long Road', title: 'Past the last army', lines: ['The road goes on. No one has seen its end.'], button: 'Set out' };
  if (n.startsWith('the-ending')) return { eyebrow: 'Nine armies beaten', title: 'The Last Keep stands', lines: ['The siege is lifted, and every bell in the keep rings.'], button: 'Continue' };
  return { eyebrow: 'Legends of the Last Keep', title: 'The story so far', lines: ['Nine armies have broken the kingdom. One keep still stands.'], button: 'Begin' };
}
