// The retune of Gwen Tallow's quests and the notices on the board (QUESTS-3, Q4): bigger counts, riders and a few extra objectives,
// the stories, givers, needs and ids kept. The first two errands and Sir Pounce's notice stay easy, as the tutorial. A quest's own
// words are kept unless they named the old count or the pay; those are replaced here. Pure data (`../questData.ts` has the shapes).

import type { Retune } from '../questData';

export const GWEN_RETUNE: Readonly<Record<string, Retune>> = {
  // --- Gwen Tallow ---
  cartersWheels: {
    stars: 1,
    length: 'chain',
    goal: { kind: 'wavesWon', n: 3, army: 'orcs', with: { heroes: ['knight'], traits: ['guardian'] } },
    text: 'Win 3 waves of the Orc Warband with Kwame or a Guardian on the field',
  },
  roundForTheHouse: {
    stars: 1,
    length: 'short',
    goal: { kind: 'wavesWon', n: 10 },
    text: 'Win 10 waves, in any mode',
  },
  boneCollector: {
    stars: 2,
    length: 'chain',
    goal: { kind: 'kills', n: 300, family: 'skeletons' },
    text: 'Fell 300 skeletons, in any mode',
  },
  quietHands: {
    stars: 3,
    length: 'short',
    goal: { kind: 'bossDown', n: 1, army: 'undead', tier: 1, flawless: true },
    text: 'Beat the Undead Legion\'s boss on Hard or harder with no hero falling',
  },
  cartersDaughter: {
    stars: 2,
    length: 'chain',
    goal: { kind: 'wavesWon', n: 6, most: 3 },
    text: 'Win 6 waves with three heroes or fewer on the field',
  },
  wheelForTheWall: {
    stars: 3,
    length: 'chain',
    goal: { kind: 'tally', n: 100000, stat: 'taken', by: { traits: ['guardian', 'bulwark'] } },
    text: 'Your Guardians or Bulwarks take 100,000 damage, across fights',
  },
  dogsSecondCourse: {
    stars: 4,
    length: 'chain',
    goal: { kind: 'bossDown', n: 3, boss: ['lichKing'], tier: 1, flawless: true },
    text: 'Beat the Lich King 3 times on Hard or harder, no hero falling',
  },
  knockingCellar: {
    stars: 2,
    length: 'long',
    goal: { kind: 'kills', n: 80, mode: 'daily' },
    streak: 3,
    text: 'Fell 80 foes in the daily challenge, 3 days running',
  },
  lastOrders: {
    stars: 3,
    length: 'short',
    goal: { kind: 'wavesWon', n: 3, quick: 25, tier: 1 },
    text: 'Win 3 waves on Hard or harder, each in 25 seconds or less',
  },
  kenjisTab: {
    stars: 2,
    length: 'long',
    goal: { kind: 'mvp', n: 10, by: { heroes: ['samurai'] }, most: 3 },
    text: 'Kenji is the MVP of 10 wins, with three heroes or fewer on the field',
  },
  brothersPatrol: {
    stars: 3,
    length: 'long',
    goal: { kind: 'wavesWon', n: 12, army: 'wildwood', flawless: true },
    text: 'Win 12 waves of the Wildwood with no hero falling',
  },
  slateBehindTheBar: {
    stars: 2,
    length: 'long',
    goal: { kind: 'tally', n: 90000, stat: 'dealt' },
    text: 'Your heroes deal 90,000 damage, across fights',
  },
  smokeTheBees: {
    stars: 3,
    length: 'long',
    goal: { kind: 'spells', n: 40, spells: ['meteor', 'starfall', 'poison'] },
    goals: [{ kind: 'kills', n: 120, ofArmy: 'beasts' }],
    steps: ['Cast fire and fog 40 times', 'Fell 120 Beast Packs foes'],
    text: 'Cast Meteor, Meteor Shower or Poison Cloud 40 times, and fell 120 foes of the Beast Packs',
  },
  longTable: {
    stars: 4,
    length: 'long',
    goal: { kind: 'teamCombo', n: 3, combo: 'holyOrder', tier: 1, flawless: true },
    oneRun: true,
    text: "Set off the Holy Order's combo 3 times in one run on Hard or harder, no hero falling",
  },
  gwensLedger: {
    stars: 4,
    length: 'long',
    goal: { kind: 'clearArmy', n: 3, tier: 1, noHeart: true },
    within: 7,
    text: 'Clear armies on Hard 3 times, the whole party never falling in any, within 7 days',
  },
  twosCompany: {
    stars: 4,
    length: 'short',
    goal: { kind: 'bossDown', n: 1, boss: ['boarKing'], most: 2, noUlts: true },
    text: 'Beat the Boar King with two heroes or fewer, no ultimate fired',
  },
  bardsWager: {
    stars: 3,
    length: 'long',
    goal: { kind: 'ults', n: 30, noSpells: true },
    within: 7,
    text: 'Fire 30 ultimates in fights where the king casts no spell, within 7 days',
  },
  theLastLight: {
    stars: 5,
    length: 'long',
    goal: { kind: 'bossDown', n: 3, tier: 2, flawless: true },
    text: 'Win 3 boss waves on Elite or harder, no hero falling',
  },

  // --- the notices ---
  lostSirPounce: {
    stars: 1,
    length: 'chain',
    goal: { kind: 'wavesWon', n: 4, army: 'beasts', with: { traits: ['beast', 'wild'] } },
    text: 'Win 4 waves of the Beast Packs with a Beast or Wild hero on the field',
  },
  foundWrongCat: {
    stars: 2,
    length: 'chain',
    goal: { kind: 'wavesWon', n: 10, spellsOnly: ['heal', 'renewal', 'cleanse', 'resurrect'] },
    text: 'Win 10 waves in which the king casts only healing spells (Heal, Renewal, Cleanse, Resurrect)',
  },
  wantedChieftain: {
    stars: 3,
    length: 'long',
    goal: { kind: 'bossDown', n: 3, boss: ['orcChieftain'], quick: 45 },
    within: 5,
    text: 'Beat the Orc Chieftain 3 times, each in under 45 seconds, within 5 days',
  },
  apprenticeWanted: {
    stars: 2,
    length: 'long',
    goal: { kind: 'tally', n: 60000, stat: 'dealt', by: { traits: ['caster', 'mystic', 'arcanist'] } },
    text: 'Your Caster, Mystic or Arcanist heroes deal 60,000 damage, across fights',
  },
  choirAuditions: {
    stars: 2,
    length: 'long',
    goal: { kind: 'mvp', n: 8, by: { traits: ['holy', 'warden', 'support'] } },
    text: 'A Holy, Warden or Support hero is the MVP of 8 wins',
  },
  knifeInTheBoard: {
    stars: 4,
    length: 'long',
    goal: { kind: 'mvp', n: 8, by: { traits: ['blade'] }, tier: 1, noSpells: true, only: { traits: ['blade'] } },
    within: 7,
    text: 'A Blade hero is the MVP of 8 wins on Hard or harder, with only Blades on the field and no spell cast, within 7 days',
  },
  backRent: {
    stars: 4,
    length: 'short',
    goal: { kind: 'bossDown', n: 2, boss: ['gorgonQueen', 'minotaurChampion'], tier: 1, flawless: true },
    text: 'Beat the Gorgon Queen or the Minotaur Champion twice on Hard or harder, no hero falling',
  },
  missingTaxman: {
    stars: 2,
    length: 'short',
    goal: { kind: 'bossDown', n: 3, army: 'ogres' },
    text: 'Beat 3 bosses of the Ogre Clans',
  },
  lostSpectacles: {
    stars: 2,
    length: 'long',
    goal: { kind: 'wavesWon', n: 10, army: 'labyrinth', stage: 12 },
    text: 'Win wave 12 or later of the Labyrinth 10 times',
  },
  scarecrowNeeded: {
    stars: 2,
    length: 'short',
    goal: { kind: 'wavesWon', n: 8, most: 2 },
    text: 'Win 8 waves with two heroes or fewer on the field',
  },
};
