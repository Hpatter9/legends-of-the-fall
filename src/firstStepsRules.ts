// FIRST-STEPS (docs/notes/first-steps.md): the guided first run and the camp's short tour. The owner: "We need a tutorial for the game.
// There isn't anything for a new player to know what to do." The unlock tutorials (`tutorialRules.ts`) explain a feature as it opens; these
// teach a new player how to play, one coach mark at a time: a spotlight on the one thing to do, a pointer, a line or two, and the step
// waits until the player has done it (hired, dragged a hero to a tile, merged, pressed Fight, cast a spell), then the next.
//
// - The run's steps, in order, from the first deploy through the second wave's fight, for the first army run a save makes; `merge` waits
//   apart and comes whenever two of a kind first stand ready in that run.
// - The camp's steps, after the first run has ended, each the first time it matters (stones to spend, achievements to claim, the Castle
//   open), one at a time; the tabs' own explanations (the tavern, the Recruit tab, the War Room) follow the tap, so nothing is said twice.
// - Skip (with a confirm) ends it; Settings › Replay the tutorial starts it again; a save from before that has played past its first run
//   never sees it (`settleFirstSteps`).
// Pure: no Pixi, no DOM. The page reads the screen into a `CoachScreen` a few times a second and tells the events (`CoachEvent`); the coach
// marks are `firstSteps.ts`.

import { ARMIES, armyCleared, totalStars } from './sim/armies';
import type { Meta } from './sim/meta';
import type { GateFeature } from './featureGate';

/** What the save keeps (`Meta.firstSteps`): the steps done, whether the first run has ended, and whether the tutorial is over (skipped,
 *  or a save from before that never needed it). */
/** (`ran`: the guided run's run has ended, won, lost or left: its steps are over, and the camp's begin. `off`: skipped, or an old save:
 *  no step shows.) */
export type FirstSteps = NonNullable<Meta['firstSteps']>;

/** Where the player is. */
export type CoachWhere = 'deploy' | 'fight' | 'home' | 'other';

/** The screen as the coach needs it, read by the page. */
export interface CoachScreen {
  where: CoachWhere;
  /** Nothing else is over the screen: no card, sheet, event, result, film or pause of the player's. A step shows only then. */
  clear: boolean;
  /** An army run is on (the guided run is the save's first army run). */
  armyRun?: boolean;
  /** The run on show is over (its last wave lost, or the army beaten). */
  runOver?: boolean;
  /** The deploy: heroes on the bench not yet placed, heroes placed, and whether Hire can be pressed (gold, room). */
  bench?: number;
  placed?: number;
  canHire?: boolean;
  /** Two heroes of a kind and grade stand ready to merge. */
  pair?: boolean;
  /** The first hero on the bench has a tile that will take it (false: one of its kind already stands, at another grade, or no tile is
   *  free: no drag can place it). */
  fits?: boolean;
  /** FIRST-STEPS 2: a hero on the bench that can neither be placed (one of its kind stands on the field at another grade) nor merged (no
   *  other of its kind and grade in the run). */
  lone?: boolean;
  /** FIRST-HOUR-2: the cards already shown over this fight (coach marks by id, the Decree's card, the tutorials), and how many it may have
   *  (`fightCardCap`: one in a save's first runs). A fight step waits for a fight with room. */
  fightCards?: readonly string[];
  fightCap?: number;
  /** The fight: how long it has run (ms), and whether a spell can be cast now (a spell aimed at a tile, affordable). */
  fightMs?: number;
  spellReady?: boolean;
  /** The home screen: which tab, whether a run waits to be continued, achievements to claim, stones held, the Castle open. */
  tab?: string;
  runOn?: boolean;
  claimable?: number;
  stones?: number;
  castleOpen?: boolean;
  /** FIRST-HOUR-3: the feature whose building the camp's call points to now ("Raise the …", `campGate`), if it shows one. */
  gateCall?: GateFeature;
  /** FIRST-HOUR-3: a new save's camp waits for the Sanctum and its first summon (`sanctumFirst`): the War Room and the Daily wait too. */
  sanctumFirst?: boolean;
  /** FIRST-WIN: today's Daily is the fight the camp points a newcomer to (`firstWinStep`). */
  dailyNext?: boolean;
  /** FIRST-HOUR-2: the features still shut (`shutFeatures`: CASTLE-GATES opens them by building); a step that needs one waits. */
  shut?: readonly GateFeature[];
}

/** What the page tells the coach. `tap` is a tap on the step's own lit thing. */
export type CoachEvent = 'hire' | 'merge' | 'fight' | 'spell' | 'skillInfo' | 'tap' | 'next';

/** What a step lights (the view finds it on the page). */
export type CoachTarget =
  | 'hire'
  | 'bench'
  | 'pair'
  | 'fight'
  | 'skill'
  | 'spell'
  | 'spellAuto'
  | 'lives'
  | 'traits'
  | 'homeBtn'
  | 'trophy'
  | 'tabHeroes'
  | 'tabRecruit'
  | 'tabCastle'
  | 'tabSpells'
  | 'gateCall'
  | 'battle'
  | 'daily'
  | 'continue'
  | 'lone';

export interface CoachStep {
  id: string;
  /** 'run': the guided run; 'camp': the camp's tour after it; 'any': whenever its moment first comes, in the guided run or long after. */
  part: 'run' | 'camp' | 'any';
  /** The mark's heading (a few words) and its line: one or two short sentences, in the game's voice. */
  title: string;
  line: string;
  target: CoachTarget;
  /** Where else a tap goes through: the board (to drop a hero, or aim a spell). */
  alsoBoard?: boolean;
  /** Due now, on this screen (beside its part and order). */
  due: (s: CoachScreen) => boolean;
  /** What does it: these events, or this state reached. A step with `next` has a Next button too. */
  doneOn?: readonly CoachEvent[];
  doneWhen?: (s: CoachScreen) => boolean;
  next?: boolean;
  /** Passed over without showing (nothing to do here: no gold for a second hire, no hero left on the bench). */
  passIf?: (s: CoachScreen) => boolean;
  /** Waits apart from the order: shown whenever due, before the next in order. */
  loose?: boolean;
  /** Holds the fight while it is up (the first spell alone). */
  pause?: boolean;
  /** FIRST-HOUR-2: the feature it teaches; the step waits, loose, for the first screen with that feature open (never a fixed wave). */
  needs?: GateFeature;
}

const deploy = (s: CoachScreen) => s.where === 'deploy';
const fight = (s: CoachScreen) => s.where === 'fight';
const home = (s: CoachScreen) => s.where === 'home';
const onBattleTab = (s: CoachScreen) => home(s) && (s.tab ?? 'battle') === 'battle';

/** Every step, in order. The run's come first; the camp's are each loose (the first time each matters). */
export const STEPS: readonly CoachStep[] = [
  // (the first deploy: hire, place, hire again, place again, Fight!)
  {
    id: 'hire',
    part: 'run',
    title: 'Hire a hero',
    line: 'Gold hires heroes from the band you chose. Tap Hire.',
    target: 'hire',
    due: (s) => deploy(s) && !!s.canHire,
    doneOn: ['hire'],
    passIf: (s) => deploy(s) && ((s.bench ?? 0) + (s.placed ?? 0) > 0 || !s.canHire),
  },
  {
    id: 'place',
    part: 'run',
    title: 'Set them on the field',
    line: 'Drag your hero up onto a lit blue tile: those are your side of the field.',
    target: 'bench',
    alsoBoard: true,
    due: (s) => deploy(s) && (s.bench ?? 0) > 0 && s.fits !== false,
    doneWhen: (s) => deploy(s) && (s.placed ?? 0) > 0,
    // (a run already under way, on a replay: heroes stand and none waits)
    passIf: (s) => deploy(s) && (s.bench ?? 0) === 0 && (s.placed ?? 0) > 0,
  },
  {
    id: 'hire2',
    part: 'run',
    title: 'One more',
    line: 'There is gold for a second hero. Tap Hire again.',
    target: 'hire',
    due: (s) => deploy(s) && !!s.canHire,
    doneOn: ['hire'],
    passIf: (s) => deploy(s) && !s.canHire,
  },
  {
    id: 'place2',
    part: 'run',
    title: 'Front and back',
    line: 'Drag this one onto a tile too. Fighters stand nearest the foe; shooters do best behind them.',
    target: 'bench',
    alsoBoard: true,
    due: (s) => deploy(s) && (s.bench ?? 0) > 0 && s.fits !== false,
    doneWhen: (s) => deploy(s) && (s.bench ?? 0) === 0,
    passIf: (s) => deploy(s) && ((s.bench ?? 0) === 0 || (s.fits === false && !s.pair)),
  },
  {
    id: 'fight',
    part: 'run',
    title: 'To battle',
    line: 'Press Fight! when you are ready: from here your heroes fight on their own.',
    target: 'fight',
    due: (s) => deploy(s) && (s.placed ?? 0) > 0,
    doneOn: ['fight'],
    passIf: fight,
  },
  // (the first fight: the king's spell, held for; that the spells are cast by hand; the heroes' skills)
  // (FIRST-HOUR-2: the spell's mark needs the spells open: loose, whenever a fight first has a spell ready with them open, in the guided
  //  run or any run after it; with the spells open from the start, that is the first fight, as before)
  {
    id: 'spell',
    part: 'any',
    loose: true,
    needs: 'spells',
    title: 'Your king\'s magic',
    // (KING-FIRST 4: the king chosen may carry no Heal: the line names no spell; a Basic is free, so one is always ready)
    // (TUTORIAL-REFRESH: the spell button has been low on the right since COMBAT-KING)
    line: 'The fight waits. Tap the spell button low on the right, then a spell, then a tile; a Free spell comes back in a few seconds.',
    target: 'spell',
    alsoBoard: true,
    pause: true,
    due: (s) => fight(s) && !!s.spellReady && (s.fightMs ?? 0) >= 1500,
    doneOn: ['spell'],
  },
  // (FIRST-HOUR-2: the first fight has one card, the spell's. "Spells by your hand" and the Decree's mark are gone: the spell's line says a
  //  Free spell comes back, and the Decree is told by its own card the first time it fills (`decreeCard.ts`). The heroes' skills wait for
  //  the second fight, after Again. Their ids stay done in older saves, which is harmless.)
  // (between the waves: the lives, a hire with the winnings, the traits, Fight! again)
  {
    id: 'lives',
    part: 'run',
    title: 'Ten lives',
    line: 'The run has ten lives. A fallen hero rises after five seconds for one; with none left, the fallen stay down.',
    target: 'lives',
    next: true,
    due: deploy,
  },
  {
    id: 'hire3',
    part: 'run',
    title: 'Spend the spoils',
    line: 'Each win pays gold, and the gold carries over. Hire again.',
    target: 'hire',
    due: (s) => deploy(s) && !!s.canHire,
    doneOn: ['hire'],
    passIf: (s) => deploy(s) && !s.canHire,
  },
  {
    id: 'place3',
    part: 'run',
    title: 'Into line',
    line: 'Drag the new hero onto a tile. Up to five can stand on the field.',
    target: 'bench',
    alsoBoard: true,
    due: (s) => deploy(s) && (s.bench ?? 0) > 0 && !s.pair && s.fits !== false,
    doneWhen: (s) => deploy(s) && (s.bench ?? 0) === 0,
    // (nothing to drag, the field full, or a hero no tile will take: one of its kind stands already, at another grade)
    passIf: (s) => deploy(s) && ((s.bench ?? 0) === 0 || (s.placed ?? 0) >= 5 || (s.fits === false && !s.pair)),
  },
  {
    id: 'traits',
    part: 'run',
    title: 'Traits',
    line: 'Heroes who share a trait fight better together; these chips show which are working. The first marks with ▲ a hero this army is weak to.',
    target: 'traits',
    next: true,
    due: deploy,
  },
  {
    id: 'fight2',
    part: 'run',
    title: 'Again',
    line: 'Press Fight! for the next wave.',
    target: 'fight',
    due: (s) => deploy(s) && (s.placed ?? 0) > 0,
    doneOn: ['fight'],
    passIf: fight,
  },
  {
    id: 'skills',
    part: 'run',
    title: 'Your heroes\' skills',
    line: 'Each hero casts its skills on its own, paid from the bar under its face. Tap a skill to read it.',
    target: 'skill',
    next: true,
    // (FIRST-HOUR-2: in the second fight, its one card)
    due: (s) => fight(s),
    doneOn: ['skillInfo', 'tap'],
    passIf: (s) => deploy(s),
  },
  {
    id: 'onward',
    part: 'run',
    title: 'The road ahead',
    line: 'Win every wave to beat the army; its warlord comes last. Between waves, hire, merge and move your heroes; Home keeps the run for later.',
    target: 'homeBtn',
    next: true,
    due: deploy,
  },
  // (apart from the order: the first pair ready in the run)
  {
    id: 'merge',
    part: 'run',
    title: 'Merge a pair',
    // (TUTORIAL-REFRESH: a hero ready to merge wears a rising star, and a tap merges it, as a drag does)
    line: 'Two of the same hero make one stronger. Tap the one wearing a rising star, or drag it onto its twin.',
    target: 'pair',
    alsoBoard: true,
    loose: true,
    due: (s) => deploy(s) && !!s.pair,
    doneOn: ['merge'],
  },
  // (FIRST-STEPS 2, the owner's call: the first time a hero on the bench can be neither placed nor merged, in any run, once a save)
  {
    id: 'lone',
    part: 'any',
    title: 'A lone copy',
    // (FIRST-HOUR-2: "Recycle" is not on the screen until a hero is dragged: the line says where it comes from)
    line: 'A copy merges only with one of its grade. Hire its twin to merge them, or drag it off the bench onto the Recycle spot for gold.',
    target: 'lone',
    next: true,
    loose: true,
    due: (s) => deploy(s) && !!s.lone,
    // (done by its Next, or by the copy put right: merged, recycled or placed)
    doneOn: ['merge'],
    doneWhen: (s) => deploy(s) && !s.lone,
  },
  // (the camp, after the first run: each the first time it matters, one at a time)
  {
    id: 'campContinue',
    part: 'run',
    title: 'Your run waits',
    line: 'The run is kept where you left it. Tap Continue to march on.',
    target: 'continue',
    loose: true,
    due: (s) => onBattleTab(s) && !!s.runOn,
    doneOn: ['tap'],
  },
  // (FIRST-HOUR-3, under CASTLE-GATES: the tour leads first to the Castle and the Summoning Sanctum, raised free from the camp's call, then
  //  to the achievements' stones and Recruit for the first summon; each later tab is shown as its building goes up (`needs`), so no step points at a locked tab. The
  //  Relics and the Eidolons have no tab: their building's own card says what it opens, `home.gateBuilt`.)
  {
    id: 'campCastle',
    part: 'camp',
    title: 'Raise the Rookery',
    line: 'The Castle is open, and its first building is free: the Rookery, where ravens carry your plea to heroes. Tap here to raise it.',
    target: 'gateCall',
    loose: true,
    due: (s) => onBattleTab(s) && s.gateCall === 'summoning',
    doneOn: ['tap'],
  },
  {
    id: 'campTrophy',
    part: 'camp',
    title: 'Achievements',
    line: 'Deeds done pay crowns and ravens. Tap to claim them.',
    target: 'trophy',
    loose: true,
    // (FIX-FIRST-HOUR: not on the Castle's map while the Rookery is still to raise: the mark before it sent the player there to raise it,
    //  and this one came up over the map as it arrived, dimmed the Rookery's plot and sent the player off to the trophy instead)
    due: (s) => home(s) && (s.claimable ?? 0) > 0 && !(s.tab === 'castle' && (s.shut ?? []).includes('summoning')),
    doneOn: ['tap'],
  },
  {
    id: 'campRecruit',
    part: 'camp',
    title: 'Your first raven',
    line: 'The Rookery stands. Tap it and send a raven: each carries your plea to a hero, and enough pleas bring one to you.',
    target: 'tabRecruit',
    loose: true,
    needs: 'summoning',
    due: (s) => home(s) && (s.stones ?? 0) > 0,
    doneOn: ['tap'],
  },
  {
    id: 'campHeroes',
    part: 'camp',
    title: 'Your heroes',
    // (TUTORIAL-REFRESH: the Heroes tab is the Hero Field; the roster and its Upgrade all are gone)
    line: 'The Hall of Heroes stands. Heroes keep their levels after a run: in the Heroes tab, tap one for its skills and rank.',
    target: 'tabHeroes',
    loose: true,
    needs: 'heroes',
    due: home,
    doneOn: ['tap'],
  },
  {
    id: 'campSpells',
    part: 'camp',
    title: 'Your king\'s spells',
    line: 'The Mage Tower stands. In the Spells tab, learn your king\'s spells and set them in the slots; cast them from the spell button in battle.',
    target: 'tabSpells',
    loose: true,
    needs: 'spells',
    due: home,
    doneOn: ['tap'],
  },
  {
    id: 'campBattle',
    part: 'camp',
    title: 'The War Room',
    // (TUTORIAL-REFRESH: the War Room is the war table; its quest board is the bundle by the keep)
    line: 'Choose your battle on the war table: tap an army\'s camp for its tiers and what it is weak to. The quest board waits by the keep.',
    target: 'battle',
    loose: true,
    // (FIRST-WIN: after the Daily's mark, on a day the Daily is the fight a newcomer can win)
    due: (s) => onBattleTab(s) && !s.sanctumFirst && !s.dailyNext,
    doneOn: ['tap'],
  },
  {
    id: 'campDaily',
    part: 'camp',
    title: 'The Daily',
    line: 'A new battle every day: ten waves and a boss, the same for every player. The war table\'s armies can wait while your band grows.',
    target: 'daily',
    next: true,
    loose: true,
    due: (s) => onBattleTab(s) && !s.sanctumFirst,
    doneOn: ['tap'],
  },
];

/** What answers under any mark, whatever it lights: the sound and Settings (a new player could not quiet the game in its first minute
 *  without skipping the tutorial). The mark stays where it is, and waits behind Settings while that is open. */
export const ALWAYS_OPEN = ['#mute', '#gear', '#hmGear'] as const;

/** The run's steps that must be done in order (the guided run is over when all are done, or the run ends). */
export const RUN_ORDER: readonly string[] = STEPS.filter((s) => s.part === 'run' && !s.loose).map((s) => s.id);

export const stepOf = (id: string): CoachStep | undefined => STEPS.find((s) => s.id === id);

/** The old speech-bubble tips the guided run says better; they are kept quiet once it starts (`tips.ts`). */
export const COVERED_TIPS = ['home', 'deploy', 'fight', 'mana', 'skill', 'summon', 'retry', 'crowns'] as const;

/** Whether the coach is on for this save (not skipped, not an old save). */
export const coachOn = (fs: FirstSteps | undefined): fs is FirstSteps => !!fs && !fs.off;

/** Whether the guided run's steps are still to come (not every one done, and its run not ended). */
/** FIX-FIRST-HOUR: the first rune's card ("drag it onto a hero") waits while the guided run still has marks to show: a mark dims the deploy
 *  screen and takes every touch but its own, so the rune could not be dragged until the marks were done (a wave later). `met`: the card
 *  has been told (`Meta.runeMet`); `runes`: the runes floating over the bar. */
export const runeCardWaits = (fs: FirstSteps | undefined, met: boolean, runes: number): boolean => !met && runes > 0 && runPartOn(fs);

export const runPartOn = (fs: FirstSteps | undefined): boolean => coachOn(fs) && !fs.ran && RUN_ORDER.some((id) => !fs.done.includes(id));

/** Whether a step is open to the save's tutorial now: its part's time has come and it is not done. */
function open(fs: FirstSteps, st: CoachStep, s: CoachScreen): boolean {
  if (fs.done.includes(st.id)) return false;
  // (FIRST-HOUR-2: its feature still shut: it waits)
  if (st.needs && s.shut?.includes(st.needs)) return false;
  // (whenever it first comes: the guided run, or any run after it)
  if (st.part === 'any') return true;
  if (st.part === 'run') {
    if (fs.ran) return false;
    // (the run's steps are for an army run on show; the home's "Continue" only while that run waits)
    return st.id === 'campContinue' ? home(s) && fs.done.length > 0 : !!s.armyRun && !s.runOver;
  }
  // (the camp's begin once the first run has ended, on the home screen with no run waiting)
  return !!fs.ran && home(s) && !s.runOn;
}

/** Bring the save's tutorial up to the screen: the first run's end noted, and the steps with nothing to do here passed over. Returns
 *  whether anything changed (to save). */
export function settleScreen(fs: FirstSteps | undefined, s: CoachScreen): boolean {
  if (!coachOn(fs)) return false;
  let changed = false;
  // (the guided run's run ended: its steps are over, the camp's begin)
  if (!fs.ran && fs.done.includes('fight') && (s.runOver || (home(s) && !s.runOn))) {
    fs.ran = true;
    changed = true;
  }
  if (fs.ran) return changed;
  if (!s.armyRun || s.runOver) return changed;
  for (const id of RUN_ORDER) {
    if (fs.done.includes(id)) continue;
    const st = stepOf(id)!;
    // (passed over: then the next in order is asked the same)
    if (st.passIf?.(s)) {
      fs.done.push(id);
      changed = true;
      continue;
    }
    break;
  }
  return changed;
}

/** The step to show now on this screen, or null: a loose one due first, else the next in order if it is due. Nothing while the screen
 *  is not clear. */
export function currentStep(fs: FirstSteps | undefined, s: CoachScreen): CoachStep | null {
  if (!coachOn(fs) || !s.clear) return null;
  for (const st of STEPS) if (st.loose && open(fs, st, s) && st.due(s) && roomInFight(st, s)) return st;
  if (fs.ran || !s.armyRun || s.runOver) return null;
  const id = RUN_ORDER.find((x) => !fs.done.includes(x));
  const st = id ? stepOf(id)! : null;
  return st && open(fs, st, s) && st.due(s) && roomInFight(st, s) ? st : null;
}

/** FIRST-HOUR-2: a step over a fight only while the fight has room for it: no other card shown over it yet, or itself the one shown. */
export function roomInFight(st: CoachStep, s: CoachScreen): boolean {
  if (s.where !== 'fight') return true;
  const shown = s.fightCards ?? [];
  return shown.includes(st.id) || shown.length < (s.fightCap ?? Infinity);
}

/** An event, or the screen, finishes the step on show. Returns whether it did (to save, and move on). */
export function finishStep(fs: FirstSteps | undefined, step: CoachStep, ev: CoachEvent | null, s?: CoachScreen): boolean {
  if (!coachOn(fs) || fs.done.includes(step.id)) return false;
  const by = (ev !== null && (step.doneOn?.includes(ev) || (ev === 'next' && step.next))) || (!!s && !!step.doneWhen?.(s));
  if (by) fs.done.push(step.id);
  return by;
}

/** "Skip tutorial", confirmed: no step shows again (until it is replayed). */
export function skipFirstSteps(m: Meta): void {
  m.firstSteps = { ...(m.firstSteps ?? { done: [] }), off: true };
}

/** Settings › Replay the tutorial: every step afresh, the next army run guided, then the camp. */
export function replayFirstSteps(m: Meta): void {
  m.firstSteps = { done: [] };
}

/** A save's first load with the guided run (no `Meta.firstSteps`): a new save (still at its starter pick, or with nothing done yet: no
 *  star, no army beaten, no stone pulled, no hero with XP) is guided; any other has played past its first run and never sees it. Returns
 *  whether anything changed (to save). */
export function settleFirstSteps(m: Meta): boolean {
  if (m.firstSteps) return false;
  const atPick = !!m.starter && m.starter.pick == null;
  const fresh = atPick || (totalStars(m) === 0 && !(m.pulls > 0) && !ARMIES.some((a) => armyCleared(m, a.id)) && !Object.values(m.xp ?? {}).some((x) => x > 0));
  m.firstSteps = fresh ? { done: [] } : { done: [], off: true };
  return true;
}

/** A box on the screen, in CSS pixels. */
export interface CoachBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const meets = (a: CoachBox, b: CoachBox): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Where the coach's card goes: beside the lit thing (above it, else below), else at the top or the foot of the screen, the first place
 *  that covers neither the lit thing nor any box to keep clear (the tiles a hero is dragged to); failing all, the place that covers least
 *  of them, never the lit thing if any place avoids it. The card is kept inside the screen. */
export function placeCoach(anchor: CoachBox, keep: readonly CoachBox[], size: { w: number; h: number }, view: { w: number; h: number }, gap = 14, margin = 8, top = 0): { x: number; y: number; side: 'above' | 'below' } {
  const x = Math.min(view.w - margin - size.w, Math.max(margin, anchor.x + anchor.w / 2 - size.w / 2));
  const lowest = view.h - margin - size.h;
  const highest = margin + top;
  const cands: { x: number; y: number; side: 'above' | 'below' }[] = [
    { x, y: anchor.y - gap - size.h, side: 'above' },
    { x, y: anchor.y + anchor.h + gap, side: 'below' },
    { x, y: highest, side: anchor.y > highest + size.h ? 'above' : 'below' },
    { x, y: lowest, side: anchor.y > lowest ? 'above' : 'below' },
  ];
  const inView = (c: { y: number }) => c.y >= highest && c.y <= lowest;
  const cost = (c: { x: number; y: number }) => {
    const box = { x: c.x, y: c.y, w: size.w, h: size.h };
    return meets(box, anchor) * 1000 + keep.reduce((n, k) => n + meets(box, k), 0);
  };
  const fit = cands.filter(inView);
  const clean = fit.find((c) => cost(c) === 0);
  if (clean) return clean;
  const pool = fit.length ? fit : cands.map((c) => ({ ...c, y: Math.min(lowest, Math.max(highest, c.y)) }));
  return pool.reduce((a, b) => (cost(b) < cost(a) ? b : a));
}

/** FIRST-HOUR-3: where the spell's card goes while a spell waits for its tile: low on the screen, clear of the board's middle where the
 *  player aims, and above the spell button (`button`) if the bottom would cover it. Centred across. */
export function aimPlace(size: { w: number; h: number }, view: { w: number; h: number }, avoid: CoachBox | readonly CoachBox[] | null, margin = 8, aimed: CoachBox | null = null): { x: number; y: number; side: 'above' | 'below' } {
  const x = Math.max(margin, (view.w - size.w) / 2);
  const low = view.h - margin - size.h;
  // (FIX-FIRST-HOUR: nor does it cover the fighters the ring frames (`aimed`: the foes, for a spell that strikes them, often high on the
  //  board where the card would stand): then it goes just under them, if that keeps it above the controls)
  const covers = (y: number) => !!aimed && aimed.w > 0 && aimed.h > 0 && y < aimed.y + aimed.h + margin && y + size.h > aimed.y - margin;
  // (NEXT-FIGHT, the director: while aiming, the card covers none of the fight's own controls low on the board: the spell button, its
  //  "tap a tile" line, Advance and the column over the horn. It stands at the foot of the screen, over the heroes' rows, under them all)
  const boxes = (avoid ? (Array.isArray(avoid) ? avoid : [avoid]) : []) as readonly CoachBox[];
  const floor = Math.max(0, ...boxes.filter((b) => b.w > 0 && b.h > 0 && b.y > view.h / 2).map((b) => b.y + b.h));
  if (low >= floor + margin && low >= view.h * 0.62 && !covers(low)) return { x, y: low, side: 'above' };
  // (no room under them: the top of the screen, out of the board's middle third)
  if (!covers(margin) || !aimed) return { x, y: margin, side: 'above' };
  const under = aimed.y + aimed.h + margin * 2;
  const ceiling = Math.min(view.h, ...boxes.filter((b) => b.w > 0 && b.h > 0 && b.y > view.h / 2).map((b) => b.y));
  return { x, y: under + size.h + margin <= ceiling ? under : margin, side: 'above' };
}

/** FIRST-HOUR-3: on a step that waits for something done, the shut button says what does it ("Cast to go on"), in the quiet style; it
 *  is the gold "Next" only on a step a tap of it finishes. */
const GO_ON: Partial<Record<CoachTarget, string>> = {
  hire: 'Hire to go on',
  bench: 'Place a hero to go on',
  pair: 'Merge to go on',
  fight: 'Fight to go on',
  skill: 'Tap a skill to go on',
  spell: 'Cast to go on',
  trophy: 'Claim to go on',
  tabRecruit: 'Open the Rookery to go on',
  tabHeroes: 'Open Heroes to go on',
  tabSpells: 'Open Spells to go on',
  gateCall: 'Tap the call to go on',
  battle: 'Choose a battle to go on',
  continue: 'Continue to go on',
  lone: 'Merge or recycle to go on',
};
export const goOnWord = (step: CoachStep): string => (step.next ? 'Next' : GO_ON[step.target] ?? 'Do it to go on');
