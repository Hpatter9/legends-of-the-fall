// The starter pick: a brand-new save (and one after Start over) offers two packs of three heroes and unlocks the pack
// taken. The packs are fixed, the same for every save (the owner's ask: "two starter packs that are always the same and
// are simple characters"): plain classic heroes a new player reads at a glance. Each is a front-liner, a striker and a
// back-liner, so either pack can hold a line, hit hard and cover itself. Pure rules: no Pixi, no DOM.

import { ALL_HEROES } from './units';
export type StarterClass = 'front' | 'striker' | 'shooter' | 'caster' | 'support';

/** What each hero is for, as the starter pick tells it. Every hero is in exactly one class. */
export const CLASS_OF: Readonly<Record<string, StarterClass>> = {
  vael: 'striker', astrax: 'caster', ilyra: 'support', orrun: 'front', nyxara: 'caster',
  knight: 'front', paladin: 'front', juggernaut: 'front', minotaur: 'front', shambler: 'front', mummy: 'front', kraken: 'front', dreadPirate: 'front', yamabushi: 'front', peasant: 'front',
  samurai: 'striker', kunoichi: 'striker', ninjaMonk: 'striker', kitsune: 'striker', karasu: 'striker', werewolf: 'striker', barbarian: 'striker', mercenary: 'striker', buccaneer: 'striker', lancer: 'striker',
  reaper: 'striker', arcBlade: 'striker', dragoon: 'striker', demonSwordsman: 'striker', illusionist: 'striker', beastmaster: 'striker', tyrant: 'striker', samuraiCommander: 'striker',
  archer: 'shooter', ranger: 'shooter', gunslinger: 'shooter', rifleBot: 'shooter', siegeBot: 'shooter', gorgon: 'shooter',
  wizard: 'caster', lightningMage: 'caster', warlock: 'caster', druid: 'caster', timeWitch: 'caster', sage: 'caster',
  cleric: 'support', priestess: 'support', wolfBard: 'support', wanderer: 'support', satyr: 'support',
  vampireLord: 'striker', hemomancer: 'caster', nightstalker: 'striker', bloodGargoyle: 'front', dhampir: 'shooter', warDrummer: 'support', geomancer: 'front', bellWarden: 'front', falconer: 'shooter',
  banneret: 'front', seraph: 'front', astralSphinx: 'striker', mirageDancer: 'striker', seaReaver: 'striker', bombardier: 'shooter', harpooner: 'shooter', plagueDoctor: 'caster', astrologer: 'caster', inquisitor: 'caster', corsairSurgeon: 'support',
};

/** The twenty coming heroes' starter classes (docs/notes/twenty-heroes.md: they wait for their battle sheets; each row moves into the table above when its hero joins `ALL_HEROES`). */
export const COMING_CLASS_OF: Readonly<Record<string, StarterClass>> = {
};

export const CLASS_NAMES: Readonly<Record<StarterClass, string>> = { front: 'Front-liner', striker: 'Striker', shooter: 'Shooter', caster: 'Caster', support: 'Support' };

/** A starter pack: its name, a line and chips for the pick screen, and its three heroes (front-liner, striker, back-liner). */
export interface StarterPack {
  id: string;
  name: string;
  line: string;
  /** Three short words for the pack's chips on the pick screen, one for each hero's weapon. */
  chips: readonly [string, string, string];
  heroes: readonly [string, string, string];
}

/** The three groups every new save is offered, in the order the pick screen shows them. KING-FIRST 4 (the owner: "3 groups of set heroes ...
 *  the three in each group to come from one family like 3 undead, 3 samurai, 3 monsters"; docs/design/king-first.md section 9): each is three
 *  plain, pullable heroes of one family, none earned by content. */
// (KING-FIRST 7, the owner's call: "Let's do Holy, Frontier and Knightly. This will give a nice variety for starting options." Three of one family
// each, simple heroes for a first run, so each family's perk works from the first fight. Knightly has no hero who fights from the back and
// Frontier none who holds the front: their banner-bearer and their beastmaster's beast stand in. Every group holds a Guardian or a Marksman
// for the Orc Warband and a Warden or a Support for the Undead Legion, the first two armies' weaknesses (`armyWeakness.ts`).)
export const FIXED_PACKS: readonly StarterPack[] = [
  { id: 'holy', name: 'The Holy', line: 'Faith under arms: a paladin at the front, an inquisitor\'s fire, a cleric to keep them standing.', chips: ['Shield', 'Fire', 'Prayer'], heroes: ['paladin', 'inquisitor', 'cleric'] },
  { id: 'frontier', name: 'The Frontier', line: 'From the edge of the map: a beastmaster and his beast, a sellsword, and a ranger\'s long bow.', chips: ['Beast', 'Blade', 'Bow'], heroes: ['beastmaster', 'mercenary', 'ranger'] },
  { id: 'knightly', name: 'The Knightly', line: 'The old oaths: a knight, a minotaur sworn to the keep, and the banner they rally to.', chips: ['Sword', 'Horns', 'Banner'], heroes: ['knight', 'minotaur', 'banneret'] },
];

/** The packs and groups offered before (the two packs until KING-FIRST 4, the Samurai, the Restless Dead and the Yokai until KING-FIRST 7): the
 *  saves that took one keep its heroes, and what asks only for starter heroes (the Eidolon chains' battles) still casts from them. */
export const FORMER_PACKS: readonly StarterPack[] = [
  { id: 'swordShield', name: 'Sword and Shield', line: 'Steel up front, a bow behind: hold the line and shoot past it.', chips: ['Shield', 'Sword', 'Bow'], heroes: ['knight', 'samurai', 'archer'] },
  { id: 'bladeSpell', name: 'Blade and Spell', line: 'Pikes to hold them, a quick blade to cut them, fire to finish them.', chips: ['Pike', 'Blade', 'Spell'], heroes: ['peasant', 'kunoichi', 'wizard'] },
  { id: 'samurai', name: 'The Samurai', line: 'Steel and discipline: a sword at the front, a shadow at the flank, a drum to drive them on.', chips: ['Katana', 'Kunai', 'Taiko'], heroes: ['samurai', 'kunoichi', 'warDrummer'] },
  { id: 'restlessDead', name: 'The Restless Dead', line: 'They do not stay down: two walls that cheat death, and a plague that spreads.', chips: ['Claws', 'Wraps', 'Plague'], heroes: ['shambler', 'mummy', 'plagueDoctor'] },
  { id: 'yokai', name: 'The Yokai', line: 'Monsters of the night parade: a mountain spirit at the front, a fox of tricks, a gaze of stone behind.', chips: ['Staff', 'Foxfire', 'Gaze'], heroes: ['yamabushi', 'kitsune', 'gorgon'] },
];
/** Every hero a save may have started with: the groups now and the packs before (what the "starter heroes only" rules mean). */
export const STARTER_HEROES: readonly string[] = [...new Set([...FIXED_PACKS, ...FORMER_PACKS].flatMap((p) => p.heroes))];

export const STARTER_PACKS = FIXED_PACKS.length;
export const PACK_SIZE = 3;

/** A starter pick: the packs on offer and the one taken (null while the save waits for it). */
export interface Starter {
  packs: string[][];
  pick: number | null;
}

/* THE DARK CHAPEL (docs/notes/dark-chapel.md; the owner's pick): a new save lights three windows of nine, one in each row, in place of taking
   a whole group. The nine are the three groups' heroes, sorted by where they stand. `FIXED_PACKS` stays what a tool or a test starts from. */

export interface ChapelRow {
  /** The row's heading: what its heroes do in a fight. */
  name: string;
  heroes: readonly string[];
}
/** The chapel's rows, from the front of the field to the back: one hero is lit in each. */
export const CHAPEL_ROWS: readonly ChapelRow[] = [
  { name: 'Holds the line', heroes: ['knight', 'paladin', 'minotaur'] },
  { name: 'Strikes', heroes: ['mercenary', 'beastmaster', 'banneret'] },
  { name: 'Stands behind', heroes: ['cleric', 'ranger', 'inquisitor'] },
];

/** A tap on a window: it is lit, and the one lit in its row goes dark; a lit window tapped goes dark. The heroes lit, a place a row. */
export function lightWindow(lit: readonly (string | null)[], hero: string): (string | null)[] {
  return CHAPEL_ROWS.map((row, i) => (row.heroes.includes(hero) ? (lit[i] === hero ? null : hero) : lit[i] ?? null));
}

/** Put three lit heroes on offer as a pack of their own, and give its index for `pickStarter`; -1 (and nothing changed) unless there is one
 *  from each row and the pick is still to make. The save's record is as it always was, so any version of the game reads it. */
export function offerLit(s: Starter | undefined, lit: readonly (string | null)[]): number {
  if (!s || s.pick !== null || lit.length !== CHAPEL_ROWS.length || !CHAPEL_ROWS.every((row, i) => row.heroes.includes(lit[i] ?? ''))) return -1;
  return s.packs.push(lit.map((k) => k!)) - 1;
}

/** The packs a new save is offered (fresh copies of the fixed packs' heroes). */
export const starterPacks = (): string[][] => FIXED_PACKS.map((p) => [...p.heroes]);

/** The fixed pack whose heroes are exactly these (a save's pack, in any order), if any: what names a pack on the page. */
export const packNamed = (heroes: readonly string[]): StarterPack | undefined =>
  FIXED_PACKS.find((p) => p.heroes.length === heroes.length && p.heroes.every((k) => heroes.includes(k)));

/** A saved starter pick made safe on load. Undefined for a save from before the pick (it keeps the old five).
 *  - A save still waiting for its pick (pick null or not a number) is offered the fixed packs, whatever it was offered before
 *    (the old seeded draw offered three).
 *  - A save that has picked keeps its record as saved, three old packs and all, when the record is sane; when it is damaged its pick
 *    still counts as made (it is moved onto the fixed packs, the pick kept in range), so a load never asks again for a pick and never
 *    swaps the heroes it has for a pack. */
export function readStarter(raw: unknown): Starter | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<Starter>;
  const made = typeof r.pick === 'number' && Number.isInteger(r.pick) && r.pick >= 0;
  if (!made) return { packs: starterPacks(), pick: null };
  const sane = (p: unknown): p is string[] => Array.isArray(p) && p.length === PACK_SIZE && new Set(p).size === PACK_SIZE && p.every((k) => typeof k === 'string' && ALL_HEROES.includes(k));
  const pick = r.pick as number;
  if (Array.isArray(r.packs) && r.packs.length > pick && r.packs.every(sane)) return { packs: r.packs.map((p) => [...p]), pick };
  return { packs: starterPacks(), pick: Math.min(pick, STARTER_PACKS - 1) };
}
