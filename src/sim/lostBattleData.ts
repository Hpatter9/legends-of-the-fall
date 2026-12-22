// The lost techniques' quest battles (LOST-TECHNIQUES, `docs/notes/lost-techniques.md`): the last part of each of the chains in
// `questData/lost.ts`, run on the quest battles' machinery (`questBattles.ts`) like the hero tales' (`taleBattleData.ts`). Each has a land
// of its own, a boss with a name and a title on an existing foe (who keeps its kit), a required hero, and a short story before and after.
//
// - **The Empty Dojo** (Ninefold Cut): Kenji; yokai students and the Last Master, a pale captain who blinks between his students.
// - **Matins at the Chapel** (the Long Dawn): Selam or Linnea; four waves of the Undead Legion and no boss, the last wave a long one.
// - **The Den in the Snow** (the Old Hunger): Vuk; frost wolves and the Grandmother Wolf, who calls her pack.
//
// The voice: grave and plain (`docs/design/voice.md`), agreeing with the chains' own words in `questData/lost.ts`. Pure data: no Pixi, no DOM.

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
    blurb: 'A ruined hall on a hill. Its dead students are still at their practice, and their master has waited for someone to take the cut from his hand.',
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
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), rays: true, caption: 'The Bridge School, up the pilgrim road', lines: [tell('Every door is open. Snow has blown in across the floor. Down both sides of the hall the students stand in rows, with their heads bowed. None of them is breathing.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'pushIn'), lines: [say('kenji', 'They bowed to me as I came in. I will not draw until I have bowed to each of them.')] },
        { cam: wide(440, 205), ...shoot('low', 'master', 'pushIn', 'smash'), acts: [{ who: 'master', enter: 440, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Last Master', 'Of the Bridge School'), lines: [say('master', 'My messenger found someone, then. I cannot put this sword down until it is taken from me. Draw.', 'shout')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'snapZoom'), acts: [{ who: 'kenji', pose: 'strike' }], lines: [say('kenji', 'I have come to learn it, master. And then you may rest.')] },
      ]),
    after: (c) =>
      story('emptyDojoAfter', 'The Empty Dojo', 'shrine', { kenji: hero(c[0] ?? 'samurai', 250) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), rays: true, lines: [tell('The master lowers his sword. Down the hall the students lay theirs on the floor, one after another, and the hall is empty at last.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'still', 'dissolve'), hold: 1.2, lines: [say('kenji', 'It was one cut. It took all of them to teach it to me. I will stay a while, and sweep the floor.')] },
      ]),
  },
  {
    // (The Old Hunger, part 3: the oldest of the packs lies under the snow, and will give the hide to no one who runs)
    id: 'snowDen',
    title: 'The Den in the Snow',
    blurb: 'A den under a snow field, where the first of all the wolves is dying, and cannot die until someone takes her hunger from her.',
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
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'snow', caption: 'A den under the snow', lines: [tell('The snow here is deep, and no one has ever walked on it. Under the drift something very old is awake. The ground rises and falls with its breath.')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'pushIn'), weather: 'snow', lines: [say('vuk', 'She will know if I run. I have been running from her since the winter I was bitten. I am going in.')] },
        { cam: wide(450, 205), ...shoot('low', 'gran', 'pushIn', 'smash'), weather: 'snow', acts: [{ who: 'gran', enter: 450, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Grandmother Wolf', 'First of the Packs'), lines: [say('gran', 'You smell of fire, little one, and of people. They have not driven you out. Come here. Show me that you can stop.', 'shout')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'snapZoom'), weather: 'snow', lines: [say('vuk', 'I am not here to hunt you, Grandmother. I came to carry it for you.')] },
      ]),
    after: (c) =>
      story('snowDenAfter', 'The Den in the Snow', 'snow', { vuk: hero(c[0] ?? 'werewolf', 250) }, [
        { cam: wide(290, 205), ...shoot('wide', undefined, 'pullOut'), weather: 'snow', lines: [tell('The Grandmother lies down in the snow, and her pack lies down round her. The wind drops. She puts her head on his knees.')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'still', 'dissolve'), hold: 1.2, lines: [say('vuk', 'She was only trying to feed them all. One winter, and she never stopped. She can sleep now. I am not hungry.')] },
      ]),
  },
];
