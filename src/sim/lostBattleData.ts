// The lost techniques' quest battles (LOST-TECHNIQUES, `docs/notes/lost-techniques.md`): the last part of each of the chains in
// `questData/lost.ts`, run on the quest battles' machinery (`questBattles.ts`) like the hero tales' (`taleBattleData.ts`). Each has a land
// of its own, a boss with a name and a title on an existing foe (who keeps its kit), a required hero, and a short story before and after.
//
// - **The Empty Dojo** (Ninefold Cut): Kenji; yokai students and the Last Master, a pale captain who blinks between his students.
// - **Matins at the Chapel** (the Long Dawn): Selam or Linnea; four waves of the Undead Legion and no boss, the last wave a long one.
// - **The Den in the Snow** (the Old Hunger): Vuk; frost wolves and the Grandmother Wolf, who calls her pack.
//
// The voice: dry and warm, in British spelling. Pure data: no Pixi, no DOM.

import { close, say, shoot, tell, wide, type CastMember, type Scene, type Shot } from './sceneKit';
import type { Area } from './board';
import type { QuestBattle } from './questBattles';
import { heroName } from './heroNames';

const hero = (kind: string, x: number, more: Partial<CastMember> = {}): CastMember => ({ role: `unit:${kind}`, x, facing: 'right', name: heroName(kind), ...more });
const foe = (kind: string, x: number, scale = 1.2, more: Partial<CastMember> = {}): CastMember => ({ role: `unit:${kind}`, x, facing: 'left', scale, ...more });
const card = (name: string, title: string): Shot['title'] => ({ over: title, name });

const story = (id: string, title: string, look: Area, cast: Scene['cast'], shots: Shot[]): Scene => ({
  id: `qb-${id}`,
  title,
  blurb: title,
  moment: { kind: 'questBattle', battle: id },
  music: 'solemn',
  out: id.endsWith('After') ? 'fade' : 'smash',
  cast,
  shots: shots.map((s, i) => (i === 0 ? { look, fx: ['fadeIn'], ...s } : s)),
});

export const LOST_BATTLES: readonly QuestBattle[] = [
  {
    // (The Ninefold Cut, part 3: the Bridge School's last master, who has been waiting nine hundred years for a worthy guest)
    id: 'emptyDojo',
    title: 'The Empty Dojo',
    blurb: 'The students of the Bridge School died at their practice, and they are practising still. Their master waits for a pupil.',
    land: 'shrine',
    like: { army: 'wildwood', wave: 14 },
    ease: 2.2,
    cast: [{ heroes: ['samurai'] }],
    waves: [
      { foes: ['yokaiFox', 'yokaiMonk', 'yokaiFox'] },
      { foes: ['yokaiCrow', 'yokaiMonk', 'yokaiFox', 'yokaiCrow'] },
      { foes: ['boneCaptain', 'yokaiMonk', 'yokaiFox', 'yokaiCrow'], boss: 'final' },
    ],
    boss: { name: 'The Last Master', title: 'Of the Bridge School' },
    before: (c) =>
      story('emptyDojo', 'The Empty Dojo', 'shrine', { kenji: hero(c[0] ?? 'samurai', 230), master: foe('boneCaptain', 440, 1.3, { name: 'The Last Master', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), rays: true, caption: 'The Bridge School, up the pilgrim road', lines: [tell('Snow has blown in at the doors. Rows of students bow their heads, and none of them breathes.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'pushIn'), lines: [say('kenji', 'They told me that it was empty. It is not empty. They have been waiting for someone to come.')] },
        { cam: wide(440, 205), ...shoot('low', 'master', 'pushIn', 'smash'), acts: [{ who: 'master', enter: 440, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Last Master', 'Of the Bridge School'), lines: [say('master', 'Nobody has come up that road for so long. Draw, child. Show me that it was not for *nothing*.', 'shout')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'snapZoom'), acts: [{ who: 'kenji', pose: 'strike' }], lines: [say('kenji', 'I have one cut. My lord told me that there was only ever one.')] },
      ]),
    after: (c) =>
      story('emptyDojoAfter', 'The Empty Dojo', 'shrine', { kenji: hero(c[0] ?? 'samurai', 250) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), rays: true, lines: [tell('The master lowers his sword, and he bows. Behind him all the students bow, and they do not rise.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'still', 'dissolve'), hold: 1.2, lines: [say('kenji', 'Rest, master. I have it. I will teach it to someone, one day. I give you my word.')] },
      ]),
  },
  {
    // (The Old Hunger, part 3: the oldest of the packs lies under the snow, and will give the hide to no one who runs)
    id: 'snowDen',
    title: 'The Den in the Snow',
    blurb: 'The oldest wolf in the world is dying under the snow, and the hunger that made all the others will not let her go.',
    land: 'snow',
    like: { army: 'wildwood', wave: 14 },
    ease: 1.75,
    cast: [{ heroes: ['werewolf'] }],
    waves: [
      { foes: ['wolfWhite', 'wolfWhite', 'packWhite'] },
      { foes: ['packWhite', 'wolfWhite', 'packRed', 'wolfWhite'] },
      { foes: ['alphaWolf', 'packWhite', 'wolfWhite', 'packWhite'], boss: 'final' },
    ],
    boss: { name: 'The Grandmother Wolf', title: 'First of the Packs' },
    before: (c) =>
      story('snowDen', 'The Den in the Snow', 'snow', { vuk: hero(c[0] ?? 'werewolf', 230), gran: foe('alphaWolf', 450, 1.5, { name: 'The Grandmother Wolf', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'snow', caption: 'A den under the snow', lines: [tell('Clean snow, that no one has ever walked on. Under it, something very old lifts its head.')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'pushIn'), weather: 'snow', lines: [say('vuk', 'Every night I have had this dream. It is the first time that I have walked towards her.')] },
        { cam: wide(450, 205), ...shoot('low', 'gran', 'pushIn', 'smash'), weather: 'snow', acts: [{ who: 'gran', enter: 450, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Grandmother Wolf', 'First of the Packs'), lines: [say('gran', 'Little cousin. You have come so *late*. I have been hungry for all of you, for such a long time.', 'shout')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'snapZoom'), weather: 'snow', lines: [say('vuk', 'I know, Grandmother. Give it to me. You can put it down now.')] },
      ]),
    after: (c) =>
      story('snowDenAfter', 'The Den in the Snow', 'snow', { vuk: hero(c[0] ?? 'werewolf', 250) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), weather: 'snow', lines: [tell('The Grandmother lies down in the snow, and her pack lies down round her, and the white wind drops.')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'still', 'dissolve'), hold: 1.2, lines: [say('vuk', 'She is asleep. Can you hear it? Nothing. There is nothing in me but me.')] },
      ]),
  },
];
