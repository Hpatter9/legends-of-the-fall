// The quest battles of the Crown's campaigns (QUESTS-3, `docs/notes/quests-design.md` section 6): five fights, each opened by a part of a Royal
// charge in `../questData/royalnew.ts`. They are the first to carry the new rules: the border fort's survive, the bandits' and the usurper's
// race, the standard's and the envoy's protect, and the bewitched guard's spare. Each is one or two waves with a cast of one hero from the
// starter packs' reach. The voice is the cinematics' own. Pure data (`../questBattles.ts` has the shape).

import { close, say, shoot, tell, wide } from '../sceneKit';
import type { QuestBattle } from '../questBattles';
import { card, foe, giver, hero, story } from '../questBattleData';

const CROWN = () => giver('ruler', 'The Crown');

export const ROYALNEW_BATTLES: readonly QuestBattle[] = [
  {
    id: 'borderFort',
    title: 'The Fort at the Edge',
    blurb: 'Kwame holds the old border fort until the last stone is set.',
    land: 'highlands',
    like: { army: 'undead', wave: 12 },
    ease: 2.16,
    cast: [{ heroes: ['knight'] }],
    rules: { survive: 75 },
    waves: [{ foes: ['skeleton', 'spearman', 'boneVolley', 'skeleton', 'spearman', 'boneVolley', 'skeleton'] }],
    before: () =>
      story('borderFort', 'The Fort at the Edge', 'highlands', { crown: CROWN(), kwame: hero('knight', 236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The old fort at the edge of the map', lines: [say('crown', 'The stone is coming up behind you, and the dead are in front. Hold the walls until it is set.')] },
        { cam: close('kwame'), ...shoot('close', 'kwame', 'pushIn'), lines: [say('kwame', 'I knew the men who died here. I will hold it for them.')] },
        { cam: wide(330, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', fx: ['shake'], lines: [tell('Behind the wall, the masons begin to dig. They do not look up.')] },
      ]),
    after: () =>
      story('borderFortAfter', 'The Fort at the Edge', 'highlands', { kwame: hero('knight', 260) }, [
        { cam: close('kwame'), ...shoot('close', 'kwame', 'pushIn'), lines: [say('kwame', 'It is in. Give me a chisel. There are names to go on it.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The border has an edge again. A lamp is lit in the old fort, for the first time in ten years.')] },
      ]),
  },
  {
    id: 'taxToll',
    title: 'The Bandit Toll',
    blurb: "Natsu breaks the deserters who have chained the plains road and take toll in the crown's name.",
    land: 'plains',
    like: { army: 'orcs', wave: 12 },
    ease: 2.4,
    boss: { name: 'The Deserter Captain', title: 'Who Chained the Plains Road' },
    cast: [{ heroes: ['archer'] }],
    rules: { race: 22 },
    waves: [{ foes: ['orcChieftain', 'orcGrunt', 'orcArcher', 'orcGrunt', 'orcBrute'], boss: 'final' }],
    before: () =>
      story('taxToll', 'The Bandit Toll', 'plains', { crown: CROWN(), natsu: hero('archer', 236), master: foe('orcChieftain', 420, 1.3, { name: 'The Deserter Captain', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The plains road', lines: [say('crown', 'They wear our colours, and they take bread from widows. Break that chain before the wagons pay.')] },
        { cam: close('natsu'), ...shoot('close', 'natsu', 'pushIn'), lines: [say('natsu', 'I count nine by the chain and more in the ditch. We go now, before they see the wagons.')] },
        { cam: wide(420, 205), ...shoot('low', 'master', 'pushIn', 'smash'), acts: [{ who: 'master', enter: 420, from: 'right' }], cue: 'slam', title: card('The Deserter Captain', 'Who Chained the Plains Road'), lines: [say('master', 'The crown left *us* to starve. We only take what we were promised.', 'shout')] },
      ]),
    after: () =>
      story('taxTollAfter', 'The Bandit Toll', 'plains', { natsu: hero('archer', 260) }, [
        { cam: close('natsu'), ...shoot('close', 'natsu', 'pushIn'), lines: [say('natsu', 'The chain is down. Tell the drivers to go on. Tell them that nobody pays.')] },
        { cam: wide(250, 205), ...shoot('wide', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The wagons roll. One of the drivers takes off his hat as he goes by.')] },
      ]),
  },
  {
    id: 'winterStandard',
    title: 'The Standard in the Snow',
    blurb: 'Kwame keeps the muster standard standing on the high green while the whole valley watches.',
    land: 'snow',
    like: { army: 'beasts', wave: 13 },
    ease: 4.6,
    boss: { name: 'The Winter Alpha', title: 'Who Came Down With the First Snow' },
    cast: [{ heroes: ['knight'] }],
    rules: { protect: { kind: 'standard', hp: 1 } },
    waves: [
      { foes: ['packWhite', 'packWhite', 'packBlack', 'packWhite'] },
      { foes: ['alphaWolf', 'packWhite', 'packRed', 'packBlack', 'packWhite'], boss: 'final' },
    ],
    before: () =>
      story('winterStandard', 'The Standard in the Snow', 'snow', { crown: CROWN(), kwame: hero('knight', 236), alpha: foe('alphaWolf', 420, 1.3, { name: 'The Winter Alpha', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The high green, under the first snow', lines: [say('crown', 'Every village in the valley is looking at that standard tonight. Do not let it come down.')] },
        { cam: close('kwame'), ...shoot('close', 'kwame', 'pushIn'), lines: [say('kwame', 'It stands where I stand. I am not going anywhere.')] },
        { cam: wide(420, 205), ...shoot('low', 'alpha', 'pushIn', 'smash'), acts: [{ who: 'alpha', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Winter Alpha', 'Who Came Down With the First Snow'), hold: 1.2 },
      ]),
    after: () =>
      story('winterStandardAfter', 'The Standard in the Snow', 'snow', { kwame: hero('knight', 260) }, [
        { cam: close('kwame'), ...shoot('close', 'kwame', 'pushIn'), lines: [say('kwame', 'Still flying. Look down there. They are answering it.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('Down the hill, a thousand lanterns come up to meet it.')] },
      ]),
  },
  {
    id: 'embassyRoad',
    title: 'The Envoy on the Road',
    blurb: "Kwame brings the far kingdoms' envoy through a road of raiders. She must reach the keep alive.",
    land: 'autumn',
    like: { army: 'ogres', wave: 8 },
    ease: 0.46,
    cast: [{ heroes: ['knight'] }],
    rules: { protect: { kind: 'guestEnvoy' } },
    waves: [
      { foes: ['clanBrute', 'clanOgre', 'clanBrute'] },
      { foes: ['clanOgre', 'clanBrute', 'clanOgre', 'clanBrute'] },
    ],
    before: () =>
      story('embassyRoad', 'The Envoy on the Road', 'autumn', { crown: CROWN(), kwame: hero('knight', 236) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'The autumn road', lines: [say('crown', 'There she is. She has run nine miles, and they are close behind her. Get to her.')] },
        { cam: close('kwame'), ...shoot('close', 'kwame', 'pushIn'), lines: [say('kwame', 'Stay behind me, my lady. You have done your running. We will walk from here.')] },
        { cam: wide(420, 205), ...shoot('low', undefined, 'pushIn', 'smash'), cue: 'boom', fx: ['shake'], lines: [tell('She cannot answer. She takes hold of the strap of his shield, and does not let go of it.')] },
      ]),
    after: () =>
      story('embassyRoadAfter', 'The Envoy on the Road', 'autumn', { kwame: hero('knight', 260) }, [
        { cam: close('kwame'), ...shoot('close', 'kwame', 'pushIn'), lines: [say('kwame', 'She is not hurt. She is asking for your names. All of them.')] },
        { cam: wide(250, 205), ...shoot('wide', undefined, 'drift', 'dissolve'), hold: 1.2, lines: [tell('Behind them, the road is quiet, and the smoke of the carriage is thinning.')] },
      ]),
  },
  {
    id: 'embassyGuard',
    title: 'The Bewitched Guard',
    blurb: "Ayame slips past the envoy's bewitched guard and fells the sorcerers who hold him, sparing him.",
    land: 'temple',
    like: { army: 'ogres', wave: 11 },
    ease: 0.85,
    boss: { name: 'The Puppeteer', title: 'Who Holds the Guard\'s Strings' },
    cast: [{ heroes: ['kunoichi'] }],
    rules: { spare: 'clanBrute' },
    waves: [{ foes: ['shamanKing', 'clanBrute', 'yokaiWitch', 'yokaiWitch'], boss: 'final' }],
    before: () =>
      story('embassyGuard', 'The Bewitched Guard', 'temple', { crown: CROWN(), ayame: hero('kunoichi', 236), puppeteer: foe('shamanKing', 420, 1.3, { name: 'The Puppeteer', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A temple courtyard, a guard with empty eyes', lines: [say('crown', 'He held this road alone so that she could run. Now they make him fight us. Bring him back alive.')] },
        { cam: close('ayame'), ...shoot('close', 'ayame', 'pushIn'), lines: [say('ayame', 'His eyes are open, and there is nobody behind them. I will go round him. Leave him to me.', 'whisper')] },
        { cam: wide(420, 205), ...shoot('low', 'puppeteer', 'pushIn', 'smash'), acts: [{ who: 'puppeteer', enter: 420, from: 'right' }], cue: 'boom', title: card('The Puppeteer', 'Who Holds the Guard\'s Strings'), lines: [say('puppeteer', 'He was *very* brave. Now he is very obedient.', 'shout')] },
      ]),
    after: () =>
      story('embassyGuardAfter', 'The Bewitched Guard', 'temple', { ayame: hero('kunoichi', 260) }, [
        { cam: close('ayame'), ...shoot('close', 'ayame', 'pushIn'), lines: [say('ayame', 'He is breathing. He asked me if she got away.')] },
        { cam: wide(250, 205), ...shoot('wide', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The threads that held him lie on the floor like cut hair.')] },
      ]),
  },
  {
    id: 'usurperHall',
    title: 'The Usurper at the Door',
    blurb: 'Kenji races to bring down the usurper in the great hall before its doors are barred.',
    land: 'ruins',
    like: { army: 'yokai', wave: 13 },
    ease: 0.7,
    boss: { name: 'The Usurper', title: 'The Marshal Who Took the Hall' },
    cast: [{ heroes: ['samurai'] }],
    rules: { race: 110 },
    waves: [{ foes: ['demonLord', 'hellDemon', 'hellImp', 'hellImp', 'hellDemon'], boss: 'final' }],
    before: () =>
      ({ ...story('usurperHall', 'The Usurper at the Door', 'ruins', { crown: CROWN(), kenji: hero('samurai', 236), usurper: foe('demonLord', 420, 1.4, { name: 'The Usurper', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), fx: ['darken'], caption: 'The great hall, before the doors are barred', lines: [say('crown', 'My own marshal has my crown on his head. When the hour strikes he will bar those doors.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'pushIn'), lines: [say('kenji', 'Then I will be inside before it strikes.')] },
        { cam: wide(420, 205), ...shoot('low', 'usurper', 'pushIn', 'smash'), acts: [{ who: 'usurper', enter: 420, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Usurper', 'The Marshal Who Took the Hall'), lines: [say('usurper', 'I guarded this throne for twenty years. *Kneel* to someone who earned it.', 'shout')] },
      ]), place: 'throneHall' }),
    after: () =>
      ({ ...story('usurperHallAfter', 'The Usurper at the Door', 'ruins', { kenji: hero('samurai', 260) }, [
        { cam: close('kenji'), ...shoot('close', 'kenji', 'pushIn'), lines: [say('kenji', 'You guarded it well, for twenty years. I will tell them that too.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), rays: true, hold: 1.4, lines: [tell('The doors swing wide, and everyone who was in the yard comes in: cooks, and widows, and farmers.')] },
      ]), place: 'throneHall' }),
  },
];
