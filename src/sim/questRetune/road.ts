// The retune of the passersby's and the patrons' quests (QUESTS-3, Q4): harder goals and riders, the same stories, givers, needs and ids.
// The words live with the quests themselves (`questData/`), written for the goals here; the pay comes from the stars and length. Pure data.

import type { Retune } from '../questData';

export const ROAD_RETUNE: Readonly<Record<string, Retune>> = {
  // ---- the pedlar ----
  freshBread: {
    stars: 1,
    length: 'short',
    goal: { kind: 'clearDaily', n: 1 },
    text: 'Clear a daily challenge',
  },
  pedlarsPans: {
    stars: 2,
    length: 'long',
    goal: { kind: 'kills', n: 200, ofArmy: 'orcs' },
    text: 'Fell 200 foes of the Orc Warband, in any mode',
  },
  clockworkSnuffbox: {
    stars: 3,
    length: 'long',
    goal: { kind: 'spells', n: 40, tier: 1 },
    text: 'The king casts 40 spells in army fights on Hard or harder',
  },
  bulkDiscount: {
    stars: 2,
    length: 'long',
    goal: { kind: 'clearDaily', n: 1 },
    streak: 4,
    text: "Clear the day's challenge, 4 days running",
  },
  loadedDice: {
    stars: 2,
    length: 'long',
    goal: { kind: 'mvp', n: 8, by: { traits: ['trickster'] } },
    text: 'A Trickster hero is the MVP of 8 wins',
  },

  // ---- the pilgrim ----
  pilgrimsRoad: {
    stars: 2,
    length: 'chain',
    goal: { kind: 'wavesWon', n: 10, army: 'wildwood', with: { heroes: ['cleric', 'wanderer', 'druid', 'priestess'] } },
    text: 'Win 10 waves of the Wildwood with a healer on the field',
  },
  shrineBell: {
    stars: 3,
    length: 'chain',
    goal: { kind: 'kills', n: 250, ofArmy: 'undead', tier: 1 },
    goals: [{ kind: 'wavesWon', n: 6, army: 'undead', noSpells: true }],
    steps: ['Fell 250 undead on Hard', 'Win 6 undead waves, no spells'],
    text: 'Fell 250 foes of the Undead Legion on Hard or harder, and win 6 of their waves with the king casting no spells',
  },
  pilgrimsLastMile: {
    stars: 4,
    length: 'chain',
    goal: { kind: 'clearArmy', n: 1, army: 'labyrinth', tier: 1, noHeart: true },
    oneRun: true,
    text: 'Clear the Labyrinth on Hard or harder in one run, the whole party never falling',
  },
  vowOfQuiet: {
    stars: 2,
    length: 'long',
    goal: { kind: 'wavesWon', n: 15, noSpells: true },
    text: 'Win 15 waves with the king casting no spells',
  },
  lanternsForTheLost: {
    stars: 3,
    length: 'long',
    goal: { kind: 'tally', n: 80000, stat: 'healed' },
    goals: [{ kind: 'wavesWon', n: 6, army: 'undead', flawless: true }],
    steps: ['Heal 80,000', 'Win 6 undead waves, no one falls'],
    text: 'Your heroes heal 80,000 across fights, and win 6 waves of the Undead Legion with no hero falling',
  },

  // ---- the royal messenger ----
  sealedOrders: {
    stars: 2,
    length: 'chain',
    goal: { kind: 'duos', n: 12 },
    text: 'Set off 12 duo combos, across fights',
  },
  unsealedOrders: {
    stars: 4,
    length: 'chain',
    goal: { kind: 'wavesWon', n: 5, ultsIn: 4, flawless: true },
    text: 'Win 5 waves with at least 4 ultimates fired in each and no hero falling',
  },
  messengersHorse: {
    stars: 4,
    length: 'long',
    goal: { kind: 'bossDown', n: 3, army: 'ogres', flawless: true, tier: 1 },
    within: 6,
    text: 'Beat 3 bosses of the Ogre Clans on Hard or harder with no hero falling, within 6 days',
  },
  dispatchForTheFront: {
    stars: 2,
    length: 'long',
    goal: { kind: 'wavesWon', n: 20, with: { traits: ['royal'] } },
    text: 'Win 20 waves with a Royal hero on the field',
  },
  hardNewsForge: {
    stars: 5,
    length: 'short',
    goal: { kind: 'clearArmy', n: 1, army: 'golems', tier: 1, flawless: true, noHeart: true },
    oneRun: true,
    text: 'Clear the Golem Forge on Hard or harder in one run, no hero falling',
  },
  theCensus: {
    stars: 3,
    length: 'long',
    goal: { kind: 'tally', n: 50000, stat: 'healed' },
    goals: [{ kind: 'tally', n: 1200, stat: 'kills' }, { kind: 'duos', n: 6 }],
    within: 5,
    steps: ['Heal 50,000', 'Fell 1,200 foes', 'Set off 6 duo combos'],
    text: 'Within 5 days: heal 50,000, fell 1,200 foes and set off 6 duo combos, across fights',
  },

  // ---- the frost-bitten hunter ----
  tracksInSnow: {
    stars: 2,
    length: 'chain',
    goal: { kind: 'kills', n: 300, ofArmy: 'beasts' },
    text: 'Fell 300 foes of the Beast Packs, in any mode',
  },
  theWhiteWolf: {
    stars: 3,
    length: 'chain',
    goal: { kind: 'bossDown', n: 3, boss: ['alphaWolf'], flawless: true },
    text: 'Beat the Alpha Werewolf 3 times with no hero falling',
  },
  colderAim: {
    stars: 2,
    length: 'long',
    goal: { kind: 'mvp', n: 10, by: { traits: ['marksman', 'gunner'] } },
    text: 'A Marksman or Gunner is the MVP of 10 wins',
  },
  snaresInTheWood: {
    stars: 3,
    length: 'short',
    goal: { kind: 'wavesWon', n: 10, army: 'wildwood', flawless: true, with: { traits: ['frontier'] } },
    oneRun: true,
    text: 'Win 10 waves of the Wildwood in one run with a Frontier hero on the field and no hero falling',
  },
  boarKingsTusk: {
    stars: 4,
    length: 'long',
    goal: { kind: 'bossDown', n: 4, boss: ['boarKing'], quick: 60 },
    within: 6,
    text: 'Beat the Boar King in 60 seconds or less, 4 times, within 6 days',
  },
  longWinterNight: {
    stars: 4,
    length: 'long',
    goal: { kind: 'wavesWon', n: 12, army: 'yokai', noSpells: true, flawless: true },
    oneRun: true,
    text: 'Win 12 waves of the Yokai Night Parade in one run, no hero falling and the king casting no spells',
  },
  lastHunt: {
    stars: 4,
    length: 'chain',
    goal: { kind: 'clearArmy', n: 2, army: 'beasts', tier: 1, noHeart: true },
    text: 'Clear the Beast Packs twice on Hard or harder, the whole party never falling',
  },

  // ---- the patrons ----
  kwameShieldPractice: {
    stars: 1,
    length: 'short',
    goal: { kind: 'tally', n: 15000, stat: 'taken', by: { heroes: ['knight'] } },
    text: 'Kwame takes 15,000 damage, across fights',
  },
  kenjiCleanCut: {
    stars: 3,
    length: 'long',
    goal: { kind: 'bossDown', n: 3, quick: 60, with: { heroes: ['samurai'] } },
    text: 'Beat 3 bosses in 60 seconds or less each, with Kenji on the field',
  },
  natsuHighCrags: {
    stars: 1,
    length: 'short',
    goal: { kind: 'mvp', n: 3, by: { heroes: ['archer'] } },
    text: 'Natsu is the MVP of 3 wins',
  },
  minhOnTheEdge: {
    stars: 1,
    length: 'short',
    goal: { kind: 'wavesWon', n: 1, lowHp: true, with: { heroes: ['peasant'] } },
    text: 'Win a wave with Minh on the field and a hero left on a quarter of their health or less',
  },
  ayameNeverSeen: {
    stars: 2,
    length: 'long',
    goal: { kind: 'tally', n: 150, stat: 'kills', by: { heroes: ['kunoichi'] }, flawless: true },
    text: 'Ayame fells 150 foes in fights where no hero falls',
  },
  raviShowMeFire: {
    stars: 1,
    length: 'short',
    goal: { kind: 'ults', n: 5, by: { heroes: ['wizard'] } },
    text: "Fire Ravi's ultimate 5 times",
  },
  selamLantern: {
    stars: 3,
    length: 'long',
    goal: { kind: 'tally', n: 80000, stat: 'healed', by: { heroes: ['cleric'] } },
    text: 'Selam heals 80,000, across fights',
  },
  itzelGreyPack: {
    stars: 3,
    length: 'long',
    goal: { kind: 'wavesWon', n: 10, army: 'wildwood', flawless: true, with: { heroes: ['beastmaster'] } },
    text: 'Win 10 waves of the Wildwood with Itzel on the field and no hero falling',
  },
  tiagoSaltBetweenUs: {
    stars: 2,
    length: 'chain',
    goal: { kind: 'wavesWon', n: 12, all: ['buccaneer', 'dreadPirate'] },
    text: 'Win 12 waves with both Tiago and Harrow on the field',
  },
  harrowWhoPaysForRum: {
    stars: 4,
    length: 'chain',
    goal: { kind: 'bossDown', n: 3, all: ['buccaneer', 'dreadPirate'], lowHp: true, flawless: true },
    text: 'Beat 3 bosses with Tiago and Harrow on the field, no hero falling and one left on a quarter of their health or less',
  },
  eirikRedAxe: {
    stars: 2,
    length: 'long',
    goal: { kind: 'tally', n: 400, stat: 'kills', by: { heroes: ['barbarian'] } },
    text: 'Eirik fells 400 foes, across fights',
  },
  zofiaSmallPrint: {
    stars: 3,
    length: 'long',
    goal: { kind: 'wavesWon', n: 10, only: { traits: ['caster', 'arcanist', 'mystic'] } },
    text: 'Win 10 waves with only spellcasters on the field (Caster, Arcanist or Mystic heroes)',
  },
  hobbUnburied: {
    stars: 2,
    length: 'long',
    goal: { kind: 'wavesWon', n: 10, only: { traits: ['undead'] } },
    text: 'Win 10 waves with only Undead heroes on the field',
  },
  maeveSixShots: {
    stars: 3,
    length: 'long',
    goal: { kind: 'wavesWon', n: 10, quick: 40, with: { heroes: ['gunslinger'] } },
    text: 'Win 10 waves in 40 seconds or less each, with Maeve on the field',
  },
  rookCalibration: {
    stars: 3,
    length: 'long',
    goal: { kind: 'ults', n: 30, by: { traits: ['machine'] } },
    goals: [{ kind: 'wavesWon', n: 6, flawless: true, with: { traits: ['machine'] } }],
    steps: ['Fire 30 machine ultimates', 'Win 6 flawless waves'],
    text: 'Your Machine heroes fire 30 ultimates across fights, and you win 6 waves with a Machine hero on the field and no hero falling',
  },
  vesperLastHour: {
    stars: 4,
    length: 'long',
    goal: { kind: 'bossDown', n: 8, tier: 1, with: { heroes: ['reaper'] } },
    within: 7,
    text: 'Beat 8 bosses on Hard or harder with Vesper on the field, within 7 days',
  },
  edmundVerdict: {
    stars: 5,
    length: 'short',
    goal: { kind: 'clearArmy', n: 1, tier: 2, flawless: true, noHeart: true, with: { heroes: ['tyrant'] } },
    oneRun: true,
    text: 'Clear any army on Elite or harder in one run with Edmund on the field, no hero falling',
  },
};
