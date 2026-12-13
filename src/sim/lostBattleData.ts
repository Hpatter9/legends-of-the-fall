// The lost techniques' quest battles (LOST-TECHNIQUES, `docs/notes/lost-techniques.md`): the last part of each of the chains in
// `questData/lost.ts`, run on the quest battles' machinery (`questBattles.ts`) like the hero tales' (`taleBattleData.ts`). Each has a land
// of its own, a boss with a name and a title on an existing foe (who keeps its kit), a required hero, and a short story before and after.
//
// - **The Empty Dojo** (Ninefold Cut): Kenji; yokai students and the Last Master, a pale captain who blinks between his students.
// - **Matins at the Chapel** (the Long Dawn): Selam or Linnea; four waves of the Undead Legion and no boss, the last wave a long one.
// - **The Den Beneath the Snow** (the Old Hunger): Vuk; frost wolves and the Grandmother Wolf, who calls her pack.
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
    blurb: 'A ruined hall on a hill, its students still lined up and still bowing, and a master at the far end who blinks between them.',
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
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), rays: true, caption: 'The Bridge School, up the pilgrim road', lines: [tell('Every door is open. The floor is swept. Down both sides of the hall, rows of students stand with their heads bowed, and none of them has moved in some time.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'pushIn'), lines: [say('kenji', 'I was told it was empty. I think "empty" was a kindness.')] },
        { cam: wide(440, 205), ...shoot('low', 'master', 'pushIn', 'smash'), acts: [{ who: 'master', enter: 440, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Last Master', 'Of the Bridge School'), lines: [say('master', 'A visitor. Nine hundred years, and a visitor. Draw, if you would. I have been so very patient.', 'shout')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'snapZoom'), acts: [{ who: 'kenji', pose: 'strike' }], lines: [say('kenji', 'Only the one cut. I have heard it is plenty.')] },
      ]),
    after: (c) =>
      story('emptyDojoAfter', 'The Empty Dojo', 'shrine', { kenji: hero(c[0] ?? 'samurai', 250) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), rays: true, lines: [tell('The master sheathes his sword and bows, and the rows of students bow after him, the way a field of barley does when the wind drops.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'still', 'dissolve'), hold: 1.2, lines: [say('kenji', 'Nine hundred years, and he finally lost. I think he was relieved. I think I would be.')] },
      ]),
  },
  {
    // (The Old Hunger, part 3: the oldest of the packs lies under the snow, and will give the hide to no one who runs)
    id: 'snowDen',
    title: 'The Den Beneath the Snow',
    blurb: 'A den under a snow field: three waves of frost wolves, and the Grandmother Wolf, huge and white, who calls her pack.',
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
      story('snowDen', 'The Den Beneath the Snow', 'snow', { vuk: hero(c[0] ?? 'werewolf', 230), gran: foe('alphaWolf', 450, 1.5, { name: 'The Grandmother Wolf', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'snow', caption: 'A den under the snow', lines: [tell('The snow here is deep and clean and has never been walked on. Below the drift, something very old is awake, and very hungry, and not at all in a hurry.')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'pushIn'), weather: 'snow', lines: [say('vuk', 'She wrote the hide. She will know if I run. So I will walk in loudly instead.')] },
        { cam: wide(450, 205), ...shoot('low', 'gran', 'pushIn', 'smash'), weather: 'snow', acts: [{ who: 'gran', enter: 450, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Grandmother Wolf', 'First of the Packs'), lines: [say('gran', 'Little cousin. You smell of fire and of company. Show me what the company has been eating.', 'shout')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'snapZoom'), weather: 'snow', lines: [say('vuk', 'Mostly packs. Yours, I am afraid, among them.')] },
      ]),
    after: (c) =>
      story('snowDenAfter', 'The Den Beneath the Snow', 'snow', { vuk: hero(c[0] ?? 'werewolf', 250) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), weather: 'snow', lines: [tell('The Grandmother lies down in the snow, and her pack lies down round her, and the white wind drops, and nobody speaks for a while.')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'still', 'dissolve'), hold: 1.2, lines: [say('vuk', 'She said not to waste it. I intend to be a terrible waste of nothing at all.')] },
      ]),
  },
];
