// The retune of the Crown's quests (QUESTS-3, Q4): the ruler's Royal charges, the spoils of war and Duchess's
// asks, each with a harder goal and riders, their stories, givers, needs and ids kept. The words live with
// the quests themselves (`questData/`), written for the goals here. Pure data (`../questData.ts` has the shape).

import type { Retune } from '../questData';

export const CROWN_RETUNE: Readonly<Record<string, Retune>> = {
  // ---- the ruler's Royal charges ----
  royalBanners: {
    stars: 3,
    length: 'chain',
    goal: { kind: 'clearArmy', n: 2, tier: 1 },
    text: 'Clear armies twice on Hard or harder',
  },
  royalFeast: {
    stars: 4,
    length: 'chain',
    goal: { kind: 'wavesWon', n: 30, tier: 2 },
    text: 'Win 30 waves on Elite or harder',
  },
  royalTreasury: {
    stars: 3,
    length: 'long',
    goal: { kind: 'spells', n: 100, tier: 1 },
    text: 'The king casts 100 spells in Hard or harder army runs',
  },
  royalHeir: {
    stars: 3,
    length: 'long',
    goal: { kind: 'mvp', n: 8, by: { traits: ['royal'] }, tier: 1 },
    goals: [{ kind: 'bossDown', n: 2, tier: 1, with: { traits: ['royal'] } }],
    steps: ['A Royal hero MVP of 8 wins on Hard', 'Fell 2 bosses with a Royal at the front'],
    text: 'A Royal hero is the MVP of 8 wins on Hard or harder, and fell 2 bosses there with a Royal hero on the field',
  },
  royalLastKeep: {
    stars: 5,
    length: 'short',
    goal: { kind: 'bossDown', n: 2, tier: 3, flawless: true },
    text: 'Win 2 boss waves on Legendary or harder, no hero falling',
  },

  // ---- spoils of war ----
  warlordsMap: {
    stars: 2,
    length: 'short',
    goal: { kind: 'wavesWon', n: 3, army: 'undead', stage: 8, most: 3 },
    text: 'Win wave 8 or later of the Undead Legion 3 times, with three heroes or fewer',
  },
  chieftainsTally: {
    stars: 3,
    length: 'long',
    goal: { kind: 'clearArmy', n: 2, army: 'orcs', tier: 1 },
    text: 'Clear the Orc Warband twice on Hard or harder',
  },
  lichsLetter: {
    stars: 2,
    length: 'long',
    goal: { kind: 'spells', n: 12, spells: ['resurrect'], tier: 1 },
    text: 'The king casts Resurrect 12 times in Hard or harder army runs',
  },
  gorgonsMirror: {
    stars: 3,
    length: 'short',
    goal: { kind: 'bossDown', n: 3, boss: ['gorgonQueen'], most: 2 },
    text: 'Beat the Gorgon Queen 3 times with two heroes or fewer on the field',
  },
  oniMask: {
    stars: 2,
    length: 'short',
    goal: { kind: 'wavesWon', n: 6, only: { traits: ['yokai'] }, tier: 1 },
    text: 'Win 6 waves on Hard or harder with only Yokai heroes on the field',
  },
  forgeCore: {
    stars: 4,
    length: 'long',
    goal: { kind: 'tally', n: 600000, stat: 'dealt', tier: 2 },
    within: 7,
    text: 'Your heroes deal 600,000 damage in Elite or harder army runs, within 7 days',
  },
  demonsContract: {
    stars: 2,
    length: 'long',
    goal: { kind: 'kills', n: 300, ofArmy: 'infernal' },
    text: 'Fell 300 foes of the Infernal Host, in any mode',
  },


  // ---- Duchess ----
  duchessHatEmergency: {
    stars: 2,
    length: 'short',
    goal: { kind: 'bossDown', n: 3, boss: ['orcWarlord'] },
    text: 'Beat the Orc Warlord 3 times',
  },
  duchessSecondHat: {
    stars: 3,
    length: 'chain',
    goal: { kind: 'bossDown', n: 2, boss: ['oniKing'], flawless: true },
    text: 'Beat the Oni King twice, no hero falling',
  },
  duchessMenu: {
    stars: 2,
    length: 'long',
    goal: { kind: 'clearDaily', n: 1 },
    streak: 4,
    text: 'Clear the daily challenge 4 days running',
  },
  duchessFriend: {
    stars: 2,
    length: 'long',
    goal: { kind: 'spells', n: 15, spells: ['wolves'] },
    text: 'The king casts Call the Wolves 15 times',
  },
};
