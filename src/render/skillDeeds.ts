// BATTLE-FX step C (docs/notes/battle-fx.md): what a skill's caster does, so it can be shown as well as what it does to whom it strikes: one
// painted picture for each kind of deed, in the colour of the skill's element. Pure data: no Pixi, no DOM.
//
// A run or a leap (its streak), a blink (its smoke) and a shot or shell out of the sky are drawn from the fight's own events, whatever the
// skill, and so need no word here.

import type { Element } from './fxRules';

export type Deed =
  | 'wave' // a shock rolls out over the ground round the caster (a slam, a roar, a drum)
  | 'whirl' // a blade carried right round the caster
  | 'beam' // a rope of power from the caster to each it strikes (a drain, a breath, a gaze)
  | 'hook' // a hook on its line from the caster to each it strikes
  | 'shot' // its element's missile, thrown at each it strikes
  | 'flurry' // blow upon blow on the struck
  | 'cut' // one stroke of the caster's weapon
  | 'guard' // a shield stood up before each it covers
  | 'rise' // strength going up through each it lifts
  | 'mark' // a sign struck over the head of each it curses or judges
  | 'call' // a circle on the ground, for what is called up or laid down
  | 'cloud' // smoke, ink or rot thrown up round the caster
  | 'song' // notes on the air
  | 'bind' // straps pulled tight round each it holds
  | 'burst'; // no more than the run, the shell or the burst that the fight's own events show

const list = (names: string): string[] => names.split('|').map((n) => n.trim());

const BY_DEED: Record<Deed, string[]> = {
  wave: list(`Ground Slam|Horned Shove|Kanabo Smash|Crushing Slam|Forge Hammer|Shard Burst|Shard Storm|Crownfall|Rootquake|Broken Halo|Wind Gust|Bellow|Grounding|
    Earthquake|Tunnel Strike|Undertow|Bull Rush|Breaker Rush|Anchor Slam|Gargoyle Crash|Echoing Toll|Sanctuary Wings|Overload|Flak Burst|Gale Vault|Censer Swing|Halo Dive|
    Flood|Voltage Blink|Blast Jump|Jump|Dirge|Soul Nova`),
  whirl: list('Whirlwind|Reap|Hellblade Sweep|Lance Sweep|Whirling Veils|Phalanx Sweep|Eclipse Cleave'),
  beam: list(`Hex|Soul Siphon|Petrifying Gaze|Serpent Bite|Star Hunger|Blood Chalice|Puppet Strings|Sanguine Lash|
    Riddling Glance|Echolocation|Gravity Well|Rewind|Trade Places`),
  hook: list(`Grappling Hook|Soul Snare|Lodestone Pull|Gaff Hook|Barbed Harpoon|Whaler's Reel|Abduct|Grappling Extraction|Chains of Judgement|Thorn Whip|Scourge|Condemn`),
  shot: list(`Shuriken Fan|Pinning Shot|Double Shot|Fire Bolt|Acid Flask|Fox Wisps|Feather Darts|Phantasmal Blade|Fan the Hammer|Skip Shot|Bile Spit|Burst Fire|
    Pistol Shot|Barbed Arrow|Hourglass Bolt|Grapeshot|Fate Shard|Comet Lance|Smite|Flensing Throw|Quick Bolt|Silver Stake|Star Dart|Falcon Stoop|Roll the Bones|Sacred Flame|
    Dragon Breath|Starbreath|Dead Eye|Suppressing Fire`),
  flurry: list('Thousand Fists|Tusk Flurry|Rend|Stillness Palm'),
  cut: list(`Ravage|Kesa Cut|Reckless Swing|Butting Horns|Pitchfork Jab|Ringing Staff|Tomb Rot|Static Edge|Infernal Brand|Granite Fist|Drum Strike|Banner Jab|Crag Staff|
    Veil Flick|Radiant Thrust|Impaling Thrust|Command Strike|Dirty Trick|Bounty Hunt|Holy Challenge|Saint’s Spear|Unmake|Sic 'Em|Pilfer`),
  guard: list(`Shield Wall|Hold the Line|Hold Fast|Parry Stance|Spirit Ward|Sanctuary|Aura of Protection|Warding Bond|Solar Aegis|Heartwood|Living Sanctuary|Barrier Drone|
    Guardian Angel|Scale Ward|Arcane Ward|Siege Mode|Stone Slumber|Sanctuary Vault|Spear Wall|Wall of Stone|Turning Wind|Quarantine Line`),
  rise: list(`War Banner|Blood Fury|Blood Price|Shift|Treeform|Fox Guise|Devour|Plant the Standard|Font of Wisdom|Mend the Pack|Unburied Mercy|Marching Cadence|Purging Scales|
    Benediction|Healing Word|Flask Toss|Holy Light|Sawbones Triage|Stolen Tomorrow|Wheel About|Step of the Wind|Retrograde Orbit|Boarding Swing|Crimson Mist`),
  mark: list(`Fox Charm|Possession|Mark for Coin|Curse of Weakness|Judgement|Blazing Edict|Riddle of Repulsion|Talon Snare`),
  call: list(`Summon Imps|Raise Dead|Call of the Wild|Call Treant|Bound Soul|Mirror Image|Snare Trap|Spike Field|Temporal Surge`),
  cloud: list('Rotting Touch|Ink Cloud|Smoke Bomb'),
  song: list('Pipes of Pan|Pied Piper|Change the Tune|Countercharm|Thunder Beat|Bronze Peal'),
  bind: list('Binding Wraps|Stone Garden'),
  burst: list(`Chain Lightning|Spark|Iaido|Shadow Step|Dive|Lance Charge|Shield Rush|Gore Charge|Crimson Lunge|Mist Step|Dusk Dive|Rift Pounce|Dune Swap|Crow Step|Grapple Vault|Standard Charge|
    Tectonic Shove|Meteor|Wildfire|Hellfire|Foxfire|Magma Burst|Volley|Starfall|Broadside|Powder Keg|Shell Barrage|Concussion Mortar|Firebomb Line`),
};

/** Each skill's deed, by its fixed key. A skill not here (an ultimate, a king's spell) keeps the show it has. */
export const SKILL_DEED: Readonly<Record<string, Deed>> = Object.fromEntries((Object.keys(BY_DEED) as Deed[]).flatMap((d) => BY_DEED[d].map((n) => [n, d])));
export const deedOf = (name: string): Deed | undefined => SKILL_DEED[name];

/** How large the caster's wave or whirl is where it is not one: about its reach on the ground. */
const DEED_SIZE: Readonly<Record<string, number>> = {
  Bellow: 1.5, Earthquake: 1.5, Reap: 1.5, Undertow: 1.8, Dirge: 1.8, 'Soul Nova': 1.8, 'Broken Halo': 1.4, Flood: 1.4, 'Butting Horns': 0.8, 'Bull Rush': 0.85, 'Lance Sweep': 0.85, 'Temporal Surge': 1.6, 'Rotting Touch': 1.3,
};
export const deedSize = (name: string): number => DEED_SIZE[name] ?? 1;

/** The colour the pale pictures are painted in, by the element. */
export const DEED_TINT: Record<Element, number> = {
  fire: 0xffa850, ice: 0x9ce8ff, lightning: 0xb4c2ff, light: 0xffe596, dark: 0xc096ff, forest: 0xa0e878, poison: 0xc4ec54, earth: 0xeecb98, wind: 0xd8f8f2, blood: 0xff7e74,
};
/** Skills whose colour is not their element's: the drains run red, steel guards are steel, gold is gold. */
const OWN_TINT: Readonly<Record<string, number>> = {
  'Soul Siphon': 0xff5a62, 'Blood Chalice': 0xff5a62, 'Shield Wall': 0xd8dde8, 'Hold the Line': 0xd8dde8, 'Hold Fast': 0xd8dde8, 'Parry Stance': 0xe8f2ff, 'Spear Wall': 0xe6cfa0, 'Siege Mode': 0xc4ccd8, 'Mark for Coin': 0xffd34a,
  'War Banner': 0xffb84a, 'Fox Charm': 0xff9ad8, 'Smoke Bomb': 0xb4b0c0, 'Ink Cloud': 0x5a4c78, 'Binding Wraps': 0xf2e2bc, 'Stone Garden': 0xc8c4bc, 'Blood Fury': 0xff5a4a, 'Blood Price': 0xff4a56, 'Holy Light': 0xfff0b8,
};
export const deedTint = (name: string, el: Element): number => OWN_TINT[name] ?? DEED_TINT[el];

/** Which deeds are drawn on the caster alone, on each it strikes, and on each friend it helps (the caster, where it helps no other). */
export const DEED_ON: Record<Deed, 'self' | 'struck' | 'helped' | 'none'> = {
  wave: 'self', whirl: 'self', call: 'self', cloud: 'self', song: 'self', beam: 'struck', hook: 'struck', shot: 'struck', flurry: 'struck', cut: 'struck', mark: 'struck', bind: 'struck', guard: 'helped', rise: 'helped', burst: 'none',
};
/** What is thrown where it is not the element's own missile: arrows and bolts of steel, and a gun's small quick fire. */
const THROWN_AS: Readonly<Record<string, { clip: 'arrow' | 'ball' | 'dart' | 'gust'; size: number; rounds?: number }>> = {
  'Pinning Shot': { clip: 'arrow', size: 1.1 }, 'Double Shot': { clip: 'arrow', size: 0.9, rounds: 2 }, 'Barbed Arrow': { clip: 'arrow', size: 1 }, 'Quick Bolt': { clip: 'arrow', size: 0.85 }, 'Silver Stake': { clip: 'arrow', size: 1.2 },
  'Flensing Throw': { clip: 'arrow', size: 1.2 }, 'Shuriken Fan': { clip: 'arrow', size: 0.7 }, 'Fan the Hammer': { clip: 'ball', size: 0.42, rounds: 3 }, 'Skip Shot': { clip: 'ball', size: 0.45 }, 'Burst Fire': { clip: 'ball', size: 0.4, rounds: 3 },
  'Pistol Shot': { clip: 'ball', size: 0.5 }, Grapeshot: { clip: 'ball', size: 0.45, rounds: 2 }, 'Suppressing Fire': { clip: 'ball', size: 0.4, rounds: 4 }, 'Dead Eye': { clip: 'ball', size: 0.6 },
  // (a breath: ball upon ball of fire)
  'Dragon Breath': { clip: 'ball', size: 1.05, rounds: 5 }, Starbreath: { clip: 'ball', size: 1.05, rounds: 5 },
};
export const thrownAs = (name: string): { clip: 'arrow' | 'ball' | 'dart' | 'gust'; size: number; rounds?: number } | undefined => THROWN_AS[name];
/** How long a thrown deed is on its way (ms): quick, as the blow has already landed in the fight. */
export const DEED_FLY_MS = 150;

/** At most so many are drawn at once for one cast (fewer on the battery saver). */
export const deedMost = (saver: boolean): number => (saver ? 2 : 5);
