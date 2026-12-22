// The cinematics' scripts (the owner's ask: "Let's explore adding some cinematics"; docs/notes/cinematics.md). The types, the
// timing and the shorthands are in `sceneKit.ts`; this file holds the two pilots and gathers every other scene into
// `SCENES` (the first loss and the firsts in `sceneEvents.ts`; the scenes made once for many heroes, armies and buildings in
// `sceneFamilies.ts`). Pure data: no Pixi, no DOM, no randomness.

import { VENGEANCE_SCENES } from './vengeanceScenes';
import { WAR_END_SCENES } from './warEndScene';
import { BOND_SCENES } from './bondScenes';
import { close, say, shoot, tell, wide, type Scene } from './sceneKit';
import type { Area } from './board';
import { EVENT_SCENES } from './sceneEvents';
import { FAMILY_SCENES } from './sceneFamilies';
import { FIRST_BOSS_SCENES } from './firstBossScenes';

export * from './sceneKit';


/** The heroes that play the opening, which comes before the starter pick (the player has none yet): a fixed trio. */
export const OPENING_TRIO: readonly string[] = ['knight', 'samurai', 'archer'];

const PILOTS: Record<string, Scene> = {
  // ---------------------------------------------------------------- the opening: after a new save has picked its heroes
  opening: {
    id: 'opening',
    title: 'The Road Begins',
    blurb: 'The Last Keep stands alone. Three defenders and their ruler hold the road to its gate.',
    moment: { kind: 'starter' },
    music: 'opening',
    trio: OPENING_TRIO,
    // (v2, docs/notes/opening-v2.md: one backdrop, the highlands over the warcamp, from the first shot to the last; the ruler commands
    // from the rear while the three hold the pass, so the placing is told in the story and not as a lesson. The king's lines are the
    // player's ruler's, whoever that is: "majesty" and "Rulers" fit any, and `rulerWords` turns the rest.)
    cast: {
      front: { role: 'party:0', x: 260, facing: 'right', hidden: true },
      striker: { role: 'party:1', x: 220, facing: 'right', hidden: true },
      back: { role: 'party:2', x: 180, facing: 'right', hidden: true },
      king: { role: 'unit:standKing', x: 120, facing: 'right', hidden: true, scale: 1.2 },
      duchess: { role: 'duchess', x: 155, facing: 'right', hidden: true },
      warlord: { role: 'unit:orcWarlord', x: 390, facing: 'left', hidden: true, scale: 1.4 },
    },
    shots: [
      {
        look: 'highlands',
        // (CINE-WIRE: the painted player opens on the Last Keep's title panel)
        place: 'lastKeep',
        cam: wide(300, 195),
        to: wide(300, 220),
        fx: ['fadeIn', 'darken', 'rumble'],
        cue: 'earthRumble',
        caption: 'The Outer Marches',
        ...shoot('wide', undefined, 'pan'),
        title: { over: 'Legends of', name: 'The Last Keep' },
        lines: [
          tell('Every kingdom has fallen. Every fortress has burned.'),
          { ...tell('Only the Last Keep remains standing. And the road to its gate is wide open.'), beat: 0.8 },
        ],
      },
      {
        look: 'highlands',
        cam: wide(240, 215),
        acts: [
          { who: 'front', enter: 260, from: 80 },
          { who: 'striker', enter: 220, from: 50 },
          { who: 'back', enter: 180, from: 20 },
        ],
        lines: [
          say('front', 'You can see them from the ridge. The road is black with them, back to the hills.', undefined),
          say('back', 'Thirty thousand, or near it. I counted the fires until I lost my place.', undefined),
          say('striker', 'We do not have to stop thirty thousand. We have to hold one road.', undefined),
        ],
      },
      {
        cam: close(['king', 'duchess'], 1.4),
        caption: 'The Crown',
        acts: [{ who: 'king', enter: 120, from: 20 }, { who: 'duchess', enter: 155, from: 55 }],
        lines: [
          say('king', 'Hold this pass! Everyone who is left in the world is behind you!', 'shout'),
          say('duchess', 'Baaaah.', undefined),
          say('king', '...She followed me out through the gate. I could not make her stay behind the wall.', undefined),
        ],
      },
      {
        // (a two-shot with the ruler and the knight both in view, so each line shows who says it; the director's over-the-shoulder
        // held the knight's portrait through the ruler's lines)
        cam: wide(183, 220),
        ...shoot('wide', undefined, 'still'),
        lines: [
          say('king', 'I will command from the rear, where I can see all of you.', undefined),
          say('front', 'Stay where we can see you, majesty. That will be enough.', undefined),
          say('king', 'Then look back whenever you need to. I will be standing here.', undefined),
        ],
      },
      {
        look: 'highlands',
        cam: wide(290, 215),
        acts: [{ who: 'warlord', enter: 390, from: 540 }, { who: 'front', face: 'right' }, { who: 'striker', face: 'right' }, { who: 'back', face: 'right' }],
        ...shoot('low', 'warlord', 'pushIn', 'smash'),
        fx: ['shake', 'darken'],
        cue: 'boom',
        hold: 2,
      },
      { cam: close('back'), ...shoot('close', 'back', 'snapZoom'), lines: [say('back', 'He is wearing the crowns of the other keeps on his belt.', undefined)] },
      {
        cam: wide(250, 215),
        // (the warlord has marched in to 322 so the three and he are all in the picture)
        acts: [{ who: 'warlord', walk: 322 }],
        ...shoot('wide', undefined, 'still', 'dissolve'),
        lines: [say('striker', 'Steel ready.', undefined), say('front', 'Brace the line!', 'shout'), { ...tell('Place your champions.'), beat: 0.8 }],
      },
    ],
  },
};

/* ------------------------------------------------------------ a hero earned in play */

/** The ten heroes earned in play (`contentHeroes.ts`; each by a hero quest's end since SECRET-HEROES and HERO-TALES-2): the land the reveal stands in, what the narrator says of the milestone, and the hero's first words. */
const EARNED: Readonly<Record<string, { look: Area; title: string; blurb: string; why: string; says: string }>> = {
  vael: { look: 'ruins', title: 'Vael, the Eclipse Sovereign', blurb: 'An ancient sovereign chooses a company worthy of his crown.', why: 'The empty throne has an answer. Its keeper steps into the light.', says: 'The sun will rise when we are finished.' },
  astrax: { look: 'crystal', title: 'Astrax, the Last Star', blurb: 'The fallen sky offers its last living light.', why: 'Above the broken observatory, a star opens its wings.', says: 'Let the heavens remember.' },
  ilyra: { look: 'graveyard', title: 'Ilyra, the Unburied Saint', blurb: 'A saint finishes her funeral and begins another vow.', why: 'The last flower opens. Someone who should be buried comes home.', says: 'This time, everyone comes home.' },
  orrun: { look: 'forest', title: 'Orrun, the Worldroot', blurb: 'The forest beneath the world wakes to protect the keep.', why: 'The oldest roots part. Their guardian lowers his antlers in greeting.', says: 'Stand beside me.' },
  nyxara: { look: 'temple', title: 'Nyxara, Queen of the Unwritten', blurb: 'A forgotten queen chooses the future she will defend.', why: 'The reflections agree at last. One figure steps through the glass.', says: 'I have seen how this ends. I have come to change it.' },
  werewolf: { look: 'forest', title: 'The Lodger at the Fold', blurb: 'He kept the wolves from the lambs, and now he will keep them from the keep.', why: 'Old Maud\'s fold is quiet again. Her lodger has come in from the dark at last.', says: 'I was afraid of what I would do among people. I would like to stand with you.' },
  reaper: { look: 'dungeon', title: 'The Last Name in the Ledger', blurb: 'He has written down every name but his own.', why: 'The thirteenth bell is quiet. The visitor at the chapel gate has closed the ledger.', says: 'I came to see that your dead were counted. Let me help you keep the living.' },
  demonSwordsman: { look: 'volcano', title: 'The Blade Redeemed', blurb: 'The sword was forged to feed on the helpless. The man who holds it chooses otherwise.', why: 'The Host\'s collectors went home empty-handed. The man from Lantern Row has his blade back.', says: 'They forged it to feed on people like you. I will see that it feeds on them.' },
  samuraiCommander: { look: 'highlands', title: 'The Banner Moves', blurb: 'He has held a road alone for years. Now he has a gate to hold, and company.', why: 'A hundred lanterns burned till dawn. The soldier under the banner is done holding.', says: 'I have stood alone long enough. Show me your line, and I will stand in it.' },
  juggernaut: { look: 'dungeon', title: 'The Walker Comes In', blurb: 'A wall that could not save its own people has come to stand with yours.', why: 'The Foreman stopped counting. The walker from the Forge set down its door and came to the fire.', says: 'A wall that only stands cannot save anyone. I have learned to walk.' },
  dreadPirate: { look: 'snow', title: 'The Prisoner Stays', blurb: 'Twice drowned and once chained, he asks to stand with the people who held the grate for him.', why: 'The spring tide went out of the moat. The prisoner in chains stayed behind.', says: 'Two crews I have lost to that water. You stood by me. You will not be the third.' },
  tyrant: { look: 'dungeon', title: 'The Judge Stands Up', blurb: 'He judged a kingdom for forty years and never stood beside anyone in it. Tonight he does.', why: 'The appeal was dismissed. The one on the second throne has stood up at last.', says: 'I judged from a chair for forty years. Let me stand now, and be of use.' },
  timeWitch: { look: 'desert', title: 'The Hour Is Found', blurb: 'She has fought this war before, and lost it. This time she has you.', why: 'Every clock struck the hour at once. Yesterday\'s visitor is back, as she said.', says: 'I have come to this door many times. It is the first time that anyone has opened it.' },
  dragoon: { look: 'volcano', title: 'The Rider Comes Down', blurb: 'The queen on the crags has a nest to defend, and now a keep.', why: 'The net-men are off the crags. The rider by the scorched nest has come down.', says: 'You came into the fire for us. I will not forget it, and neither will she.' },
  sage: { look: 'forest', title: 'The Gap in the Sky', blurb: 'He came to find one lost star. He stays to watch over a keep.', why: 'The fallen star is back in its gap. The star-counter has put away his chart.', says: 'I came here to count stars. I find that I have begun to count your people, too.' },
};

/** The reveal of a hero earned in play: a silhouette comes on in the dark, then the hero steps into the light (one flash, once). A few seconds. */
function earnedScene(kind: string, e: { look: Area; title: string; blurb: string; why: string; says: string }): Scene {
  return {
    id: `earned:${kind}`,
    title: e.title,
    blurb: e.blurb,
    moment: { kind: 'earned', hero: kind },
    short: true,
    music: 'triumph',
    family: 'earned',
    cast: {
      figure: { role: `unit:${kind}`, x: 330, facing: 'left', hidden: true, shade: true },
      hero: { role: `unit:${kind}`, x: 330, facing: 'left', hidden: true },
    },
    shots: [
      { look: e.look, cam: wide(300, 205), to: wide(315, 208), fx: ['fadeIn', 'darken'], caption: 'A new hero', acts: [{ who: 'figure', enter: 330, from: 520 }], lines: [tell(e.why)] },
      { cam: close('hero', 1.5), acts: [{ who: 'figure', hide: true }, { who: 'hero', enter: 330, from: 330 }], fx: ['flash', 'glow'], cue: 'eliteSting', lines: [say('hero', e.says), tell('{hero} joins you.')] },
    ],
  };
}

/** The scenes of the heroes earned in play, in the roster's order. */
const EARNED_SCENES: Scene[] = Object.entries(EARNED).map(([k, e]) => earnedScene(k, e));

/** The score each scene plays under (the audio worker's tracks, `musicScore.ts`): a shared mood. A cut-in has none: the fight's music goes on. */
const MUSIC: Record<string, string> = { opening: 'opening', firstLoss: 'solemn', dailyBoss: 'spire', mythicOpens: 'triumph', duchessJoins: 'triumph' };
const STING: Record<string, Scene['sting']> = {};
const FAMILY_MUSIC: Record<string, string> = { oath: 'triumph', clear: 'triumph', awaken: 'solemn', earned: 'triumph', castle: 'triumph' };

const ALL: Scene[] = [...Object.values(PILOTS), ...EVENT_SCENES, ...FAMILY_SCENES, ...FIRST_BOSS_SCENES, ...EARNED_SCENES, ...BOND_SCENES, ...VENGEANCE_SCENES, ...WAR_END_SCENES].map((c) => {
  const music = c.music ?? MUSIC[c.id] ?? (c.family ? FAMILY_MUSIC[c.family] : undefined);
  const sting = c.sting ?? (STING[c.id] ?? (c.family === 'clear' ? 'sceneVictory' : c.family === 'oath' || c.family === 'oathcut' ? 'sceneBoss' : undefined));
  return { ...c, ...(music ? { music } : {}), ...(sting ? { sting } : {}) };
});

export const SCENES: Record<string, Scene> = Object.fromEntries(ALL.map((c) => [c.id, c]));

/** Every scene in the order the Scenes list shows them. */
export const SCENE_ORDER: readonly string[] = ALL.map((c) => c.id);
