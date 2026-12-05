// BOSS-ENTRANCE (docs/notes/boss-entrance.md): what each boss's entrance says under its name: an epithet (the line already on its intro
// card where it had one: `BOSS_TITLES`, the Calamity's, the elites' names) and a quote of its own, one short line in italics. Pure data,
// keyed by the boss's fighter id; `test/boss-entrance.test.ts` checks every boss has both, and that each quote is 60 characters or fewer.
// A quest battle's boss wears its own name and title, and speaks with the quote of the boss whose look it wears; a nemesis speaks with its
// own taunt (`nemesisLines.ts`), never one of these.

import { BOSS_TITLES } from './render/bossTitles';
import { CAL_BOSS_TITLES } from './sim/calamityBosses';

export interface BossWords {
  /** The line under the name. */
  epithet: string;
  /** What it says as it arrives: one short line. */
  quote: string;
}

/** The quotes: the army bosses, the Calamity's six, the elites, and the Eidolons in their trials. */
const QUOTES: Record<string, string> = {
  // the armies' bosses
  orcWarlord: 'Red Tusk takes the keep. Red Tusk takes everything.',
  demonLord: 'My imps are hungry, little king. Feed them.',
  hornedOgre: 'Mountains do not step aside. Neither do I.',
  forestBoss1: 'Every thorn here was planted for you.',
  forestBoss2: 'You will not hear me until I am behind you.',
  forestBoss3: 'The old grove has waited long for this spear.',
  boarKing: 'Hear the herd? That is the sound of your end.',
  devilLeader: 'Kneel, and I may let you burn quickly.',
  shamanKing: 'The dead whisper your names to me already.',
  orcChieftain: 'Raise the banner! Break their shields!',
  boneCaptain: 'Fall in, my fallen. We have new recruits.',
  alphaWolf: 'The moon is high. Run, if it pleases you.',
  gorgonQueen: 'Look at me. Go on. Just once.',
  lichKing: 'I wore a crown of gold once. Ice lasts longer.',
  minotaurChampion: 'No one leaves the maze. No one.',
  nineTails: 'A hundred lanterns, and every one a lie.',
  oniKing: 'The night parade needs a drum. Your skull will do.',
  sapphireColossus: 'The blue vein runs deep. So shall your grave.',
  forgeTitan: 'Into the furnace. All of you.',
  // the Calamity's guardians
  calBoss1: 'The ash remembers every keep that fell.',
  calBoss2: 'I grew over your fathers. I will grow over you.',
  calBoss3: 'Come, hordes! Your master calls!',
  calBoss4: 'You have climbed far. Here the mountain ends you.',
  calBoss5: 'Your last flame is mine to put out.',
  calBoss6: 'Every road ends here. Every one.',
  // the elites
  eliteGorrak: 'Hold still. This will only break a little.',
  eliteYsolde: 'Hear me howl, and know the pack is near.',
  eliteHollow: 'I swore to guard this road. I still do.',
  eliteSethra: 'Such pretty statues you will make.',
  eliteBrakka: 'The maze let me out. Now it is your turn.',
  eliteCindra: 'Mind the floor. It is about to burn.',
  eliteVexor: 'Me? Alone? Never.',
  eliteThrum: 'I was old when this road was young.',
  eliteNyssa: 'The strong rot slowest. I enjoy that.',
  eliteWarden: 'Halt. State your business. Then die.',
  eliteKuro: 'Archers first. They always look up too late.',
  eliteSilenus: 'Dance with me! Everyone falls in the end.',
  // the Eidolons, testing the keep in their trials
  nivraWyrm: 'Bear the long winter, and I am yours.',
  aurelanLion: 'Stand in the dawn and do not look away.',
  voltaraGoddess: 'Show me a spark worth keeping.',
  gormTitan: 'Lift the mountain, little keep. Try.',
  vaelkharKing: 'Kneel to the dragon, or prove you need not.',
};

/** The epithets of the bosses with no title line elsewhere: the elites (their names say who; this says what) and the Eidolons. */
const EPITHETS: Record<string, string> = {
  eliteGorrak: 'Bonebreaker of the Red Tusk',
  eliteYsolde: 'Mother of the Moonlit Pack',
  eliteHollow: 'Knight of an Outlived Oath',
  eliteSethra: 'Stonegazer of the Ruins',
  eliteBrakka: 'The Gorebound, Loosed from the Maze',
  eliteCindra: 'The Ashen, Who Burns the Floor',
  eliteVexor: 'Caller of Imps',
  eliteThrum: 'Hillbreaker, Older than the Road',
  eliteNyssa: 'Plaguebringer of the Night Parade',
  eliteWarden: 'The Iron Gate That Walks',
  eliteKuro: 'Stormcrow of the High Cloud',
  eliteSilenus: 'The Mad Piper',
  nivraWyrm: 'The Rime Wyrm, Who Tests the Keep',
  aurelanLion: 'The Lion of Dawn, Who Tests the Keep',
  voltaraGoddess: 'The Copper Goddess, Who Tests the Keep',
  gormTitan: 'The Quarry Titan, Who Tests the Keep',
  vaelkharKing: 'The Dragon King, Who Tests the Keep',
};

/** Every boss with words of its own (its fighter id). */
export const BOSS_WORD_IDS: readonly string[] = Object.keys(QUOTES);

/** A boss's words, or none for a fighter that is not a boss of the list. */
export function bossWords(id: string): BossWords | undefined {
  const quote = QUOTES[id];
  if (!quote) return undefined;
  const epithet = EPITHETS[id] ?? BOSS_TITLES[id] ?? CAL_BOSS_TITLES[id];
  return epithet ? { epithet, quote } : undefined;
}
