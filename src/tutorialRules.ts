// PAUSE-TIPS (docs/notes/pause-tips.md): the unlock tutorials. The owner: "more tutorial explanations. A popup that pauses the game when you
// start a wave but now you have auto merge unlocked, so it explains that kind of thing." Each feature that opens during play has a short
// explanation, shown once a save the first time it matters: at the first wave after it opens, on that wave's deploy screen for what is
// done there (Auto merge, Auto place, the trait perks, Rune Auto: the button lit while the card is up) and as its fight begins for the
// rest (the fight held until the card is closed); `WAVE_CAP` a moment and the rest the wave after. A few wait for their page instead (the
// Hero Field, the Recruit tab, the Dark Council, the War Room, the Castle, the quest board). What has been seen is kept in `Meta.tutorials`. Pure: no Pixi, no DOM; the cards are `tutorialView.ts`.

import { ULT_LEVEL } from './sim/abilities';
import { ARMIES, armyCleared, tierOpen, totalStars } from './sim/armies';
import { ARMY_WEAKNESS, RESIST_MULT, WEAK_MULT } from './sim/armyWeakness';
import { HALL, HALL_STATS, hallBonus } from './sim/hall';
import { offeredChain } from './sim/eidolonChains';
import { autoMergeOpen, autoPlaceOpen, autoRunesOpen } from './sim/featureUnlocks';
import { SKILL2_LEVEL } from './sim/heroKits';
import { levelOfKind } from './sim/levels';
import type { Meta } from './sim/meta';
import { castleUp, featureOpen } from './sim/castleGates';
import { chapelOpen } from './sim/modeUnlock';
import { FATE_MEETINGS, NEMESIS } from './sim/nemesis';
import { slotsAtStars } from './sim/spellSlots';
import { pointsEarned } from './sim/talents';
import { hornHeld, hornReady } from './sim/warHorn';
import { KEPT_RELICS } from './sim/keptRelics';
import { runPartOn } from './firstStepsRules';
import { firstRuns } from './firstHourRules';

/** The two moments of a wave a tutorial can hold: its deploy screen opening, or its fight beginning (the fight held). */
export type TutorialMoment = 'deploy' | 'fight';
/** The pages a tutorial can wait for instead, the first time each is opened. */
/** (IAP: 'shop', the Shop's first opening, only in a build that has one: the Play app) */
/** (WEEKLY-TRIAL: 'trial', the Weekly Trial's card the first time it opens) */
/** (HERO-FIELD 2: 'castle', the Castle tab, where the Hall of Heroes stands beside the keep) */
/** (TUTORIAL-REFRESH: 'quests', the quest board, opened from its bundle by the keep on the war table) */
/** (KEPT-RELICS 5: 'warCouncil', the War Council (`party.ts`), where the king's three relics are set) */
/** (FIRST-HOUR-2: 'camp', the camp's Battle tab, where the Daily is and where a run is begun: the Pause and the Daily are told there) */
export type TutorialPage = 'tavern' | 'recruit' | 'council' | 'armies' | 'shop' | 'trial' | 'castle' | 'quests' | 'warCouncil' | 'camp';
/** (DECREE-EXPLAIN: 'decreeFull', a moment in a fight: the king's Decree full for the first time. The page raises its card itself
 *  (`decreeCard.ts`, naming the ruler's own Decree); this entry keeps it once a save and lists it on the Tutorials page) */
export type TutorialEvent = 'decreeFull';

export interface Tutorial {
  id: string;
  title: string;
  /** Two to four short lines, in the game's voice. */
  lines: readonly string[];
  /** A picture from the game's own art (a served path), where one fits. */
  art?: string;
  /** A wave's deploy screen, its fight's start, or the page it waits for. */
  at: TutorialMoment | TutorialPage | TutorialEvent;
  /** What it lights on the deploy screen while its card is up (a selector), if that is on show. */
  point?: string;
  /** What opens it, read from the save. */
  open: (m: Meta) => boolean;
  /** What opens it, in words (the Tutorials page). */
  when: string;
  /** Newer than its unlock: a save that already had the feature open before the tutorials still sees it once. */
  newer?: boolean;
  /** IAP: only in a build with a Shop (left off the Tutorials page elsewhere). */
  shopOnly?: boolean;
  /** OWNER-LIST B: one of the Nemesis War's (`NEMESIS`): neither told nor listed while the War is off. */
  war?: boolean;
}

/** OWNER-LIST B: whether a tutorial is the game's now (a War's one is not while the War is off). */
export const tutorialShown = (t: Pick<Tutorial, 'war'>): boolean => !t.war || NEMESIS.on;

const owned = (m: Meta): readonly string[] => m.unlocked ?? [];
const anyLevel = (m: Meta, n: number): boolean => owned(m).some((k) => levelOfKind(m, k) >= n);
const firstArmy = (m: Meta): boolean => armyCleared(m, ARMIES[0].id);

/** Every tutorial, in the order they are told when several are due at once. */
export const TUTORIALS: readonly Tutorial[] = [
  {
    // (FIRST-HOUR-2: told at the camp, not over a fight)
    id: 'pause',
    title: 'Pause the fight',
    lines: ['In a fight, the pause button beside the speed holds it where it stands.', 'Nothing moves until you tap Resume, and a fight pauses by itself if you leave the game.'],
    art: 'ui/buttons/pause.webp',
    at: 'camp',
    open: firstArmy,
    when: 'Your first army beaten',
    newer: true,
  },
  {
    // (DECREE-EXPLAIN: the page's own card names the ruler's Decree; these lines are the general words, for the Tutorials page)
    id: 'decree',
    title: 'Your king\'s Decree',
    lines: [
      'The crown in the spell fan is your king\'s Decree: one great call a fight, with no aim, on every foe or every hero.',
      'It fills from the mana that will not fit in the bar, from the mana your spells spend, and slowly by itself.',
      'When the crown glows gold, tap it. Hold it any time to read what your Decree does.',
      'Best saved for a boss, or for a wave about to break you.',
    ],
    art: 'ui/ic-crown.png',
    at: 'decreeFull',
    open: () => true,
    when: 'Your Decree full for the first time in a fight',
    newer: true,
  },
  {
    id: 'autoMerge',
    title: 'Auto merge unlocked',
    lines: [
      'When a pair is ready, Auto merge shows over the bench: tap it to merge every pair at once.',
      'A hero ready to merge wears a rising star: tap it and it joins its twin.',
      'Two heroes of the same kind and grade make one of the next grade, up to grade four.',
    ],
    art: 'ui/buttons/auto-merge.webp',
    at: 'deploy',
    point: '#mergeAll',
    open: autoMergeOpen,
    when: 'The second army beaten',
  },
  {
    id: 'traitPerks',
    title: 'Trait perks',
    lines: ['Heroes who share a trait fight better together.', 'Two, three and four of a trait on the board each open a stronger tier.', 'Tap a trait chip above the bench to read its perks.'],
    art: 'ui/buttons/formations.webp',
    at: 'deploy',
    point: '#traits',
    open: firstArmy,
    when: 'Your first army beaten',
    newer: true,
  },
  {
    id: 'spellSlots',
    title: 'A second spell slot',
    // (TUTORIAL-REFRESH: no Spell switch since KING-FIRST 6: every spell is cast by hand, from the spell button low on the right)
    lines: ['Army stars open more of your king\'s spell slots: four in all.', 'Each slot holds a spell for the fan of the spell button, low on the right. Your spells are cast by your hand alone.'],
    art: 'ui/buttons/spells.webp',
    at: 'fight',
    // (CASTLE-GATES: and the Mage Tower standing)
    open: (m) => featureOpen(m, 'spells') && slotsAtStars(totalStars(m)) >= 2,
    when: '3 army stars',
  },
  {
    // (FIRST-HOUR-2: told at the camp, beside the Daily's own button; the guided camp tour's "The Daily" says it already, so it is told only
    //  to a save whose tour did not)
    id: 'daily',
    title: 'The daily battle',
    lines: ['Each day the camp has a battle of ten waves that ends with the boss of the day.', 'Every player meets the same day. It is the Daily button on this tab.'],
    art: 'ui/buttons/daily.webp',
    at: 'camp',
    open: (m) => firstArmy(m) && !m.firstSteps?.done.includes('campDaily'),
    when: 'Your first army beaten',
  },
  {
    id: 'eidolons',
    title: 'The Eidolons',
    lines: ['The Summoner\'s plaque in the Recruit tab\'s Sanctum has a pact for you.', 'Finish its chain of tasks and an Eidolon is bound to you: a great being your War Horn can call into a fight.'],
    art: 'ui/buttons/tab-recruit.webp',
    at: 'fight',
    open: (m) => !!offeredChain(m),
    when: 'Your first army beaten',
  },
  {
    id: 'castle',
    title: 'The Castle opens',
    lines: ['The Castle tab is open: tap + on the map to raise buildings that strengthen every run, and tap a building to upgrade it.', 'A build takes real time and goes on while the game is closed; the builders do one at a time.'],
    art: 'ui/buttons/tab-castle.webp',
    // (FIRST-HOUR-3: told on the camp, never on a deploy screen or over a fight)
    at: 'camp',
    // (CASTLE-GATES: the Castle opens after the first battle)
    open: (m) => castleUp(m),
    when: 'The guided first run over',
  },
  {
    // (FIRST-HOUR-2: the first rune is told by a card on the deploy screen after it drops, saying what a rune does; the old speech bubble
    //  said only how to drag it, two waves late. `Meta.runeMet` is set by the page as a rune first floats over the bar)
    id: 'runeFirst',
    title: 'A rune',
    lines: [
      'A rune floats over the bar: a foe dropped it. Drag it onto a hero to set it.',
      'Each colour gives that hero a power: ember burns, gale hastens, wellspring mends.',
      'Drag two runes of a level together to make a stronger one.',
    ],
    art: 'ui/rune-bench/rune-auto.webp',
    at: 'deploy',
    point: '#runeBand',
    open: (m) => !!m.runeMet,
    when: 'Your first rune',
    newer: true,
  },
  {
    id: 'autoRunes',
    title: 'Rune Auto unlocked',
    lines: ['Auto now sets the runes floating above the panel into your heroes as it places them, the best for each.', 'Drag a rune by hand whenever you would rather choose.'],
    art: 'ui/rune-bench/rune-auto.webp',
    at: 'deploy',
    point: '#auto',
    open: autoRunesOpen,
    when: '6 army stars',
  },
  {
    id: 'nemesis',
    war: true,
    title: 'The Nemesis War',
    lines: ['The foe remembers you now. A captain who beats your heroes, or escapes them, earns a name and climbs the Dark Council.', 'Meet them again and they will be stronger, and they will know you.'],
    art: 'ui/buttons/council.webp',
    at: 'fight',
    open: (m) => !!m.war,
    when: 'The second army beaten',
  },
  {
    id: 'chapel',
    title: 'The Chapel',
    // (TUTORIAL-REFRESH: the King page is open from the start since KING-FIRST 4; the Chapel keeps its rooms, for the fallen)
    lines: ['The Chapel can be raised in the Castle now: tap a glowing + on the map.', 'Its rooms watch over your fallen: Vigil chooses how a hero rises on a life, and Last Rites lifts the first to fall in a wave.'],
    art: 'ui/buttons/g-cross.webp',
    at: 'fight',
    open: chapelOpen,
    when: '10 army stars',
  },
  {
    id: 'talents',
    title: 'Talent points',
    lines: ['A hero earns a talent point every few levels.', 'Tap a hero here on the Hero Field and spend its points on its Progression page, to change how it fights.'],
    art: 'ui/buttons/upgrades.webp',
    // (FIRST-HOUR-2: told on the Hero Field, where the points are spent, not over a fight)
    at: 'tavern',
    open: (m) => owned(m).some((k) => pointsEarned(m, k) > 0),
    when: 'A hero at level 3',
  },
  {
    id: 'secondSkill',
    title: 'A second skill',
    lines: ['A hero at level 10 opens a second skill, and at level 20 a third.', 'They cast on their own in the fight; their levels grow the more they are used.'],
    art: 'ui/buttons/sword.webp',
    at: 'fight',
    open: (m) => anyLevel(m, SKILL2_LEVEL),
    when: 'A hero at level 10',
  },
  {
    id: 'duels',
    war: true,
    title: 'Duels',
    lines: ['A nemesis you have met twice may call one of your heroes out.', 'Accept and the two fight alone in a ring for a minute: win and the nemesis falls for good and its wave breaks; lose and it fights the wave stronger.'],
    art: 'ui/buttons/sword.webp',
    at: 'fight',
    open: (m) => !!m.war?.members.some((n) => n.met >= FATE_MEETINGS),
    when: 'A nemesis met twice',
  },
  {
    id: 'warHorn',
    title: 'The War Horn',
    // (HORN-QUIET: told the first fight it shows: it appears only when full, so the card waits for that)
    lines: [
      'The War Horn is full: it has risen low on the left of the fight. It shows only when it can be blown.',
      'Tap it: the fight holds and your Eidolons float out round it; tap one to call it, or tap away to keep the horn. Choose who answers it in the Pact Gallery.',
    ],
    art: 'ui/buttons/horn-lit.webp',
    at: 'fight',
    open: (m) => hornHeld(m) && hornReady(m),
    when: 'The War Horn full in a fight',
  },
  {
    // (TUTORIAL-REFRESH: each Eidolon's mark on the fight, 0.694's riders, and the Blinded ailment; `newer`, so a save that already holds
    //  the horn is told once)
    id: 'eidolonMarks',
    title: 'Each Eidolon\'s mark',
    lines: [
      'Each Eidolon leaves its own mark: Askel\'s foes burn and weaken, Nivra freezes, Voltara stuns then slows, Gorm shields your heroes.',
      'Aurelan heals your heroes and blinds the foe: a Blinded foe misses every blow while it lasts.',
      'Vaelkhar\'s strike falls hardest of all.',
    ],
    art: 'ui/buttons/horn-lit.webp',
    at: 'fight',
    open: hornHeld,
    when: 'Your first Eidolon bound',
    newer: true,
  },
  {
    id: 'ultimates',
    title: 'Ultimates',
    lines: ['A hero at level 30 has its ultimate.', 'A gold ring fills round its portrait; when it flares and pulses ULT, tap it to fire, or let Auto, bottom left above the tactic, fire them for you.'],
    art: 'ui/buttons/ultimate.webp',
    at: 'fight',
    open: (m) => anyLevel(m, ULT_LEVEL),
    when: 'A hero at level 30',
  },
  {
    id: 'autoPlace',
    title: 'Auto place unlocked',
    lines: ['Tap Auto to set your heroes out in one go.', 'They stand in the formation you picked; move any of them by hand after.'],
    art: 'ui/buttons/auto-place.webp',
    at: 'deploy',
    point: '#auto',
    open: autoPlaceOpen,
    when: 'The fourth army beaten',
  },
  // (the pages' own: the first time each is opened)
  {
    id: 'tavern',
    title: 'The Hero Field',
    // (the id is the old tavern's, kept: saves record it)
    lines: [
      'Your heroes stand on this plain in rows: drag to look along them, pinch to look closer.',
      'Tap a hero for its sheet, to upgrade it and spend its talents; a gold chevron means an upgrade is ready.',
      'The shadowed crowd behind them are heroes still to unlock: tap it to learn how.',
    ],
    art: 'ui/buttons/tab-heroes.webp',
    at: 'tavern',
    open: () => true,
    when: 'The Heroes tab first opened',
  },
  {
    // (TUTORIAL-REFRESH, QUEST-BOARD: told the first time the board opens; `newer`, so a save from before sees it once)
    id: 'quests',
    title: 'The quest board',
    lines: [
      'Six papers are nailed up here, all under way at once.',
      'A paper counts only once it has been read: tap a sealed one to break its seal.',
      'Done, a paper is stamped Complete: tap it to claim the reward and it is torn down. Its place fills the next time you come to the board.',
    ],
    art: 'ui/buttons/quest-board.webp',
    at: 'quests',
    open: () => true,
    when: 'The quest board first opened',
    newer: true,
  },
  {
    // (FIRST-HOUR-2 A: the War Council's pick is the band a run hires from, not a party that starts on the field: the owner, "i like having
    //  to hire heroes and merge, not always having everyone out there is a choice". Told the first time the War Council opens.)
    id: 'warband',
    title: 'Your warband',
    lines: [
      'Choose the heroes you can hire in this run. None of them starts on the field.',
      'In battle, gold hires them one at a time from this band; two of a kind and grade merge into a stronger one.',
    ],
    art: 'ui/buttons/hire.webp',
    at: 'warCouncil',
    open: () => true,
    when: 'The War Council opened',
    newer: true,
  },
  {
    // (KEPT-RELICS 5: the king's relics, told the first War Council after the guided first run; `newer`, so a save from before sees it once.
    // CASTLE-GATES: once the Reliquary stands, and its words point there, not to a Castle that may be shut)
    id: 'relics',
    title: 'Relics',
    lines: [
      'The king carries three relics into every battle, for the whole party: they are set in the three sockets here, or in the Reliquary.',
      'More relics are won from chests, army stars, first clears and the Relic Altar; their shards rank a relic up, I to V.',
      'Tap Relics here to open the Reliquary: every relic, its story and what its next rank gives.',
    ],
    art: 'relics/phoenix.webp',
    at: 'warCouncil',
    open: (m) => KEPT_RELICS.on && featureOpen(m, 'relics') && !runPartOn(m.firstSteps),
    when: 'The War Council opened once the Reliquary stands',
    newer: true,
  },
  {
    id: 'summoning',
    title: 'Summoning',
    lines: ['Summoning stones call heroes: each stone gives a shard of one.', 'Enough shards and a new hero joins you, or one you have ranks up.', 'Stones come from chests, quests and army stars.'],
    art: 'ui/buttons/stones.webp',
    at: 'recruit',
    open: () => true,
    when: 'The Recruit tab first opened',
  },
  {
    id: 'council',
    war: true,
    title: 'The Dark Council',
    lines: ['Every nemesis you have made sits on the Council, under its warchief.', 'Between your runs they scheme, rise and fall. Tap one to read what it remembers of you.'],
    art: 'ui/buttons/council.webp',
    at: 'council',
    open: (m) => !!m.war,
    when: 'The Council first opened',
  },
  {
    id: 'hunts',
    war: true,
    title: 'Hunts',
    lines: ['Two War Trophies buy a hunt: mark a nemesis on the Council as your quarry.', 'It waits in its army\'s next run. Slay it for a bounty; meet it and let it live, and the hunt fails.'],
    art: 'ui/buttons/trophies.webp',
    at: 'council',
    open: (m) => !!m.war && (m.war.trophies ?? 0) >= 2,
    when: 'Two War Trophies',
  },
  {
    id: 'spare',
    war: true,
    title: 'Spare or slay',
    lines: ['A beaten nemesis may kneel before you.', 'Slay it and it falls for good. Spare it and it serves as your Informant for five runs, telling the secrets of its old masters.'],
    art: 'ui/buttons/council.webp',
    at: 'council',
    open: (m) => !!m.war?.kneel,
    when: 'A nemesis kneels',
  },
  {
    id: 'tiers',
    title: 'Harder tiers',
    lines: ['Three stars on an army open its Hard tier; more stars open Elite, Legendary and Mythic.', 'Each tier is for stronger heroes, and pays better.'],
    art: 'ui/buttons/armies.webp',
    at: 'armies',
    open: (m) => ARMIES.some((a) => tierOpen(m, a, 1)),
    when: 'Three stars on an army',
  },
  {
    // (HALL-OF-HEROES, docs/notes/hall-of-heroes.md: told the first time the Hall lends anything, a hero owned at rank 1; since HERO-FIELD 2
    //  the Hall is a building beside the keep, so it is told on the Castle tab)
    id: 'hall',
    title: 'The Hall of Heroes',
    lines: [
      'The Hall of Heroes stands beside your keep, east of it. Tap it to see what it lends.',
      'Every hero you own lends all your heroes a little strength for each rank it has: Guardians health, Blades attack, Assassins crit, Casters skill charge.',
      'Own every hero of a trait to complete its set, for a title and a reward.',
      'A hero who sits out three army runs comes back Rested, with half again the XP.',
    ],
    art: 'ui/buttons/all-heroes.webp',
    at: 'castle',
    open: (m) => HALL.on && featureOpen(m, 'heroes') && HALL_STATS.some((s) => hallBonus(m)[s] > 0),
    when: 'A hero ranks up, the Castle open',
    newer: true,
  },
  {
    // (ARMY-WEAKNESS, docs/notes/army-weakness.md: told the first time the War Room shows an army's weaknesses; `newer`, so a save from
    //  before sees it once)
    id: 'armyWeakness',
    title: 'Weaknesses',
    lines: [
      'Every army is weak to some classes of hero and resists others: tap its camp on the war table and see "Weak to" and "Resists".',
      `Its foes take ${Math.round((WEAK_MULT - 1) * 100)}% more harm from a hero it is weak to, and ${Math.round((1 - RESIST_MULT) * 100)}% less from one it resists.`,
      'On the deploy screen, ▲ marks a hero that hits a weakness and ▼ one that is resisted.',
    ],
    art: 'ui/buttons/armies.webp',
    at: 'armies',
    point: '.asMatch',
    open: () => ARMY_WEAKNESS.on,
    when: 'The War Room opens',
    newer: true,
  },
  {
    // (WEEKLY-TRIAL, docs/notes/weekly-trial.md: told the first time the Trial's card opens; `newer`, so a save from before sees it once)
    id: 'weeklyTrial',
    title: 'The Weekly Trial',
    lines: [
      'A new trial every Monday: seven waves against one army, under rules that change each week.',
      'One try a day, and your best of the week counts. Rewards at 3, 5 and all 7 waves, paid once a week.',
      'Each week favours some classes and may bar others: a reason to build a second team.',
    ],
    art: 'ui/buttons/trial.webp',
    at: 'trial',
    open: () => true,
    when: 'The Weekly Trial opened',
    newer: true,
  },
  {
    // (IAP, docs/notes/iap.md: told the first time the Shop opens; a build without a Shop never opens it, and the Tutorials page leaves it
    //  out there, `shopOnly`)
    id: 'shop',
    title: 'The Shop',
    lines: ['Stones, crowns and bundles can be bought here; everything in the game can still be earned by playing.', 'Every item has fixed contents. The chance of each summon is on the Odds button in the Summoning Sanctum.', 'A purchase on another phone or after a fresh start comes back with Restore purchases.'],
    art: 'ui/buttons/coin.webp',
    at: 'shop',
    open: () => true,
    when: 'The Shop opened',
    newer: true,
    shopOnly: true,
  },
];

export type TutorialId = string;

/** At most this many tutorials hold one moment of a wave (its deploy, its fight's start); the rest wait for the next wave. */
export const WAVE_CAP = 2;

export const tutorialOf = (id: TutorialId): Tutorial | undefined => TUTORIALS.find((t) => t.id === id);
export const tutorialSeen = (m: Meta, id: TutorialId): boolean => !!m.tutorials?.includes(id);

/** The tutorials due at a moment of a wave (its deploy screen, or its fight's start), in order (open, unseen), at most `WAVE_CAP`. */
export function dueAt(m: Meta, moment: TutorialMoment): TutorialId[] {
  return TUTORIALS.filter((t) => t.at === moment && tutorialShown(t) && !tutorialSeen(m, t.id) && t.open(m))
    .slice(0, WAVE_CAP)
    .map((t) => t.id);
}

/** FIRST-HOUR-2: the tutorials told as a deploy screen opens: its own, and in a save's first runs those meant for the fight's start too
 *  (no card stops a fight for them there), at most `WAVE_CAP`. */
export function dueAtDeploy(m: Meta): TutorialId[] {
  const own = dueAt(m, 'deploy');
  if (!firstRuns(m)) return own;
  return [...own, ...dueAt(m, 'fight')].slice(0, WAVE_CAP);
}

/** FIRST-HOUR-2: the tutorials that hold a fight's start: none in a save's first runs (they are told on the deploy screen). */
export function dueAtFight(m: Meta): TutorialId[] {
  return firstRuns(m) ? [] : dueAt(m, 'fight');
}

/** The tutorials due as a page opens (open, unseen), in order. */
export function dueOnPage(m: Meta, page: TutorialPage): TutorialId[] {
  return TUTORIALS.filter((t) => t.at === page && tutorialShown(t) && !tutorialSeen(m, t.id) && t.open(m)).map((t) => t.id);
}

export function markTutorialSeen(m: Meta, id: TutorialId): void {
  if (!tutorialSeen(m, id)) m.tutorials = [...(m.tutorials ?? []), id];
}

/** "Show tips again": every tutorial unseen, to be told afresh as its moment comes. */
export function resetTutorials(m: Meta): void {
  m.tutorials = [];
}

/** A save's first load with the tutorials (it has no `Meta.tutorials`): a veteran is not flooded. Everything it already has open is
 *  marked seen, except the tutorials newer than their unlock (`newer`: the pause, the trait perks). A new save (no army beaten, no star
 *  won, no stone pulled) has nothing marked, so it meets every tutorial in its turn. Returns whether anything changed (to save). */
export function settleTutorials(m: Meta): boolean {
  if (Array.isArray(m.tutorials)) return false;
  const fresh = totalStars(m) === 0 && !(m.pulls > 0) && !ARMIES.some((a) => armyCleared(m, a.id));
  m.tutorials = fresh ? [] : TUTORIALS.filter((t) => !t.newer && t.open(m)).map((t) => t.id);
  return true;
}
