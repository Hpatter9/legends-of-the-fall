// The quest battles of the heroes' own quests, Duchess's and the spoils (QUESTS-3, `docs/notes/quests-design.md` section 6): the old bosun
// kept alive for Tiago and Harrow, Edmund's last verdict, Duchess in the long barn and Duchess under the piper's glamour, the race to a vault
// and the box that ticks. Each uses a rule of `questRules.ts`. Pure data, in the shape of `../questBattleData.ts`.

import { close, say, shoot, tell, wide } from '../sceneKit';
import type { QuestBattle } from '../questBattles';
import { card, foe, giver, hero, story } from '../questBattleData';

export const HEROESNEW_BATTLES: readonly QuestBattle[] = [
  {
    id: 'unpaidCrew',
    title: 'The Unpaid Crew',
    blurb: 'Tiago and Harrow walk an old bosun out to the drowned crew he has come to pay.',
    land: 'swamp',
    like: { army: 'beasts', wave: 12 },
    ease: 0.66,
    cast: [{ heroes: ['buccaneer'] }, { heroes: ['dreadPirate'] }],
    rules: { protect: { kind: 'guestBosun', hp: 1.5 } },
    waves: [
      { foes: ['skeleton', 'spearman', 'skeleton'] },
      { foes: ['skeleton', 'boneVolley', 'spearman', 'boneVolley'] },
      { foes: ['boneCaptain', 'skeleton', 'spearman', 'boneVolley'], boss: 'final' },
    ],
    boss: { name: 'The Paymaster', title: 'Speaker for the Drowned' },
    before: () =>
      story('unpaidCrew', 'The Unpaid Crew', 'swamp', { tiago: hero('buccaneer', 236), harrow: hero('dreadPirate', 200), bosun: { role: 'unit:guestBosun', x: 270, facing: 'right', name: 'The Bosun' }, pay: foe('boneCaptain', 420, 1.3, { name: 'The Paymaster', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), weather: 'rain', caption: 'A mooring in the reeds', lines: [tell('A mooring in the reeds. The bosun has brought the purse. The crew has brought its swords.')] },
        { cam: close('harrow'), ...shoot('close', 'harrow', 'pushIn'), weather: 'rain', lines: [say('harrow', 'I led them out there. He only signed the paper. Let them come to me first.')] },
        { cam: close(['tiago', 'bosun']), ...shoot('two', undefined, 'still'), weather: 'rain', lines: [say('tiago', 'They will not listen until they are tired. Get him to the end of the reeds, alive.')] },
        { cam: wide(420, 205), ...shoot('low', 'pay', 'pushIn', 'smash'), weather: 'rain', acts: [{ who: 'pay', enter: 420, from: 'right' }], cue: 'slam', title: card('The Paymaster', 'Speaker for the Drowned'), lines: [say('pay', 'Eleven years. We kept count. *Where is he?*', 'shout')] },
      ]),
    after: () =>
      story('unpaidCrewAfter', 'The Unpaid Crew', 'swamp', { tiago: hero('buccaneer', 250), harrow: hero('dreadPirate', 216), bosun: { role: 'unit:guestBosun', x: 280, facing: 'left', name: 'The Bosun' } }, [
        { cam: close('tiago'), ...shoot('close', 'tiago', 'pushIn'), lines: [say('tiago', 'He is calling the names. Listen. He knows them all.')] },
        { cam: wide(280, 205), ...shoot('wide', undefined, 'pullOut', 'dissolve'), hold: 1.3, lines: [tell('One by one they take their coin and lie down in the reeds, and the fog closes over them.')] },
      ]),
  },
  {
    id: 'finalVerdict',
    title: 'The Final Verdict',
    blurb: 'Edmund stands trial before the dead court of his own kingdom, and his banner must not fall.',
    land: 'ruins',
    like: { army: 'yokai', wave: 12 },
    ease: 0.6,
    cast: [{ heroes: ['tyrant'] }],
    rules: { protect: { kind: 'standard', hp: 4 }, hasten: 0.1 },
    waves: [
      { foes: ['skeleton', 'spearman', 'skeleton', 'boneVolley'] },
      { foes: ['yokaiMonk', 'yokaiFox', 'yokaiWitch', 'yokaiCrow'] },
      { foes: ['mazeGorgon2', 'mazeMino2', 'mazeMino1', 'mazeGorgon1'] },
      { foes: ['lichKing', 'skeleton', 'spearman', 'boneVolley', 'skeleton'], boss: 'final' },
    ],
    boss: { name: 'The Last Magistrate', title: 'Judge of a Kingdom That Is Gone' },
    before: () =>
      story('finalVerdict', 'The Final Verdict', 'ruins', { edmund: hero('tyrant', 230), judge: foe('lichKing', 430, 1.3, { name: 'The Last Magistrate', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), fx: ['fadeIn', 'darken'], caption: 'The court of a kingdom that is gone', lines: [tell('Edmund has planted his banner in the ruined hall. Row upon row, the dead have come to hear him.')] },
        { cam: close('edmund'), ...shoot('close', 'edmund', 'pushIn'), fx: ['darken'], lines: [say('edmund', 'I have answered for what I did to each of you. I am here to answer for why.')] },
        { cam: wide(430, 205), ...shoot('low', 'judge', 'pushIn', 'smash'), acts: [{ who: 'judge', enter: 430, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Last Magistrate', 'Judge of a Kingdom That Is Gone'), lines: [say('judge', 'If the banner falls, you are ours, *Majesty*. That was your law. You wrote it.', 'shout')] },
        { cam: close('edmund'), ...shoot('close', 'edmund', 'snapZoom'), fx: ['darken'], lines: [say('edmund', 'I did. I will be held to it.')] },
      ]),
    after: () =>
      story('finalVerdictAfter', 'The Final Verdict', 'ruins', { edmund: hero('tyrant', 250) }, [
        { cam: close('edmund'), ...shoot('close', 'edmund', 'pushIn'), lines: [say('edmund', 'Guilty, on every charge. And free to mend it. I did not know that a court could do both.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), rays: true, hold: 1.3, lines: [tell('The dead file out of the hall. The banner is still standing, and the old man is on his knees.')] },
      ]),
  },
  {
    id: 'hayInspection',
    title: 'The Long Barn',
    blurb: 'Minh stands with Duchess in the door of the long barn while three waves of orcs come to burn the winter hay.',
    land: 'plains',
    like: { army: 'orcs', wave: 9 },
    ease: 1.15,
    cast: [{ heroes: ['peasant'] }],
    rules: { protect: { kind: 'duchess', hp: 1.5 } },
    waves: [
      { foes: ['orcGrunt', 'orcGrunt', 'orcArcher'] },
      { foes: ['orcGrunt', 'orcBrute', 'orcArcher', 'orcGrunt'] },
      { foes: ['orcBrute', 'orcGrunt', 'orcArcher', 'orcBrute'] },
    ],
    before: () =>
      story('hayInspection', 'The Long Barn', 'plains', { minh: hero('peasant', 236), duchess: { role: 'duchess', x: 280, facing: 'right' }, orc: foe('orcBrute', 430, 1.2, { hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), rays: true, caption: 'The long barn', lines: [tell('The winter hay is stacked to the rafters. Behind it, the kids are crying for their mothers.')] },
        { cam: close('duchess', 2), ...shoot('low', 'duchess', 'pushIn'), lines: [say('duchess', 'Mehh.')] },
        { cam: close('minh'), ...shoot('close', 'minh', 'pushIn'), lines: [say('minh', "She won't leave them. So I'm not leaving her. We grew that hay. They can't have it.")] },
        { cam: wide(430, 205), ...shoot('wide', 'orc', 'still', 'smash'), acts: [{ who: 'orc', enter: 430, from: 'right' }], cue: 'steps', lines: [tell('Torches cross the river. The orcs have come to see that nothing here lives until spring.')] },
      ]),
    after: () =>
      story('hayInspectionAfter', 'The Long Barn', 'plains', { minh: hero('peasant', 250), duchess: { role: 'duchess', x: 292, facing: 'left' } }, [
        { cam: close('duchess', 2), ...shoot('medium', 'duchess'), lines: [say('duchess', 'Mehh.')] },
        { cam: close('minh'), ...shoot('close', 'minh', 'pushIn'), lines: [say('minh', "It's all right, girl. It's over. Let me see that burn.")] },
      ]),
  },
  {
    id: 'goatNotForSale',
    title: "The Piper's Orchard",
    blurb: "The satyrs' pipes have drawn Duchess away and given her a satyr's shape. Fell the pipers, and spare her.",
    land: 'autumn',
    like: { army: 'wildwood', wave: 12 },
    ease: 3.4,
    cast: [{ heroes: ['knight', 'peasant'] }, { heroes: ['archer', 'ranger'] }],
    rules: { spare: 'satyr3' },
    waves: [
      { foes: ['satyr1', 'satyr2', 'groveSatyr1'] },
      { foes: ['groveSatyr2', 'satyr1', 'satyr2', 'groveSatyr1'] },
      { foes: ['satyr3', 'forestBoss1', 'satyr1', 'satyr2'], boss: 'final' },
    ],
    boss: { name: 'The Piper', title: 'Master of the Sweet Orchard' },
    before: (c) =>
      story('goatNotForSale', "The Piper's Orchard", 'autumn', { a: hero(c[0] ?? 'knight', 236), b: hero(c[1] ?? 'archer', 198), duchess: { role: 'duchess', x: 400, facing: 'left' }, baron: foe('forestBoss1', 430, 1.3, { name: 'The Piper', hidden: true }) }, [
        { cam: wide(310, 205), ...shoot('wide', undefined, 'pan'), rays: true, caption: 'The sweet orchard', lines: [tell('Satyrs dance under the apple trees. One of them wears a small iron bell that every child in the keep knows.')] },
        { cam: close('duchess', 2), ...shoot('low', 'duchess', 'pushIn'), lines: [say('duchess', 'Mehh.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'That is Duchess under the glamour. Watch for the bell. Do not touch her.')] },
        { cam: wide(430, 205), ...shoot('low', 'baron', 'pushIn', 'smash'), acts: [{ who: 'baron', enter: 430, from: 'right' }], cue: 'boom', title: card('The Piper', 'Master of the Sweet Orchard'), lines: [say('baron', 'She heard me and she came. They *all* come. Put down your weapons, and listen.', 'shout')] },
      ]),
    after: (c) =>
      story('goatNotForSaleAfter', "The Piper's Orchard", 'autumn', { a: hero(c[0] ?? 'knight', 250), duchess: { role: 'duchess', x: 300, facing: 'left' } }, [
        { cam: close('duchess', 2), ...shoot('medium', 'duchess'), lines: [say('duchess', 'Mehh.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'There you are. The children have not shut that gate since you left.')] },
      ]),
  },
  {
    id: 'captiveRace',
    title: 'Before the Last Bell',
    blurb: 'A freed captive knows where the Legion locks up the living. Reach the vault before its door is shut for the night.',
    land: 'graveyard',
    like: { army: 'undead', wave: 10 },
    ease: 1.28,
    cast: [{ heroes: ['samurai', 'kunoichi'] }],
    rules: { race: 110 },
    waves: [
      { foes: ['skeleton', 'spearman', 'boneVolley'] },
      { foes: ['boneCaptain', 'skeleton', 'spearman', 'boneVolley'], boss: 'final' },
    ],
    boss: { name: 'The Vault Warden', title: 'Keeper of the Night Door' },
    before: (c) =>
      story('captiveRace', 'Before the Last Bell', 'graveyard', { prisoner: giver('spoils', 'The captive'), a: hero(c[0] ?? 'samurai', 236), warden: foe('boneCaptain', 430, 1.3, { name: 'The Vault Warden', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), fx: ['fadeIn', 'darken'], caption: 'The chapel yard at dusk', lines: [say('prisoner', 'The door shuts at the last bell. They have no air in there after that. Please.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), fx: ['darken'], lines: [say('a', 'Then we stop for nothing. Cut a way through and keep moving.')] },
        { cam: wide(430, 205), ...shoot('low', 'warden', 'pushIn', 'smash'), acts: [{ who: 'warden', enter: 430, from: 'right' }], cue: 'slam', fx: ['darken'], title: card('The Vault Warden', 'Keeper of the Night Door'), lines: [say('warden', 'The living go in. The door shuts. It has never once been *opened* again.', 'shout')] },
      ]),
    after: (c) =>
      story('captiveRaceAfter', 'Before the Last Bell', 'graveyard', { a: hero(c[0] ?? 'samurai', 250) }, [
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'The door is open. Go in with a light, and speak gently. They will be afraid of us.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Behind the door is a long room, and seventeen people, and at the far end an empty throne.')] },
      ]),
  },
  {
    id: 'tickingBox',
    title: 'A Box That Ticks',
    blurb: 'The heart of a golem is winding down. Hold the forge floor until it stops, and no more will rise.',
    land: 'forge',
    like: { army: 'golems', wave: 7 },
    ease: 2.71,
    cast: [{ heroes: ['knight', 'peasant'] }, { heroes: ['wizard', 'archer'] }],
    rules: { survive: 120 },
    waves: [{ foes: ['stoneGolem', 'ironGolem', 'crystalGolem', 'magmaGolem', 'stoneGolem'] }],
    before: (c) =>
      story('tickingBox', 'A Box That Ticks', 'forge', { a: hero(c[0] ?? 'knight', 236), b: hero(c[1] ?? 'wizard', 198), g: foe('ironGolem', 430, 1.3, { hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), fx: ['fadeIn', 'glow'], caption: 'The forge floor', lines: [tell('The box ticks. Every golem in the forge has turned its head towards the sound.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'Two minutes, by the sound of it. They want it back. Nobody gets past me.')] },
        { cam: wide(430, 205), ...shoot('wide', 'g', 'still', 'smash'), acts: [{ who: 'g', enter: 430, from: 'right' }], cue: 'earthRumble', fx: ['rumble'], lines: [tell('The tick grows slower. The golems begin to walk.')] },
      ]),
    after: (c) =>
      story('tickingBoxAfter', 'A Box That Ticks', 'forge', { a: hero(c[0] ?? 'knight', 250) }, [
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'It has stopped. Look at them. They were only reaching for it.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Inside the lid, in a small hand: "Forgive me. I only wanted them to live."')] },
      ]),
  },
];
