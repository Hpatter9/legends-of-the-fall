// The cinematics made once for many: the first clear of each army (nine), a hero awakening (all 45), a castle build (each building), and a
// boss changing form (a cut-in of a few seconds, the first time each boss does). Each family is one shape filled in from a table, so a new
// army, hero or building is a row, not a script. Pure data; it imports only the kit, the fighters' table and the lore
// (not the armies or the battle, which load this file's way round).

import { lineSeconds, say, shoot, tell, wide, close, type Scene, type Shot } from './sceneKit';
import type { Area } from './board';
import { ALL_HEROES, UNITS } from './units';
import { TRIALS } from './eidolonTrials';

/* ------------------------------------------------------------ the first clear of each army */

interface ArmyClear {
  army: string;
  name: string;
  area: Area;
  /** The scene's title and blurb, and its first shot's caption when "<name> cleared" is too long for it. */
  title: string;
  blurb: string;
  cap?: string;
  /** The army's last boss, and one of its escort (fighter ids). */
  boss: string;
  escort: string;
  /** What the narrator says as the boss falls (the words of the army's film), the boss's last words, the escort's, two heroes' answer, the closing line. */
  setup: string;
  last: string;
  remark: string;
  gloat: [string, string];
  tail: string;
}

const CLEARS: ArmyClear[] = [
  {
    army: 'orcs', name: 'Orc Warband', area: 'warcamp', boss: 'orcWarlord', escort: 'orcGrunt',
    title: 'Orc Warband: Routed',
    blurb: 'The Orc Warlord falls, and the Red Tusk has no lord left to follow.',
    setup: 'The Orc Warlord falls. All down the line, the drums stop one by one.',
    last: 'NINE KEEPS I BURNED... AND NOT ONE OF THEM STOOD LIKE THIS...',
    remark: 'The lord is down! The Red Tusk is broken! Run!',
    gloat: ['This one held.', 'Let them run. Let them tell the rest what they saw here.'],
    tail: 'By nightfall the east road was empty, and the first carts were coming home along it.',
  },
  {
    army: 'undead', name: 'Undead Legion', area: 'graveyard', boss: 'lichKing', escort: 'skeleton',
    title: 'Undead Legion: Laid to Rest',
    blurb: 'The Lich King falls, and the dead are let go.',
    setup: 'The Lich King falls. The frost goes out of the ground beneath him.',
    last: 'I GAVE THEM AN END TO DYING. WHO WILL KEEP THEM NOW?',
    remark: 'Is it over? May we lie down?',
    gloat: ['Lie down, soldier. Your watch is done.', 'We will cut their names again, on every stone we can still read.'],
    tail: 'The dead walked back to their graves. The keep lit lanterns for them along the road.',
  },
  {
    army: 'beasts', name: 'Beast Packs', area: 'plains', boss: 'boarKing', escort: 'wolfWhite',
    title: 'Beast Packs: Dispersed',
    blurb: 'The Boar King falls, and for the first time the herd turns.',
    setup: 'The Boar King falls. The whole plain shakes once, and then it is still.',
    last: 'THE HERD... DOES NOT... STOP...',
    remark: 'The king is down. The hunt is over. Back to the hills.',
    gloat: ['He never turned aside. Not even at the end.', 'No. But look. The herd is turning now.'],
    tail: 'The packs were gone over the hills before the moon rose. By spring the grass was standing again.',
  },
  {
    army: 'wildwood', name: 'The Wildwood', area: 'forest', boss: 'forestBoss3', escort: 'groveSatyr1',
    title: 'The Wildwood: Felled',
    blurb: 'The Grove Spearlord falls, and the wood draws back from the road.',
    setup: 'The Grove Spearlord falls, and all through the wood the leaves come down at once.',
    last: 'CUT ME DOWN, THEN. THE GROVE WILL REMEMBER.',
    remark: 'The pipes have stopped. The roots are letting go of the road.',
    gloat: ['So will we. From now on we plant where we cut.', 'Leave his spear where it stands. This was his home.'],
    tail: 'The forest drew back to its old line. By spring the ash spear had put out leaves.',
  },
  {
    army: 'labyrinth', name: 'The Labyrinth', area: 'temple', boss: 'minotaurChampion', escort: 'mazeMino1',
    title: 'The Labyrinth: Broken',
    blurb: 'The Minotaur Champion falls at the heart of his maze, and the walls stop moving.',
    setup: 'The Minotaur Champion falls at the heart of his maze, and the walls stop moving.',
    last: 'NO ONE LEAVES THE MAZE. I NEVER... FOUND THE WAY MYSELF...',
    remark: 'I can feel the wind. There is a way out.',
    gloat: ['Let that one go. They were shut in here too.', 'There are voices behind these walls. Open every door you can find.'],
    tail: 'The Labyrinth stood open on every side. For three days, lost people walked out of it.',
  },
  {
    army: 'ogres', name: 'Ogre Clans', area: 'highlands', boss: 'hornedOgre', escort: 'clanOgre',
    title: 'Ogre Clans: Sent Home',
    blurb: 'The Horned Ogre falls, and the clans climb back to the crags.',
    setup: 'The Horned Ogre falls, and stones break loose all down the pass.',
    last: 'THE MOUNTAIN... DOES NOT... KNEEL...',
    remark: 'He was the strongest of us. Who will feed the clans now?',
    gloat: ['Go home. There will be grain at the foot of the pass before the snow.', 'We know what a hungry winter is.'],
    tail: 'The clans carried him back up to the crags. No horn has sounded from the pass since.',
  },
  {
    army: 'infernal', name: 'Infernal Host', area: 'volcano', boss: 'demonLord', escort: 'hellImp',
    title: 'Infernal Host: Cast Down',
    blurb: 'The Demon Lord falls, and the pit closes over him.',
    setup: 'The Demon Lord falls, and all along the slope the fires burn low.',
    last: 'THE PIT IS PATIENT, LITTLE KING. IT WILL OPEN AGAIN.',
    remark: 'The way is closing! Back! Back, before it shuts!',
    gloat: ['If it opens again, it will find us standing here.', 'Then rest while you can. We have dead to carry home.'],
    tail: 'By morning the mountain was quiet. Ash fell on the keep until noon, and then the sun came through.',
  },
  {
    army: 'yokai', name: 'Yokai Night Parade', area: 'shrine', boss: 'oniKing', escort: 'yokaiFox',
    title: 'Night Parade: Concluded',
    blurb: 'The Oni King falls, and the lanterns go out along the mountain.',
    setup: 'The Oni King falls, and his great drum rolls away down the shrine steps.',
    last: 'THE PARADE HAS NO END. IT ONLY... PASSES BY...',
    remark: 'The drum has stopped. I had forgotten what quiet was.',
    gloat: ['Look up the path. The lanterns are going out.', 'Keep one burning. The villages will want to see that it is over.'],
    tail: 'At sunrise there was blossom on the shrine road, on branches that had been bare for years.',
  },
  {
    army: 'golems', name: 'Golem Forge', area: 'forge', boss: 'forgeTitan', escort: 'stoneGolem',
    title: 'Golem Forge: Cold',
    blurb: 'The Forge Titan falls, and the old furnace goes out.',
    setup: 'The Forge Titan falls. The light in his chest fades from white to red.',
    last: 'THE FORGE... GOES COLD. WHO WILL... KEEP THE FIRE?',
    remark: 'The order is ended. Stone may rest.',
    gloat: ['Stand back from him. He is still hot enough to kill.', 'Let the fire go out. It has burned alone for long enough.'],
    tail: 'The golems stopped where they stood. Before the year was out there was moss on their shoulders.',
  },
];

const clearScene = (c: ArmyClear): Scene => ({
  id: `clear:${c.army}`,
  title: c.title,
  blurb: c.blurb,
  moment: { kind: 'armyClear', army: c.army },
  family: 'clear',
  // (REVEAL: the army this clear opens, if the stars allow it)
  reveal: { kind: 'nextArmy', after: c.army },
  cast: {
    boss: { role: `unit:${c.boss}`, x: 400, facing: 'left', scale: 1.5 },
    escort: { role: `unit:${c.escort}`, x: 480, facing: 'left', hidden: true },
    hero: { role: 'party:0', x: 280, facing: 'right', hidden: true },
    mate: { role: 'party:1', x: 240, facing: 'right', hidden: true },
    duchess: { role: 'duchess', x: 190, facing: 'right', hidden: true },
  },
  shots: [
    {
      look: c.area,
      cam: close(['hero', 'boss'], 1),
      ...shoot('high', 'boss', 'pullOut'),
      fx: ['fadeIn', 'darken'],
      caption: c.cap ?? `${c.name} cleared`,
      acts: [{ who: 'hero', enter: 280, from: 200 }, { who: 'mate', enter: 240, from: 160 }, { who: 'boss', pose: 'hurt' }],
      lines: [tell(c.setup)],
    },
    { cam: close('boss', 2), ...shoot('dutch', 'boss', 'drift'), lines: [say('boss', c.last, 'shout')] },
    {
      cam: close(['boss', 'escort'], 1.5),
      acts: [{ who: 'escort', enter: 480, from: 575 }],
      fx: ['rumble'],
      lines: [say('escort', c.remark)],
    },
    {
      cam: close(['hero', 'mate', 'duchess'], 1.5),
      acts: [{ who: 'duchess', enter: 190, from: 90, line: 2 }, { who: 'hero', pose: 'strike', line: 0 }],
      lines: [say('hero', c.gloat[0]), say('mate', c.gloat[1]), say('duchess', 'Mehh.')],
    },
    {
      cam: wide(330, 205),
      ...shoot('high', undefined, 'pullOut', 'dissolve'),
      acts: [{ who: 'boss', pose: 'down' }],
      fx: ['fadeOut'],
      cue: 'boom',
      lines: [tell(c.tail)],
    },
  ],
});


/* ------------------------------------------------------------ an army's first march (CINE-001) */

/** Each army's entrance, the first time it marches on the keep: the narrator over the land, its warlord's arrival seen from the
 *  ground with a title card, its boast, one of its army's own threat, and a hero's answer. The titles and the narrator's lines agree
 *  with the warlords' films (`src/films/<army>-warlord.mp4`), whose words are painted in. */
interface ArmyIntro {
  army: string;
  title: string;
  /** The warlord's title card line (its title, as the boss card has it). */
  epithet: string;
  setup: string;
  boast: string;
  aside: string;
  answer: string;
  tail: string;
}

const INTROS: ArmyIntro[] = [
  { army: 'orcs', title: 'The Red Tusk Rides', epithet: 'Lord of the Red Tusk', setup: 'Smoke on the horizon. Drums. The villages on the east road have stopped answering.', boast: 'I HAVE BURNED NINE KEEPS. YOURS IS THE *LAST*.', aside: 'Red Tusk takes the gate! Red Tusk takes the wall! Red Tusk takes it all!', answer: 'Then we will be the one that does not burn.', tail: 'The Orc Warband took the road at dusk. By midnight the watch could count its fires.' },
  { army: 'undead', title: 'The Graves Open', epithet: 'The Frozen Crown', setup: 'The graves along the old road have been opened from the inside.', boast: 'THE LIVING ARE A *SEASON*. I HAVE COME FOR THE HARVEST.', aside: 'We held this road once, as you do. Put down your sword and stand with us.', answer: 'We buried you with honour. We will do it again.', tail: 'The Undead Legion marched without a drum. It did not stop to sleep, or to eat, or to rest.' },
  { army: 'beasts', title: 'The Thundering Herd', epithet: 'King of the Thundering Herd', setup: 'Out on the plains, the grass lies flat in a line that points at the keep.', boast: 'THE HERD DOES NOT STOP. THE HERD DOES NOT *TURN*.', aside: 'We smell your fires from here. We smell which of you is afraid.', answer: 'Then come and see which of us runs.', tail: 'All night the ground shook. In the morning there was not a bird left on the plains.' },
  { army: 'wildwood', title: 'The Wood Remembers', epithet: 'Spear of the Old Grove', setup: 'The forest has moved closer in the night. The roots are listening.', boast: 'EVERY AXE YOU EVER SWUNG, THE GROVE HAS *COUNTED*.', aside: 'Do you hear the pipes? The wolves hear them too.', answer: 'We cut wood to keep children warm. We will answer for it here, not at the keep.', tail: 'The Wildwood came on, one root at a time, and behind it there was no road left.' },
  { army: 'labyrinth', title: 'The Walls Move', epithet: 'Champion of the Labyrinth', setup: 'A labyrinth stands in the valley this morning. Last night there was a village there.', boast: 'NO ONE LEAVES MY MAZE. NOW IT HAS COME TO *YOUR* DOOR.', aside: 'We hunt by sound in there. Breathe softly.', answer: 'Then we will not look for the way out. We will come for you.', tail: 'The Labyrinth closed round the valley, and the road to the keep became one of its turnings.' },
  { army: 'ogres', title: 'The Clans Come Down', epithet: 'The Mountain That Walks', setup: 'The clans have come down from the crags. The ground knew it first.', boast: 'MOUNTAINS DO NOT STEP ASIDE. THE MOUNTAIN IS *HUNGRY*.', aside: 'Winter took our young. This winter it can have yours.', answer: 'There are children behind this wall. You will not reach it.', tail: 'The Ogre Clans came down the pass, and the pines fell in front of them.' },
  { army: 'infernal', title: 'The Sky Turns Red', epithet: 'Master of the Imp Hordes', setup: 'The sky over the volcano has turned red, and ash is falling on the keep.', boast: 'MY IMPS ARE HUNGRY, LITTLE KING. *FEED* THEM.', aside: 'Give us one. Only one. Then we will ask again.', answer: 'You will have steel from us, and nothing else.', tail: 'The Infernal Host came down the burning slope, and the river below it began to steam.' },
  { army: 'yokai', title: 'The Night Parade', epithet: 'Lord of the Night Parade', setup: 'A hundred paper lanterns are coming down the mountain path, and no hand carries them.', boast: 'WHERE THE PARADE WALKS, THE BLOSSOM *DIES*.', aside: 'Someone you lost is calling from the lanterns. Will you not go to them?', answer: 'Do not listen. Do not follow the lights. Stay by me.', tail: 'The Night Parade wound down to the valley. As it passed the temple, the bells would not ring.' },
  { army: 'golems', title: 'The Forge Wakes', epithet: 'Master of the Eternal Forge', setup: 'The old forge in the hills is lit again. No one living lit it.', boast: 'THE FORGE IS LIT. THE KEEP IS *ORE*.', aside: 'Stone remembers the hand that broke it.', answer: 'This wall was stone before you were. It has not moved yet.', tail: 'The Golem Forge marched, and every step rang like an anvil.' },
];

const introScene = (i: ArmyIntro): Scene => {
  const c = CLEARS.find((x) => x.army === i.army)!;
  return {
    id: `intro:${i.army}`,
    title: i.title,
    blurb: `${c.name} marches on the keep for the first time.`,
    moment: { kind: 'armyIntro', army: i.army },
    family: 'intro',
    music: 'villain',
    sting: 'sceneBoss',
    out: 'smash',
    cast: {
      boss: { role: `unit:${c.boss}`, x: 400, facing: 'left', hidden: true, scale: 1.5 },
      escort: { role: `unit:${c.escort}`, x: 470, facing: 'left', hidden: true },
      hero: { role: 'party:0', x: 250, facing: 'right', hidden: true },
      mate: { role: 'party:1', x: 212, facing: 'right', hidden: true },
    },
    shots: [
      // (CINE-STORY: one backdrop, the land the army marches from. The two defenders hold the road as the narrator sets the scene; the
      // escort runs in first, the warlord arrives from below with his title card, and the exchange is one conversation the director cuts
      // speaker by speaker, ending on the narrator's wide.)
      {
        look: c.area,
        cam: wide(300, 205),
        ...shoot('wide', undefined, 'pan'),
        fx: ['fadeIn', 'darken'],
        cue: 'earthRumble',
        caption: c.name,
        acts: [{ who: 'hero', enter: 250, from: 150 }, { who: 'mate', enter: 212, from: 110 }],
        lines: [tell(i.setup)],
      },
      { cam: close('escort'), ...shoot('medium', 'escort', 'track'), acts: [{ who: 'escort', enter: 470, from: 'right' }], hold: 0.6 },
      { cam: wide(400, 205), ...shoot('low', 'boss', 'pushIn', 'smash'), acts: [{ who: 'boss', enter: 400, from: 560 }], fx: ['shake', 'darken'], cue: 'boom', title: { over: i.epithet, name: UNITS[c.boss]?.name ?? c.boss }, hold: 1.8 },
      { cam: close(['hero', 'boss', 'escort'], 1), fx: ['darken'], lines: [say('boss', i.boast, 'shout'), say('escort', i.aside), say('hero', i.answer)] },
      { cam: wide(320, 205), ...shoot('high', undefined, 'pullOut'), fx: ['darken'], lines: [tell(i.tail)] },
    ],
  };
};

/* ------------------------------------------------------------ a hero awakened */

/** What each hero says as they awaken: the narrator's line about them, then their own words. */
const AWAKE_LINES: Readonly<Record<string, readonly [string, string]>> = {
  vael: ['The torches bend towards Vael, and the light behind his crown goes black.', 'The sun left me once. I have learned to rule without it.'],
  astrax: ['The star in Astrax\'s chest burns so bright that every shadow for a mile points one way.', 'I was the last of them. I will burn for all of them.'],
  ilyra: ['The pieces of Ilyra\'s halo turn, and draw together, and hold.', 'I hear their names still. They are not a weight now. They are a choir.'],
  orrun: ['Leaves open all along Orrun\'s antlers, and his roots take hold of the ground.', 'I had been asleep. I am sorry. I am awake now.'],
  nyxara: ['Six endings go dark in Nyxara\'s hands, one after another. She closes them on the seventh.', 'This one. I will hold no other.'],
  knight: ['Kwame\'s old shield takes the light, and every dent of forty winters shows in it like gold.', 'I thought I was only standing at a gate. Let them come to it now.'],
  samurai: ['Kenji draws the blade a hand\'s width, and for a moment there is no sound anywhere.', 'My lord, I was late. I will not be late again.'],
  kunoichi: ['The light goes out. When it comes back, Ayame is standing where no one had been.', 'I hid for so long. Let them see me once, before the end.'],
  archer: ['The wind drops, and in the stillness Natsu turns her head as if she had been called.', 'I can hear a bowstring on the far ridge. I can see the hand that draws it.'],
  wizard: ['Every flame for a mile leans towards Ravi, and waits.', 'Do you see? It asks me now, before it moves.'],
  peasant: ['Minh stands in the light with his fork in his fist, and twelve shadows stand beside him.', 'You are all here. Then we hold the lane again, neighbours.'],
  ninjaMonk: ['Jiro strikes the air once. Twenty paces off, a boulder splits from top to foot.', 'I put the sword down, and I was afraid of what was left. I am not afraid now.'],
  wanderer: ['The kettle begins to sing on a fire no one has lit, and Rhian lifts her head.', 'Twenty years on the road. I think it was bringing me here.'],
  lightningMage: ['The storm comes down low, and stands still, and waits for Malia to speak.', 'I was nine, and I thought it hated me. It was only looking for someone to hold it.'],
  kitsune: ['One by one the borrowed faces leave her, until only Kohaku\'s own is left.', 'This is the one I was born with. I had forgotten that it was mine.'],
  karasu: ['Kurogane opens his wings, and the shadow of them covers the ground on every side.', 'I have taken banners and crowns. Now I will take the sky from them.'],
  yamabushi: ['The wind circles Kazan once, slowly, as a dog circles its own hearth.', 'It has told me its other name. I may call it from anywhere now.'],
  werewolf: ['The moon rises full over Vuk. His hands do not shake, and he does not look away.', 'It is here, and so am I. We will hunt together.'],
  minotaur: ['Asterion lowers his horns, and the light runs along them like the edge of a blade.', 'I counted every turning in the dark. There is no wall left that can keep me.'],
  satyr: ['Dorion plays four notes of a wedding song, and a whole grove answers from far away.', 'They can hear me. All of them. Then I will play for the living.'],
  gorgon: ['Xanthe lifts her veil where no one can see, and the light falls on a face no one has seen for years.', 'I will not hide it from my enemies any more. Friends, look at the ground.'],
  samuraiCommander: ['A wind takes Hideo\'s standard, though the air is still, and the nine mended places shine.', 'Eighty-one are still on that bridge. They have just stood up.'],
  paladin: ['The old wounds open on Karim\'s arms, and what comes from them is light.', 'Give me more. I can carry more than this.'],
  cleric: ['Selam\'s one small flame grows until there is no dark place left within sight.', 'My mother lit this. I wish that she could see how far it reaches.'],
  druid: ['Roots break through the ground round Isla\'s feet, and they are gentle with her.', 'They have called me their own. I waited all my life to hear it.'],
  barbarian: ['Eirik\'s scars shine red from wrist to shoulder, and he laughs for the first time in a year.', 'THERE IS STILL BLOOD IN ME! COME AND FIND OUT HOW MUCH!'],
  ranger: ['Inti lays her palm on the ground, and every path in the valley shows for a moment like a lit thread.', 'I know where they will step before they do. It is already waiting for them.'],
  warlock: ['The pact unrolls in the air before Zenon, and his own name upon it begins to burn.', 'It is not my master now. I have read it to the end, and I know what it fears.'],
  illusionist: ['There are ten of Luana, then thirty, and one of them has her sister\'s face.', 'I made you from memory. Stay a while. Help me keep them safe.'],
  gunslinger: ['Maeve takes a folded paper from her coat and holds it in the light until it is ash.', 'No more names. From now on I shoot for the ones who are still alive.'],
  shambler: ['The light finds the old mark of a ring on Hobb\'s hand. He looks at it for a long time.', 'I had a wife. I remember that now. I will fight for people who still have someone.'],
  rifleBot: ['The boiler in Rook-7 lights by itself, and ninety years of rust falls away.', 'ALL SYSTEMS LIT. ORDERS UNCHANGED. HOLD THE LANE.'],
  mercenary: ['The coins fall from Kian\'s purse and lie in the light. He does not bend to pick them up.', 'That was for the contract. This next part I do for nothing.'],
  mummy: ['The linen lifts from Seneb\'s arms and moves in the air, as grass moves in a river.', 'He bound me so that I could not leave. Now I choose what is bound.'],
  buccaneer: ['Tiago\'s dice roll across the ground by themselves and stop at his feet. He does not look down.', 'I do not need to see them. I have stopped asking the sea for leave.'],
  wolfBard: ['Lovell plays one low note, and every wolf within ten miles lifts its head.', 'They used to answer me. Now they are singing it with me.'],
  beastmaster: ['The grey pack sits down in a ring round Itzel, and not one of them looks away from her.', 'They do not follow me. They never did. We are only going the same way.'],
  kraken: ['Water rises out of the dry ground and climbs to Skerry\'s hands, dark and very cold.', 'It is still down there. It has let me go, and it has lent me its arm.'],
  lancer: ['The ground begins to drum under Bataar, and there are more hooves in it than his horse has.', 'All three of you. I knew that you would not let me ride alone.'],
  reaper: ['The bell strikes once, though no one has touched it. Vesper lays a hand on it, and it is still.', 'It is not their hour. I have looked, and I will see that it is not.'],
  timeWitch: ['The sand in Adaeze\'s glass stops halfway, and hangs there, shining.', 'There. That is the hour that was taken from me. I have it back in my hand.'],
  arcBlade: ['Light climbs the coil in Minjun\'s chest, and he stands inside the storm of it and does not flinch.', 'They gave me this to keep me alive. I am going to use it for something better.'],
  dreadPirate: ['Mist rolls in. In it there are masts, and guns, and men standing to them.', 'You came for me again? No? Then stand to your guns, lads. This time we do it right.'],
  siegeBot: ['Bastion\'s anchors strike the ground, and far away the wall of the keep hums.', 'NINE WALLS BROKEN. ONE WALL KEPT. THIS UNIT PREFERS THE SECOND FIGURE.'],
  priestess: ['Linnea\'s halo widens, and at the keep the sick stop coughing in their beds.', 'I can hear all of them breathing. Every one. I will not stop listening.'],
  dragoon: ['The wyvern lowers her head before Tiziri, and fire runs along the old iron crown.', 'I was a child when they put this on me. It fits me now.'],
  juggernaut: ['Kerem sets his foot down. On both sides of him the ground rises, stone upon stone.', 'I was one wall, and it was not enough. Look. I have brothers.'],
  sage: ['Seydou closes his book. Above him the stars have moved, and they do not move back.', 'Sixty years I have read them. Tonight they were reading me.'],
  demonSwordsman: ['The sword screams in Aram\'s hand. He tightens his grip, and slowly it goes quiet.', 'You are hungry. I know. But I am the one who says when.'],
  tyrant: ['Edmund rises, and far off, at the keep, men stand to attention without knowing why.', 'I have judged for forty years. Now let me do it where the guilty can see me.'],
  vampireLord: ['The light burns red, and Vladislav\'s shadow arrives before he does.', 'I held one keep for three hundred years. I shall enjoy having two.'],
  hemomancer: ['Carmilla lifts the chalice, and in the sickrooms of the keep the fevers break.', 'I took an oath once, as a physician. It has outlived me. I am glad of that.'],
  nightstalker: ['A bell rings once from the old town across the hills, where no one has lived for years.', 'That was mine. It is telling me that I may stop watching over them, and watch over you.'],
  bloodGargoyle: ['Stone cracks along Gavril\'s shoulders, and falls, and there are wider wings beneath.', 'I stood still while they died. I shall never be so heavy again.'],
  dhampir: ['Dawn comes up. Klara stands in it with her eyes open, and it does not burn her.', 'He gave me the night, and she gave me the day. I will use both.'],
  warDrummer: ['Raiden strikes the drum once. The sound goes out over the hills, and it does not fade.', 'Forward. It was always the only beat. Now the dead can hear it too.'],
  geomancer: ['Far below, something very old turns over, and Tenzin smiles.', 'It knows my name. It says that it will not fall on anyone I love.'],
  bellWarden: ['The bronze bell tolls with no hand on it, and the ash of the old temple falls from it at last.', 'They heard it that time. All of them, wherever they are.'],
  falconer: ['The falcon rises straight up into the sun, and Aisling closes her eyes and still sees.', 'I am up there with her. I can see the whole war from here, and the way through it.'],
  banneret: ['Isolde plants the standard, and as far as it can be seen, people stop and stand straighter.', 'I kept thinking that someone would come and take it from me. It is mine to carry.'],
  astralSphinx: ['A second sky opens for a moment, and Nenet looks up at it, and it looks down.', 'I asked it who comes. It said: you do. Open the gate.'],
  mirageDancer: ['Zahara turns once. Her sisters turn with her, one on either side, made of light and dust.', 'There you are. We never finished the dance.'],
  plagueDoctor: ['Corvus takes off the mask. The air is clean, for as far as anyone can breathe it.', 'I know now what I did wrong. I could have saved them. I can save these.'],
  bombardier: ['Soren lights a fuse, and holds it, and watches it burn down without his hands shaking once.', 'Every grain weighed. This one is for the crew. Stand back.'],
  astrologer: ['The rings of Cyra\'s astrolabe turn by themselves, and seven stars go out of their places to follow.', 'They told me the sky could not be argued with. I have just won.'],
  inquisitor: ['The golden scales in Soraya\'s hand come level, and stay level, and shine like noon.', 'I have wondered for years if I had the right. That is my answer.'],
  seraph: ['All six of Gabriela\'s wings open, and the light goes through them and colours the ground.', 'I hear them praying. Not a day late. Not an hour. I am here.'],
  corsairSurgeon: ['The lamp fails. Tariq goes on working, and every stitch he sets gives light.', 'Father, I can see what I am doing. I can see all of it.'],
  harpooner: ['Frost runs down Siku\'s line from his hand to the barb, and the iron begins to sing.', 'Out on the ice you throw once. I have never felt so sure of a throw.'],
  seaReaver: ['Nakoa lifts the anchor over his head, and the air fills with the sound of surf on a reef.', 'That is my island. I can hear it. They are telling me to let go of nothing.'],
};

const AWAKE_AREAS: Area[] = ['highlands', 'forest', 'snow', 'desert', 'volcano', 'dungeon'];

const awakenScene = (kind: string, i: number): Scene => ({
  id: `awaken:${kind}`,
  title: `${UNITS[kind].name}: Awakening`,
  blurb: 'A hero awakens, and is more than they were.',
  moment: { kind: 'awaken', hero: kind },
  family: 'awaken',
  reveal: { kind: 'awaken', hero: kind },
  cast: {
    hero: { role: `unit:${kind}`, x: 285, facing: 'right', hidden: true },
    duchess: { role: 'duchess', x: 215, facing: 'right', hidden: true },
  },
  shots: [
    {
      look: AWAKE_AREAS[i % AWAKE_AREAS.length],
      cam: close('hero', 1.5),
      ...shoot('medium', 'hero', 'rack'),
      rays: true,
      fx: ['fadeIn', 'darken'],
      caption: 'Awakening',
      acts: [{ who: 'hero', enter: 285, from: 215 }],
      lines: [tell(AWAKE_LINES[kind][0])],
    },
    {
      cam: close('hero', 2),
      ...shoot('low', 'hero', 'pushIn', 'flash'),
      rays: true,
      fx: ['glow', 'flash'],
      cue: 'boom',
      acts: [{ who: 'hero', look: 1 }, { who: 'hero', pose: 'cast' }],
      lines: [say('hero', AWAKE_LINES[kind][1])],
    },
    {
      cam: close(['hero', 'duchess'], 1.5),
      fx: ['glow'],
      acts: [{ who: 'hero', look: 1 }, { who: 'duchess', enter: 215, from: 130 }],
      lines: [say('duchess', 'Mehh.'), tell('The light was slow to leave {hero}. No one there spoke until it had.')],
    },
  ],
});

/* ------------------------------------------------------------ a castle build */

interface Build {
  site: string;
  name: string;
  /** The scene's title, blurb and caption. */
  title: string;
  blurb: string;
  cap: string;
  /** The narrator on the finished building, and the mason's remark. */
  built: string;
  done: string;
  /** What the two builders say of it: the sawyer, the mason, the sawyer. */
  talk: [string, string, string];
  /** The closing line, before Duchess. */
  tail: string;
}

const BUILDS: Build[] = [
  {
    site: 'treasury', name: 'Treasury',
    title: 'The Vault Is Sealed',
    blurb: 'The Treasury is finished, and the keep\'s last coin has a door in front of it.',
    cap: 'Treasury built',
    built: 'The last stone of the Treasury went in at dusk. It had taken forty people and most of the autumn.',
    done: 'That is it, then. One door, and one key, and the ruler has the key.',
    talk: ['My mother\'s ring is in there. She gave it when the call went out.', 'So did half the valley. It is all written down, every ring.', 'Then let it buy something that holds.'],
    tail: 'The crowns were counted by lamplight. It was not a great sum. It was everything they had.',
  },
  {
    site: 'barracks', name: 'Barracks',
    title: 'Thirty Beds',
    blurb: 'The Barracks is finished, and no one who fights for the keep will sleep in the rain again.',
    cap: 'Barracks raised',
    built: 'The Barracks stood finished before the first frost, with a fire at each end and thirty beds between.',
    done: 'Thirty beds. I made them wide. Some of these people have not lain flat in a month.',
    talk: ['Thirty beds, and twenty-two to sleep in them.', 'Leave the other eight made up.', 'For the ones who are coming? Or for the ones who are gone?'],
    tail: 'No one answered. That evening somebody put a candle at the head of each empty bed.',
  },
  {
    // (FIX-RULES: the plot's building is the Reliquary since KEPT-RELICS; the scene tells of it, its site id kept)
    site: 'armoury', name: 'Reliquary',
    title: 'The Glass Is Set',
    blurb: 'The Reliquary is finished, and the relics of the keep are safe behind dragonfire glass.',
    cap: 'Reliquary built',
    built: 'The last pane of dragonfire glass was set in the Reliquary, and the masons stepped back from it.',
    done: 'There. A hammer will not break that. I tried it on a spare piece.',
    talk: ['This cup was my captain\'s. He drank from it the night before the river.', 'It is lit from above now. Anyone who comes in will see it.', 'Good. Then someone will ask whose it was.'],
    tail: 'They hung a lamp over every case, and wrote beneath each one the name of whoever had carried it.',
  },
  {
    site: 'mageTower', name: 'Mage Tower',
    title: 'A Light Above the Keep',
    blurb: 'The Mage Tower is finished, and its lamp can be seen from the far hills.',
    cap: 'Tower raised',
    built: 'The scaffold came down from the Mage Tower on a clear night, and the lamp at the top was lit.',
    done: 'It hums, if you put your hand on it. It did not do that when we laid the stones.',
    talk: ['Is it safe to stand this close?', 'It is safer to stand here than anywhere else in the valley.', 'Then I will bring the children to see it.'],
    tail: 'That week three families came in out of the dark. They had seen the light, and walked towards it.',
  },
  {
    site: 'stable', name: 'Stable',
    title: 'Straw and Warm Breath',
    blurb: 'The Stable is finished, and the horses that came back have a roof.',
    cap: 'Stable built',
    built: 'The Stable was roofed before the snow, and the horses were led in out of the wind, one at a time.',
    done: 'Six stalls. They have come a long way on bad ground. Let them stand.',
    talk: ['The grey will not go in. She keeps looking back at the road.', 'Her rider is not coming. Stay with her until she lies down.', 'I will sleep here tonight. I do not mind the straw.'],
    tail: 'By morning the grey had her head on the rider\'s old blanket, and Duchess was asleep beside her.',
  },
  {
    site: 'library', name: 'Library',
    title: 'What Was Carried Out',
    blurb: 'The Library is finished, and the books saved from the fallen keeps have a shelf.',
    cap: 'Library raised',
    built: 'The shelves of the Library were oiled and set, and the carts of books were brought up from the gate.',
    done: 'Nine keeps burned, and this is what people carried out of them. Mind the wet ones.',
    talk: ['This one is only a list of names. Someone ran through a fire with it.', 'Then give it the best shelf, where the light is good.', 'I found my grandfather in it. Look. He was a mason, too.'],
    tail: 'The lamps burned in the Library all that night. Nobody had asked anyone to come, and it was full.',
  },
  {
    site: 'chapel', name: 'Chapel',
    title: 'One Bell',
    blurb: 'The Chapel is finished, and there is a bell to ring for those who do not come home.',
    cap: 'Chapel raised',
    built: 'The Chapel stood finished, with plain glass in its windows and one small bell above the door.',
    done: 'It is a small bell. It was all the bronze we had. But listen to it.',
    talk: ['Who is it to ring for?', 'For the ones we lose. And at dawn, for the ones we did not.', 'Ring it now, then. We are all still here.'],
    tail: 'It was heard in the fields and along the wall. People stopped work, and counted, and were glad.',
  },
];

const buildScene = (b: Build): Scene => ({
  id: `castle:${b.site}`,
  title: b.title,
  blurb: b.blurb,
  moment: { kind: 'castle', site: b.site },
  family: 'castle',
  reveal: { kind: 'building', site: b.site },
  cast: {
    mason: { role: 'unit:peasant', x: 250, facing: 'right', hidden: true },
    sawyer: { role: 'unit:peasant', x: 310, facing: 'left', hidden: true },
    duchess: { role: 'duchess', x: 360, facing: 'left', hidden: true },
  },
  shots: [
    {
      look: 'highlands',
      cam: wide(290, 205),
      fx: ['fadeIn'],
      caption: b.cap,
      acts: [{ who: 'mason', enter: 250, from: 150 }, { who: 'sawyer', enter: 310, from: 440 }],
      lines: [tell(b.built), say('mason', b.done)],
    },
    {
      cam: close(['mason', 'sawyer'], 1.5),
      lines: [say('sawyer', b.talk[0]), say('mason', b.talk[1]), say('sawyer', b.talk[2])],
    },
    {
      cam: close(['sawyer', 'duchess'], 1.5),
      acts: [{ who: 'duchess', enter: 360, from: 450 }],
      lines: [tell(b.tail), say('duchess', 'Mehh.')],
    },
  ],
});

/* ------------------------------------------------------------ a boss changes form */

export interface Form {
  boss: string;
  /** The new form's name, on the title card under the boss's own (CINE-1110). */
  form: string;
  area: Area;
  /** The words of the boss's second form: the same as `PHASE2` in `bossPhases.ts` (a test holds them equal). */
  line: string;
}

export const FORMS: Form[] = [
  { boss: 'orcWarlord', form: 'The Warlord Unchained', area: 'warcamp', line: 'NO MORE WAITING! RED TUSK, BRING DOWN THAT WALL!' },
  { boss: 'lichKing', form: 'The Crown Unburied', area: 'graveyard', line: 'Rise, my broken legion! I have not given you leave to rest!' },
  { boss: 'boarKing', form: 'The Stampede Royal', area: 'plains', line: 'THE HERD DOES NOT STOP! I DO NOT STOP!' },
  { boss: 'forestBoss3', form: 'The Grove in Wrath', area: 'forest', line: 'The old grove wakes! Every root and thorn, to my spear!' },
  { boss: 'minotaurChampion', form: 'The Maze Made Flesh', area: 'temple', line: 'The walls close behind you! No one leaves the maze!' },
  { boss: 'hornedOgre', form: 'The Crag Awake', area: 'highlands', line: 'THE MOUNTAIN STILL STANDS! NOW IT FALLS ON YOU!' },
  { boss: 'demonLord', form: 'The Pit Unbarred', area: 'volcano', line: 'Burn, all of you! Let the pit stand open!' },
  { boss: 'oniKing', form: 'The Thunder Drum', area: 'shrine', line: 'HEAR THE DRUM! NO DAWN COMES AFTER THIS NIGHT!' },
  { boss: 'forgeTitan', form: 'White-Hot', area: 'forge', line: 'THE FURNACE BURNS WHITE! THE HAMMER FALLS!' },
  // (EIDOLON-TRIAL: each Eidolon in its own trial, its words from its trial's data)
  ...TRIALS.map((t) => ({ boss: t.boss.id, form: t.signatures[0].rage, area: t.land, line: t.phase.line })),
];

/** The beat before a boss's new form, slowed to half pace, then its words. About three seconds all told; the page holds the fight meanwhile. Once a save for each boss (the owner: "Boss cinematics only need to play once"). */
const SLOW_BEAT = 0.7;

/** CINE-1110: the cut-in names the boss and its new form on a title card as the light breaks, with a flash and a roar (the boss's growl,
 *  `bossSlash`), then its words. `name` is the boss's name as the fight calls it (a warchief's own); `look` the fighter it is drawn from. */
export const formScene = (f: Form, name = UNITS[f.boss]?.name ?? f.boss, look = f.boss): Scene => ({
  id: `form:${f.boss}`,
  title: `${name}: ${f.form}`,
  blurb: 'Wounded, the boss takes its second form, and the fight begins again.',
  moment: { kind: 'bossForm', boss: f.boss },
  family: 'form',
  short: true,
  cast: { boss: { role: `unit:${look}`, x: 290, facing: 'left', scale: 1.6, name } },
  shots: [
    { look: f.area, cam: close('boss', 1.5), to: close('boss', 2), ...shoot('low', 'boss', 'snapZoom', 'smash'), acts: [{ who: 'boss', pose: 'hurt' }], fx: ['darken'], cue: 'boom', hold: SLOW_BEAT, slow: 0.5 },
    {
      cam: close('boss', 2),
      ...shoot('dutch', 'boss', 'shake', 'flash'),
      acts: [{ who: 'boss', pose: 'cast' }],
      fx: ['flash', 'glow'],
      cue: 'bossSlash',
      title: { over: name, name: f.form },
      lines: [{ ...say('boss', f.line, 'shout'), secs: Math.min(3, lineSeconds(f.line)) }],
    },
  ],
});

/** The Warchief of the Dark Council (the Muster's last boss, `CHIEF_PHASE`), who may stand on any fighter's look: his cut-in is one for
 *  every warchief, drawn as an orc chieftain in the Scenes list and as the warchief himself in the fight (`warchiefForm`). */
export const WARCHIEF_FORM: Form = { boss: 'warchief', form: 'The Warchief Unbowed', area: 'warcamp', line: 'The Warchief does not kneel! To me, my Council!' };
export const warchiefForm = (name: string, look: string, area: Area): Scene => formScene({ ...WARCHIEF_FORM, area }, name, look);

/* ------------------------------------------------------------ the Last Oath: a set of five's mega move */

interface Oath {
  /** The set's id in `combos.ts` and its name (a test holds them equal). */
  set: string;
  name: string;
  area: Area;
  /** The caption of the first shot, and the full scene's blurb. */
  cap: string;
  blurb: string;
  /** One line from each of the five, in the order of the set's heroes, and one the five say together. */
  oaths: [string, string, string, string, string];
  shared: string;
}

const OATHS: Oath[] = [
  { set: 'holyOrder', name: 'The Holy Order', area: 'highlands', cap: 'Holy Order · Oath', blurb: 'Five who serve the light swear that no one behind them will be touched.',
    oaths: ['I have held a gate for forty winters. I will hold this.', 'Let their wounds be mine.', 'While this lamp is lit, no one is lost.', 'None of you will die alone. None of you will die.', 'I never swore to anything before. I swear to you.'],
    shared: 'Not one step back, and not one left behind!' },
  { set: 'arcaneCouncil', name: 'The Arcane Council', area: 'dungeon', cap: 'Arcane · Last Oath', blurb: 'Five who handle what should not be handled bind it together, once.',
    oaths: ['I swear by the fire. It goes where I send it.', 'The storm swears with me. Stand clear.', 'I have read this hour in the stars. We are in it.', 'I signed once in fear. I sign now with my eyes open.', 'I have seen this hour fail. Not this time.'],
    shared: 'Fire, storm, star, shadow, hour: answer us!' },
  { set: 'shadowClan', name: 'The Shadow Clan', area: 'forest', cap: 'Shadow Clan · Oath', blurb: 'Five who are seldom seen give their word where all can hear it.',
    oaths: ['One blade. One promise. Kept.', 'You did not see me come. See me stay.', 'With empty hands, I swear.', 'What I take from them, I give to you.', 'No contract. My word.'],
    shared: 'Unseen, unheard, unbroken!' },
  { set: 'fleet', name: 'The Black Fleet', area: 'snow', cap: 'Black Fleet · Oath', blurb: 'Five who came through the wreck swear by the sea that spared them.',
    oaths: ['The sea took my ship. It does not get you.', 'Twice drowned. I will not lose a third crew.', 'The deep let me go for this.', 'ANCHORED. LOADED. WILL NOT MOVE.', 'One shot each. Make them count.'],
    shared: 'All guns! For every hand we lost!' },
  { set: 'wildHunt', name: 'The Wild Hunt', area: 'forest', cap: 'Wild Hunt · Oath', blurb: 'Five of the wild wood swear to the hunt, and the wood hears them.',
    oaths: ['The pack has chosen. We run.', 'No chain tonight. Only teeth.', 'The oaks swear with me. Listen to them.', 'I have walked their path. It ends here.', 'Every wolf on the hill knows your names now.'],
    shared: 'One pack! One hunt! Run them down!' },
  { set: 'nightParade', name: 'The Night Parade', area: 'forest', cap: 'Night Parade · Oath', blurb: 'Five who are not quite of this world swear to stand for it.',
    oaths: ['I swear it in my own face, and no other.', 'By the mountain that taught me its name.', 'Look at me, all of you who came to burn us.', 'I will play until the last one of us is home.', 'Count us, if you can. We are all true.'],
    shared: 'Light the lanterns! Let them see who walks with us!' },
  { set: 'ironVanguard', name: 'The Iron Vanguard', area: 'highlands', cap: 'Vanguard · Oath', blurb: 'Five who have never given ground swear that they will take it.',
    oaths: ['I only stood, once. Now I walk.', 'There is no maze here. Only straight ahead.', 'For three good horses, and open ground.', 'ALL MY BLOOD! ALL OF IT! COME AND PAY!', 'A hundred men held once. We are enough.'],
    shared: 'Forward! Through them! Forward!' },
  { set: 'dreadCourt', name: 'The Dread Court', area: 'dungeon', cap: 'Dread Court · Oath', blurb: 'Five whom the living fear give judgement on those who came to burn the keep.',
    oaths: ['I have heard the case. The sentence is death.', 'Their hour is written. I have come to read it.', 'Feed, then. On them. Only on them.', 'I swear it. I will not fall down.', 'I was bound once. Now I bind.'],
    shared: 'The court has sat! The sentence falls!' },
  { set: 'bloodCourt', name: 'The Night Kin', area: 'dungeon', cap: 'Night Kin · Oath', blurb: 'The five of the blood swear their Last Oath beneath a rising blood moon.',
    oaths: ['I held my keep alone. I shall not hold this one alone.', 'One wound for all of them. One cup for all of us.', 'I ring no bell for them. Listen for wings.', 'I came too late once. I am here now.', 'My father\'s blood, my mother\'s light. Both are yours.'],
    shared: 'One blood, one night! Let the red moon rise!' },
];

/** The five, in a line-up: the cast of both versions (the page fills them with the five who cast the move). */
const FIVE = ['a', 'b', 'c', 'd', 'e'] as const;
const lineUp = (): Scene['cast'] => Object.fromEntries(FIVE.map((k, i) => [k, { role: `party:${i}` as const, x: 224 + i * 28, facing: 'right' as const }]));
const OATH_SECS = 1.8;

/** The fuller version, the first time a set fires: the line-up, then a line from each of the five (about ten seconds). */
const oathScene = (o: Oath): Scene => ({
  id: `oath:${o.set}`,
  title: `${o.name}: Last Oath`,
  blurb: o.blurb,
  moment: { kind: 'combo', set: o.set },
  family: 'oath',
  cast: lineUp(),
  shots: [
    { look: o.area, cam: wide(280, 205, 1), fx: ['fadeIn', 'darken'], caption: o.cap, cue: 'boom', hold: 1.2 },
    ...FIVE.map((k, i): Shot => ({
      cam: close(k, 1.5),
      acts: [{ who: k, pose: 'cast' }],
      lines: [{ who: k, text: o.oaths[i], secs: OATH_SECS }],
    })),
  ],
});

/** The short version, every later time: the line-up and the five swearing as one (about three seconds). The fight is held while it plays. */
const oathCut = (o: Oath): Scene => ({
  id: `oathcut:${o.set}`,
  title: `${o.name}: Last Oath (short)`,
  blurb: 'The five swear their Last Oath as one, in a few seconds.',
  moment: { kind: 'comboCut', set: o.set },
  family: 'oathcut',
  short: true,
  again: true,
  cast: lineUp(),
  shots: [
    { look: o.area, cam: wide(280, 205, 1), fx: ['darken'], caption: o.cap, hold: 1.2 },
    { cam: wide(280, 205, 1), to: wide(280, 200, 1.5), acts: FIVE.map((k) => ({ who: k, pose: 'cast' as const })), fx: ['flash', 'glow'], lines: [{ who: 'c', text: o.shared, secs: OATH_SECS }] },
  ],
});

/* ------------------------------------------------------------ the lot */

export const FAMILY_SCENES: Scene[] = [
  ...INTROS.map(introScene),
  ...CLEARS.map(clearScene),
  ...ALL_HEROES.map((k, i) => awakenScene(k, i)),
  ...BUILDS.map(buildScene),
  ...FORMS.map((f) => formScene(f)),
  formScene(WARCHIEF_FORM, 'The Warchief', 'orcChieftain'),
  ...OATHS.map(oathScene),
  ...OATHS.map(oathCut),
];

/** The sets' oaths, for the test that holds them to `combos.ts`. */
export const OATH_SETS: readonly { set: string; name: string }[] = OATHS;

/** The names of the families, for the Scenes list. */
export const FAMILY_NAMES: Record<string, string> = {
  intro: 'The armies on the march',
  firstBoss: 'The armies’ first bosses',
  clear: 'The armies’ last stands',
  awaken: 'Awakenings',
  earned: 'Heroes earned',
  castle: 'The castle going up',
  form: 'Bosses changing form',
  oath: 'The Last Oaths',
  oathcut: 'The Last Oaths, in short',
  bond: 'Bonds between heroes',
};
