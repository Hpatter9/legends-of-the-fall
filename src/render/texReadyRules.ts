// WAVE-DELAY (docs/notes/wave-delay.md): the large sheets a fight draws from (the king's spells' and the ground loops' atlases, their
// glows, the painted spell sheets) are handed to the graphics card before the fight needs them, one a frame, and are
// not taken back while a fight is on. Before, each went up on the frame it was first drawn, in the middle of the fight, the page
// stopped while the browser decoded the whole picture to do it; and Pixi takes back whatever has not been drawn for a minute, so it
// happened again and again. Pure: the tests read it; `texReady.ts` carries it out.

/** The one sheet to hand over this frame: the first kept sheet that is not on the graphics card (null: all are). One a frame, so no
 *  frame carries more than one. */
export function nextToWarm<T>(kept: readonly T[], onCard: (x: T) => boolean): T | null {
  for (const x of kept) if (!onCard(x)) return x;
  return null;
}

/** SWING-READY: the order kept sheets go to the graphics card in: the fighters' own, which every fight draws, before anything it may, and their
 *  small strips after them; then what lies under and on them in any fight (the ailments, the glows, the auras, the king); then the rest. In the order they were named, the
 *  spells' atlases went first, and a first fight after a cold start began with its fighters' views from behind still to come. */
export function warmRank(id: string): number {
  if (/^(fighter|next):/.test(id)) return /:swing$/.test(id) ? 1 : 0;
  return /^(status-atlas|aura-atlas|painted-|bfx-soft-|bfx-px-1$|king:)/.test(id) ? 2 : 3;
}
/** How many sheets are decoded ahead at once, and so held as bitmaps at the most. */
export const DECODE_AHEAD = 4;
/** How long a still frame may go on handing over sheets already decoded (ms): the next one is begun only within it, so a quick phone hands
 *  over several and a slow one a single sheet, as it always did. A sheet not decoded goes alone. */
export const HAND_BUDGET_MS = 6;
/** How long a sheet is waited for as a bitmap before it goes up as it is (ms). */
export const DECODE_WAIT_MS = 2500;
/** How far apart sheets already decoded may go up in the middle of a fight, or while the deploy's camera is still easing (ms): one not up by then goes on the frame it is first drawn, undecoded. */
export const QUICK_GAP_MS = 120;

/** EIDOLON-SMOOTH: the sheets a fight's fighters draw from: each one's own sheet and its view from behind (a fighter that turned its
 *  back for the first time had that sheet handed to the graphics card there and then, in the middle of the fight), each once, and only
 *  those the game has. */
export function fighterSheets(own: readonly string[], rear: (sheet: string) => string, has: (sheet: string) => boolean): string[] {
  const out = new Set<string>();
  for (const s of own) for (const x of [s, rear(s)]) if (has(x)) out.add(x);
  return [...out];
}

/** The kept names of a group after it is named afresh: every name of another group stays, the group's own are only the new ones (a
 *  fight's fighters are the next fight's no longer: their sheets are let go, not kept for good). Names are `group:name`. */
export function regroup(kept: readonly string[], group: string, names: readonly string[]): { keep: string[]; drop: string[] } {
  const mine = new Set(names.map((n) => `${group}:${n}`));
  const drop = kept.filter((k) => k.startsWith(`${group}:`) && !mine.has(k));
  return { keep: [...kept.filter((k) => !k.startsWith(`${group}:`)), ...mine], drop };
}

/** Whether the kept sheets may be taken back by the graphics memory's own tidying now: never while the board is up, in a fight or between
 *  two waves (MARCH-STUTTER: let go after each fight, the sheets the next went to the graphics card again one a frame in the deploy, under
 *  the camera's ease and the king's glide, a stutter the owner saw; a fight holds them all, so keeping them adds nothing to the most the
 *  game holds), and freely once the board is left for the home screen. */
export const mayRelease = (onBoard: boolean): boolean => !onBoard;

/** Whether a sheet may be handed over on this frame: not in the middle of a fight (there it goes up when it is first drawn, as it
 *  always did), and, outside one, only on a still frame (MARCH-STUTTER: no march, the camera at rest, the king's disc arrived:
 *  `handOverRules.ts` `stillFrame`), where a hand-over's stop is not seen. */
export const mayWarm = (fighting: boolean, still = true): boolean => !fighting && still;

// KEEP-LEAN (docs/notes/keep-lean.md): the large kept sheets a fight keeps. The royal spell atlases (`spell-sheet-<session>`, about 92 MB
// in all) and the core Blender atlases (`bfx-px-<n>`, about 51 MB) were all kept ready for every fight, whatever it could draw: about
// 160 MB on the graphics card for good, on a phone where losing the graphics context is what FREEZE-FIX guards. Now a fight keeps only
// those it can draw: the ones its content is known to draw (`predicted`: its heroes, bench, the king's loadout, its army; recorded by
// `tools/keep-lean/record.mjs` into `keptNeedsData.ts`), and any it or the fight before has drawn (a safety net for what the record
// missed). The rest are let go on a quiet frame between fights, never in one, and come back to the graphics card the same way when a
// fight needs them again. Every other kept sheet (the glows, the auras, the painted sheets, the king's, the fighters') is kept as before.

/** How many fights a sheet a fight drew from is kept after it: that fight and the next. */
export const KEEP_RECENT = 2;

/** The large kept sheets a fight keeps only when it can draw them: the four spell atlases of 9 MB and more (`g-spells` 23, `f-martial`
 *  18, `a-toolkit` 10, `h-kings` 9) and the KING-FIRST spells' painted sheets (KF-SPELLS: `royal-<school>`, 2.3 to 4.1 MB each; the two
 *  Blender atlases of 26 MB they had before are gone), about 87 MB. The six
 *  small spell atlases (4 to 6.5 MB, 32 MB in all), the aura pools' atlas (`bfx-px-1`, drawn in every fight) and the old spells' and
 *  ultimates' (`bfx-px-0`, 17 MB) are kept as before: in WAVE-DELAY's hand-played waves they were the sheets a fight drew without its
 *  record saying so (an ultimate's full show by hand), handed over in the fight. */
export const LEAN_SHEETS: readonly string[] = ['spell-sheet-g-spells', 'spell-sheet-f-martial', 'spell-sheet-a-toolkit', 'spell-sheet-h-kings', 'royal-steel', 'royal-fire', 'royal-sun', 'royal-ice', 'royal-storm', 'royal-thorns', 'royal-stars', 'royal-death'];
const LEAN = new Set(LEAN_SHEETS);

/** Whether a kept sheet is one of the large ones a fight keeps only when it can draw it (`LEAN_SHEETS`). */
export const leanSheet = (id: string): boolean => LEAN.has(id);

/** The kept sheets this fight keeps, and the large ones it lets go: every sheet that is not a lean one; a lean one predicted for the
 *  fight, or drawn in this fight or the one before (`used`: the fight it was last drawn in; `fight`: this fight's number). */
export function leanKeep(ids: readonly string[], predicted: ReadonlySet<string>, used: ReadonlyMap<string, number>, fight: number): { keep: string[]; drop: string[] } {
  const keep: string[] = [];
  const drop: string[] = [];
  for (const id of ids) {
    const last = used.get(id);
    if (!leanSheet(id) || predicted.has(id) || (last !== undefined && fight - last < KEEP_RECENT)) keep.push(id);
    else drop.push(id);
  }
  return { keep, drop };
}

/** What a fight is known to draw, by its content (recorded: `keptNeedsData.ts`). */
export interface KeptNeeds {
  /** Drawn in every fight recorded, whatever its content. */
  always: readonly string[];
  hero: Readonly<Record<string, readonly string[]>>;
  spell: Readonly<Record<string, readonly string[]>>;
  army: Readonly<Record<string, readonly string[]>>;
}

/** The lean sheets a fight is predicted to draw: those of every fight, of each hero kind in it or on its bench, of each royal spell the
 *  king can cast, and of its army. A content with no record predicts nothing of its own (the recent-use rule covers it). */
export function predictKept(needs: KeptNeeds, o: { heroes: readonly string[]; spells: readonly string[]; army?: string }): Set<string> {
  const out = new Set<string>(needs.always);
  for (const h of o.heroes) for (const id of needs.hero[h] ?? []) out.add(id);
  for (const s of o.spells) for (const id of needs.spell[s] ?? []) out.add(id);
  if (o.army) for (const id of needs.army[o.army] ?? []) out.add(id);
  return out;
}

/** KEEP-LEAN: how long a fighter's sheet let go from the fight's group (a past party's, a past wave's foes') must have gone undrawn
 *  before it is taken off the graphics card on a quiet frame between fights. Pixi's own tidying waits a minute and more, so in a session
 *  of fresh parties two or three fights' fighters were held at once (about 160 MB). */
export const LET_GO_MS = 3000;

/** Whether a sheet let go may be taken off the graphics card now: drawn last more than `LET_GO_MS` ago (Pixi's `_gcLastUsed`; -1 is
 *  never drawn since it last went up, which never blocks it). */
export const staleSheet = (lastUsed: number, now: number): boolean => lastUsed < 0 || now - lastUsed > LET_GO_MS;

/** KEEP-LEAN: how many sheets may be taken off the graphics card in one frame (a deletion is cheap; a hand-over is not, and none is made
 *  on a frame that lets one go). */
export const LET_GO_PER_FRAME = 3;

/** KEEP-LEAN: whether sheets may be taken off the graphics card on this frame: never in a fight; between fights on the board's quiet
 *  frames (`still`, as a hand-over), and on any frame off the board (the camp, where the board is not drawn). */
export const mayLetGo = (fighting: boolean, onBoard: boolean, still: boolean): boolean => !fighting && (!onBoard || still);

/** KEEP-LEAN: whether a sheet loaded from this file is a fighter's (a hero's or a foe's, at either density: `art/units/`). One the fight
 *  keeps in no group is taken off the graphics card between fights once undrawn for a moment, as a past fighter's is. */
export const fighterSheetUrl = (src: string): boolean => /(^|\/)art\/units\//.test(src);
