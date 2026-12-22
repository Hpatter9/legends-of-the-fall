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
    title: 'The Wildwood: Trimmed',
    blurb: 'The Grove Spearlord falls, and the wood draws back from the road.',
    setup: 'The Grove Spearlord falls, and all through the wood the leaves come down at once.',
    last: 'CUT ME DOWN, THEN. THE GROVE WILL REMEMBER.',
    remark: 'The pipes have stopped. The roots are letting go of the road.',
    gloat: ['So will we. From now on we plant where we cut.', 'Leave his spear where it stands. This was his home.'],
    tail: 'The forest drew back to its old line. By spring the ash spear had put out leaves.',
  },
  {
    army: 'labyrinth', name: 'The Labyrinth', area: 'temple', boss: 'minotaurChampion', escort: 'mazeMino1',
    title: 'The Labyrinth: Solved',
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
    title: 'Golem Forge: Cooling',
    blurb: 'The Forge Titan falls, and the old furnace goes cold.',
    setup: 'The Forge Titan falls. The light in his chest fades from white to red.',
    last: 'FORGE... COOLING. WHO WILL... KEEP THE FIRE?',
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
  vael: ['An eclipse settles behind Vael’s crown. The torches bow towards him.', 'At last. A throne with adequate legroom.'],
  astrax: ['The star in Astrax’s chest burns brighter than the dawn.', 'The heavens remember.'],
  ilyra: ['The pieces of Ilyra’s halo turn as one. The old wounds close.', 'Death may lodge a complaint. I shall be busy.'],
  orrun: ['A forest stirs in Orrun’s antlers. Roots clasp the oldest stones.', 'Stand beside me.'],
  nyxara: ['Six futures shatter in Nyxara’s hands. She chooses a seventh.', 'This ending will do. For now.'],
  knight: ['Kwame held the outer gate for forty winters without questioning the king.', 'I feel three inches taller, and my pauldron seems to have doubled in acreage.'],
  samurai: ['He crossed the eastern strait bearing a single cold katana and a sacred vow.', 'The blade hums with cold fire. I shall attempt not to smile; it ruins my mystique.'],
  kunoichi: ['Moonlit slates and a whisper of wind are all she requires to work.', 'Now with forty percent more theatrical smoke and thirty percent less visibility.'],
  archer: ['She tracked quarry through the frozen passes where one high arrow outmatches three.', 'I believe I can now strike a copper farthing balanced on a badger\'s ear.'],
  wizard: ['His maiden spark flattened a barn; his second demolished the royal aviary.', 'Splendid! The flames are now violet, which usually denotes severe collateral damage.'],
  peasant: ['A rusty pitchfork, iron resolve, and twelve neighbours who all chose today.', 'Look at that! My pitchfork\'s got three shiny prongs and zero rust!'],
  ninjaMonk: ['He swore a solemn oath against cold steel, then swore an equal vow to triumph.', 'My fists are legally classified as battering rams now. Very tranquil.'],
  wanderer: ['She strolled off the king\'s highway at dusk and declined to name her birthplace.', 'A pleasant tingling in the fingertips. And my boots have stopped leaking.'],
  lightningMage: ['Thunderheads dog her wanderings, and neither storm nor scholar knows who leads.', 'Stand back! I am currently emitting enough static to power a small loom!'],
  kitsune: ['A cunning vixen spirit who learned kindness, and then learned to exploit it.', 'Ten out of ten for illumination, though it has made my fur dreadfully poofy.'],
  karasu: ['A winged spirit of the mountain crags, slow to wrath and delighted to dive.', 'Caw! Wingspan expanded, talons freshly whetted, ready to plunge!'],
  yamabushi: ['He meditated in a gale so biting it chiselled stone contours into his marrow.', 'The mountain breath roars in my lungs. Hold tightly to your headgear, lads.'],
  werewolf: ['The maiden full moon was forgiving; the second tore his breeches to rags.', 'A magnificent tingling behind the ears! Who wants to go for a brisk rampage?!'],
  minotaur: ['He navigated the labyrinth by the simple expedient of demolishing the masonry.', 'Horns are pointier! Forehead feels even more suitable for demolition!'],
  satyr: ['He pipes at rustic nuptials, and at border skirmishes when the coin is heavier.', 'A fresh set of brass reeds! Prepare yourselves for an ear-splitting jig!'],
  gorgon: ['She keeps her veil secure in town, unveiling only when pressed by rudeness.', 'The serpents are positively glowing. Do please avert your tender eyes, darlings.'],
  samuraiCommander: ['He defended a stone span with a hundred stalwarts against a thousand.', 'A taller staff! A stiffer weave! The regiment will rally in spotless order!'],
  paladin: ['He took the sacred mantle amidst the carnage and has fought the carnage since.', 'Radiant righteousness achieved! You may wish to don smoked spectacles!'],
  cleric: ['She asks no foolish questions of the wounded, inquiring only regarding tea.', 'The celestial light is lovely, but who is going to scrub the scorched floor?'],
  druid: ['The gnarled oaks obey her command whenever she remembers to ask politely.', 'Roots deepening, briars sharpening! Even the dandelion greens look ferocious!'],
  barbarian: ['He battles as though every fresh laceration were an affectionate promise.', 'AXE IS HEAVIER! VEINS ARE WIDER! VOCABULARY UNCHANGED!'],
  ranger: ['She conceals her spring snares in the dark and looses her shafts at daybreak.', 'Snares reset with tempered steel. Mind where you place your clumsy boots.'],
  warlock: ['He signed an eldritch document without bothering to read the fine print.', 'Clause nine unlocked! My patron sends his regards and a slightly hotter curse.'],
  illusionist: ['There is a phantom before you, another behind, and a third slipping off.', 'Now you see three of me, all exquisitely coiffed and equally lethal.'],
  gunslinger: ['A deliberate trigger pull, extraordinary reach, and not a grain wasted.', 'Rifling tightened, hammer polished. First one to blink gets ventilated.'],
  shambler: ['He cannot recall the details of his passing, and feels no urge to investigate.', 'Hrrngh. Fresh stitching on the elbow. Hrrngh. Very sprightly.'],
  rifleBot: ['Assembled for an ancient crusade that ended before its boiler was stoked.', 'NEW COGS FITTED. FIRING SPEED: INDISCREET.'],
  mercenary: ['He takes up arms for coin, though he harbours rigid professional standards.', 'My rates just doubled. You get what you pay for, majesty.'],
  mummy: ['Swaddled in three centuries of dry linen and an unresolved personal grudge.', 'Re-wound in finest ceremonial damask. Do try not to snag the trailing edge.'],
  buccaneer: ['He snags a backline shooter with a wink and cuts it down before the wink fades.', 'Shinier cutlass, wider hat, and double the swashbuckling swagger!'],
  wolfBard: ['A mournful dirge for the dying and a brisk jig for his companions.', 'A mournful minor key with seventy percent more baritone resonance! Awoo!'],
  beastmaster: ['The grey timber wolves answered her copper whistle and never departed.', 'The pack smells the blood of heroes. Heel, boys, until the horn sounds.'],
  kraken: ['He sailed with the great beast until it grew weary and coughed him ashore.', 'The abyssal depths surge within me! Anyone fancy a salt-water bath?'],
  lancer: ['A levelled spear, iron stirrups, and a destrier that ignores the king.', 'Spurs polished to a blinding glare! Clear the lane, you rabble on foot!'],
  reaper: ['Death is an administrative trade like any other, and he works the late watch.', 'The ledgers have been checked. Several names have moved up the queue.'],
  timeWitch: ['She cradles an unseen hourglass whose sands run backward on command.', 'I already enjoyed this promotion three minutes ago. Still quite nice, though.'],
  arcBlade: ['A clockwork champion built to blink into the press and discharge a thunderbolt.', 'Coils humming fit to split an oak! Mind the metal!'],
  dreadPirate: ['Drowned twice over, and bored to tears by the clammy repetition.', 'Risen with a fresh broadside in the spectral cannons! Anchors aweigh!'],
  siegeBot: ['Constructed to level granite curtain walls with mechanical indifference.', 'MORTAR BORE INCREASED BY FOUR INCHES. DAMAGE ASSURED.'],
  priestess: ['The radiant halo is functional; she knits deep hurts and raises bastions.', 'The aura expands! Stand within the golden circle and be preserved.'],
  dragoon: ['The wyvern queen sports her own iron diadem and never loses her stirrups.', 'Barnaby has sprouted crimson scales! Clear the skies or be roasted medium!'],
  juggernaut: ['A castle rampart that grew weary of stationary life and learned to march.', 'Mortar reinforced with enchanted lime. I am now officially a mountain range.'],
  sage: ['He contemplated the heavens so long the constellations began taking notes.', 'The cosmos has yielded another footnote! Highly destructive, and cited.'],
  demonSwordsman: ['He drinks what he cleaves, and the fiend bound in the iron drinks him.', 'The blade is howling with glee. Do ignore the ominous reddish vapour.'],
  tyrant: ['He governs by iron decree, shattering the insolent and rallying the ranks.', 'My imperial authority is officially doubled! Kneel with greater enthusiasm!'],
  vampireLord: ['Vladislav has held his red keep for four centuries, and has not once been late to a feast.', 'The blood runs thicker, and the cloak somehow longer. I approve of both.'],
  hemomancer: ['Carmilla pours a vintage no cellar has ever stocked, and never spills a drop.', 'The chalice brims over. Do not worry, darling; it is only slightly yours.'],
  nightstalker: ['Sorin keeps to the rafters of the crypt, and has never once been seen arriving.', 'Wings wider, eyes redder. You may now scream; I shall wait.'],
  bloodGargoyle: ['Gavril watched a cathedral rise from its first stone, and has opinions on the mortar.', 'The stone cracks and settles. I feel remarkably, unfashionably heavy.'],
  dhampir: ['Klara was born between the grave and the daylight, and has chosen her side.', 'Silver on the string, sun on my back. They should have run sooner.'],
  warDrummer: ['Raiden strikes the great drum before dawn, and the whole keep wakes ready.', 'The drum hums in my bones now. Louder, I think; louder!'],
  geomancer: ['Tenzin listens to the crags until they tell her where they would like to move.', 'The mountain nods. I shall try not to take it as permission to be smug.'],
  bellWarden: ['Kavi guards the bronze bell that tolls only for the guilty, and sleeps beside it.', 'It rings in the marrow now. Even the hills have gone quiet to listen.'],
  falconer: ['Aisling reads the glen by the flight of a single bird, and has never once been lost.', 'Wing and bow as one. Mind your hats; she stoops from a great height.'],
  banneret: ['Isolde plants the standard, and the whole rampart straightens behind it.', 'The guidon is heavier now, and I carry it more lightly. Let them see it from the far wall.'],
  astralSphinx: ['Nenet sets one paw in a star-rift, and the constellations lean in to hear her riddle.', 'The sky has answered at last. It was never very good at keeping secrets.'],
  mirageDancer: ['Zahara turns once on the sand, and for a moment there are seven of her to bow.', 'Now you see me, and now you see her, and now the sirocco does the rest.'],
  plagueDoctor: ['Corvus swings the censer, and a green hush settles over the keep.', 'Crows and ash: the prescription is the same, but the dose is better.'],
  bombardier: ['Soren packs the last shell and lights the fuse with a grin that has never once been sensible.', 'Wider shells, longer fuses and a much bigger hat. Stand well back!'],
  astrologer: ['Cyra holds up her astrolabe, and the planets begin to line up for her.', 'The stars were always going to say yes. I only had to ask in the right order.'],
  inquisitor: ['Soraya lowers her brow, and the sun itself leans in to hear the verdict.', 'The scales are mine to hold, and the light will do the rest.'],
  seraph: ['Gabriela unfolds her wings, and the shadows of the keep stand a little taller for the light.', 'Mercy is not weakness. Stand behind me and watch it work.'],
  corsairSurgeon: ['Tariq rolls up his sleeves and sets down his saw, and the ship goes quiet for his work.', 'The rum is for the patients. Mostly. Hold still and trust the sawbones.'],
  harpooner: ['Siku coils the line over his arm and looks out to the horizon, where something very large waits.', 'The deep has been watching me, and now I am ready to be seen back.'],
  seaReaver: ['Nakoa sets his anchor on the stone, and the sea itself seems to hold its breath.', 'The hull breaks. The tide turns. And I am the one who still stands in the surf.'],
};

const AWAKE_AREAS: Area[] = ['highlands', 'forest', 'snow', 'desert', 'volcano', 'dungeon'];

const awakenScene = (kind: string, i: number): Scene => ({
  id: `awaken:${kind}`,
  title: `${UNITS[kind].name}: Awakening`,
  blurb: 'A hero awakens: radiant light, a heightened presence and a dry observation.',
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
      lines: [say('duchess', 'Mehh.'), tell('The light took a long moment to leave {hero}, as if it liked the company.')],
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
  /** The roof argument: the sawyer, the mason, the sawyer. */
  roof: [string, string, string];
  /** The closing line, before Duchess. */
  joke: string;
}

const BUILDS: Build[] = [
  {
    site: 'treasury', name: 'Treasury',
    title: 'The Vault Arises',
    blurb: 'The master builders complete the Treasury and enter into an intricate debate concerning the rafters.',
    cap: 'Treasury built',
    built: 'Following an immense quantity of percussive carpentry, the Treasury finally stood upright.',
    done: 'Right then, that is the royal strongbox completed to the plans.',
    roof: ['The ridge beam has a noticeable fourteen-degree list to port.', 'It is not a flaw, it is an architectural flourish representing fiscal agility.', 'It is an architectural funnel directing rainwater straight into the sovereign\'s coin bags.'],
    joke: 'The crowns were counted three times. The total grew by forty pence on the third attempt.',
  },
  {
    site: 'barracks', name: 'Barracks',
    title: 'The Bunks Arranged',
    blurb: 'The builders complete the Barracks and begin an exhaustive inquest regarding the timber quality.',
    cap: 'Barracks raised',
    built: 'After three solid weeks of energetic sawing, the new barracks was declared habitable.',
    done: 'There we are! Bunks for thirty heroes, provided they sleep on their sides.',
    roof: ['You have constructed the front door three inches narrower than the knight\'s shoulders.', 'It encourages graceful posture and discourages unannounced loitering.', 'It ensures the barbarian will inevitably remove the entire jamb with his hip.'],
    joke: 'Sufficient lodging exists for everyone, provided none of the occupants harbour conflicting grudges.',
  },
  {
    // (FIX-RULES: the plot's building is the Reliquary since KEPT-RELICS; the scene tells of it, its site id kept)
    site: 'armoury', name: 'Reliquary',
    title: 'The Glass Sealed',
    blurb: 'The builders finish the Reliquary and immediately disagree on the structural integrity of the roof.',
    cap: 'Reliquary built',
    built: 'With a final, very careful salvo of mallet blows, the keep\'s new reliquary was proudly glazed.',
    done: 'Behold! Every relic of the keep now rests behind dragonfire glass, on a cushion of its own.',
    roof: ['The western rafter groans whenever a brisk westerly breeze touches the shingles.', 'That is the natural flexibility of seasoned highland pine, you uncultured apprentice.', 'That is the sound of eighty square yards of slate preparing to descend upon the glass.'],
    joke: 'Every case has been meticulously labelled. Unfortunately, the labels were locked inside the cases.',
  },
  {
    site: 'mageTower', name: 'Mage Tower',
    title: 'The Spire Completed',
    blurb: 'The craftsmen complete the Mage Tower and wonder why the stairs spiral counter-clockwise.',
    cap: 'Tower raised',
    built: 'After the scaffolding collapsed twice, the arcane spire finally reached the clouds.',
    done: 'That is the wizard\'s aerie finished. Try not to touch the glowing masonry.',
    roof: ['The pinnacle appears to be three yards further east than the foundations.', 'It leans into the astral prevailing winds! It is deeply sophisticated engineering!', 'It looks like an exceptionally confused stone parsnip trying to climb into the sky.'],
    joke: 'The spire stands considerably taller than the blueprints indicated. The masonry blamed the clouds.',
  },
  {
    site: 'stable', name: 'Stable',
    title: 'The Stalls Partitioned',
    blurb: 'The carpenters finish the Stable, and Duchess conducts a rigorous architectural inspection.',
    cap: 'Stable built',
    built: 'Following substantial excavation of old manure, the expanded stables were pronounced complete.',
    done: 'Stalls for six heavy chargers and adequate loft space for thirty bales of sweet meadow hay.',
    roof: ['The manger partition has been installed back to front.', 'The horses will simply have to learn to turn their heads the other direction while chewing.', 'The horses will chew through your pine divider before midday tomorrow.'],
    joke: 'Duchess completed an exhaustive walk-through and formally approved the quality of the latch timber.',
  },
  {
    site: 'library', name: 'Library',
    title: 'The Shelves Plumbed',
    blurb: 'The stonemasons finish the Library and immediately dispute how much noise is permitted.',
    cap: 'Library raised',
    built: 'With the final oak shelves dovetailed into place, the Great Library welcomed the royal tomes.',
    done: 'A sanctuary of profound learning, perfectly plumb and reasonably dust-resistant.',
    roof: ['The skylight is situated directly above the ancient illuminated manuscripts.', 'Natural illumination is paramount for close scholarly perusal!', 'The first autumn downpour will reduce the royal history to soggy blue porridge.'],
    joke: 'Strict silence is politely requested throughout the archives. The recommendation is utterly ignored.',
  },
  {
    site: 'chapel', name: 'Chapel',
    title: 'The Belfry Mounted',
    blurb: 'The master builders complete the Chapel and critique the acoustics of the new chime.',
    cap: 'Chapel raised',
    built: 'After careful placement of the stained glass, the castle chapel stood consecrated and serene.',
    done: 'That is the sanctuary complete. Pews are sanded smooth, with minimal splinters.',
    roof: ['The bellrope hangs directly across the central aisle at eye level.', 'It ensures the congregation remains alert and appropriately humble during the entrance hymn.', 'It ensures the paladin will bang his head every Sunday morning without fail.'],
    joke: 'A modest brass bell has been suspended. Its tone is small, but remarkably persistent.',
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
      lines: [say('sawyer', b.roof[0]), say('mason', b.roof[1]), say('sawyer', b.roof[2])],
    },
    {
      cam: close(['sawyer', 'duchess'], 1.5),
      acts: [{ who: 'duchess', enter: 360, from: 450 }],
      lines: [tell(b.joke), say('duchess', 'Mehh.')],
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
  { boss: 'orcWarlord', form: 'The Warlord Unchained', area: 'warcamp', line: 'WAAAGH! ENOUGH SKULKING! BRING DOWN THE PALISADE!' },
  { boss: 'lichKing', form: 'The Crown Unburied', area: 'graveyard', line: 'Rise, my shattered retainers! Rest is forbidden!' },
  { boss: 'boarKing', form: 'The Stampede Royal', area: 'plains', line: 'OUT OF MY WAY, TWO-LEGGED ACORNS!' },
  { boss: 'forestBoss3', form: 'The Grove in Wrath', area: 'forest', line: 'The ancient timber awakes! Taste the briar\'s edge!' },
  { boss: 'minotaurChampion', form: 'The Maze Made Flesh', area: 'temple', line: 'The labyrinth shuts behind you! All exits are bricked!' },
  { boss: 'hornedOgre', form: 'The Crag Awake', area: 'highlands', line: 'THE CRAG DOES NOT CRUMBLE! TASTE THE BOULDER!' },
  { boss: 'demonLord', form: 'Clause Nine', area: 'volcano', line: 'Burn, impudent mortals! Clause nine is invoked!' },
  { boss: 'oniKing', form: 'The Thunder Drum', area: 'shrine', line: 'HEAR THE ROAR OF THE MIDNIGHT THUNDER DRUM!' },
  { boss: 'forgeTitan', form: 'White-Hot', area: 'forge', line: 'THE FURNACE RUNS WHITE-HOT! HAMMERS DESCEND!' },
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
  blurb: 'A formidable boss assumes its second phase with explosive slow-motion fury.',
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
  { set: 'holyOrder', name: 'The Holy Order', area: 'highlands', cap: 'Holy Order · Oath', blurb: 'The five holy champions unleash their ultimate covenant, each swearing in solemn unison.',
    oaths: ['I stand before the breach once more. Mind the shield.', 'I swear upon the altar, and I mean every syllable.', 'I swear to mend the fallen, though I do it with a sigh.', 'The celestial light endures! Stand in its warmth!', 'I was merely strolling past. Very well, let us scrap.'],
    shared: 'By sacred radiance and stout shield, we stand as one!' },
  { set: 'arcaneCouncil', name: 'The Arcane Council', area: 'dungeon', cap: 'Arcane · Last Oath', blurb: 'The Arcane Council invoke their grand synthesis, with appropriately volatile results.',
    oaths: ['I swear upon the flame! Nothing is currently melting!', 'I swear with a thunderclap! Rubber soles on, everyone!', 'I swear by the stars! The sums have been checked twice!', 'I swear upon the dark contract! Terms and conditions apply!', 'I swore this identical oath next Tuesday! Keep up!'],
    shared: 'By star, storm, and eldritch fire, the cosmos bends!' },
  { set: 'shadowClan', name: 'The Shadow Clan', area: 'forest', cap: 'Shadow Clan · Oath', blurb: 'The Shadow Clan strike from the mist, swearing their silent covenant.',
    oaths: ['My cold steel bears witness. Silence falls.', 'You will neither see me arrive nor hear me swear.', 'I take this solemn pledge. No blades required.', 'Caw! That signifies hearty feathered agreement!', 'I swear upon the contract, provided the fee is paid.'],
    shared: 'Unseen in darkness, unbroken in resolve, we strike together!' },
  { set: 'fleet', name: 'The Black Fleet', area: 'snow', cap: 'Black Fleet · Oath', blurb: 'The buccaneers and sea-dogs declare their sovereign covenant on dry land.',
    oaths: ['Yo ho, you landlubbers! The tide answers our call!', 'I swear upon the plume of my finest feathered tricorn!', 'Aye! By the salt spray and the roaring undertow!', 'OATH LOADED. BROADSIDE PRIMED.', 'I swear! Make it snappy, the tide waits for no man!'],
    shared: 'One flag, one broadside, and no quarter given!' },
  { set: 'wildHunt', name: 'The Wild Hunt', area: 'forest', cap: 'Wild Hunt · Oath', blurb: 'The wild beasts and wardens howl their ancestral promise to the moon.',
    oaths: ['The timber pack roars beside me! The hunt begins!', 'Awoooo! Indeed, that constitutes a binding oath!', 'I swear by ancient roots and the bitter winter frost!', 'I swear upon the hunter\'s notch. Steady and quiet.', 'I swear, and here is a jaunty four-part ballad to prove it!'],
    shared: 'One pack, one fang, one relentless pursuit across the heather!' },
  { set: 'nightParade', name: 'The Night Parade', area: 'forest', cap: 'Night Parade · Oath', blurb: 'The mountain spirits and yokai assemble under glowing lanterns to unleash their pact.',
    oaths: ['I swear upon nine velvet tails. Mischief is guaranteed.', 'I swear upon the crags! Mind the descending gale!', 'Look me in the eye. I swear, and stone endures.', 'I swear upon the sacred flutes! Pass the rice wine!', 'I swear! Or perhaps I am a charming illusion? Guess!'],
    shared: 'A hundred lanterns, a thousand spirits, one midnight parade!' },
  { set: 'ironVanguard', name: 'The Iron Vanguard', area: 'highlands', cap: 'Vanguard · Oath', blurb: 'The heavy bulwarks plant their shields and swear an immovable oath of iron.',
    oaths: ['I swear upon the granite! Nothing budges this line!', 'I swear upon my horns! Straight through the centre!', 'Couched and ready! Point first into the fray!', 'I SWEAR AT AN ALARMINGLY DEAFENING VOLUME!', 'By imperial decree, the line holds! Forward, dogs!'],
    shared: 'Shoulder to iron shoulder, we break the oncoming storm!' },
  { set: 'dreadCourt', name: 'The Dread Court', area: 'dungeon', cap: 'Dread Court · Oath', blurb: 'The tyrants and denizens of the crypt swear their final, binding court verdict.',
    oaths: ['I swear! The sentence is passed without appeal!', 'I swear! The harvest is long overdue on this field!', 'I swear! Purgatory is shockingly overbooked today!', 'Hrrngh. Sworn upon my spare tibia. Hrrngh.', 'I swore this covenant three dynasties ago. Still applies.'],
    shared: 'The court convenes, the ledgers open, and the sentence falls!' },
  { set: 'bloodCourt', name: 'The Night Kin', area: 'dungeon', cap: 'Night Kin · Oath', blurb: 'The five of the blood swear their Last Oath beneath a rising blood moon.',
    oaths: ['I swear upon four centuries of red wine and older grudges.', 'I swear! Do mind the chalice; it spills on its own.', 'I swear from the rafters. You will not see me say it.', 'Sworn in stone. I shall be here at dawn, and long after.', 'I swear with silver on the string. They did say I was half the problem.'],
    shared: 'One blood, one night, and a moon that answers us!' },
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
