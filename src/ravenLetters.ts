// RAVENS (docs/design/ravens.md, stage 1 in docs/notes/ravens-1.md): the heroes' replies to the keep's ravens, in their own voices. Each
// hero answers in four stages as its pleas come in: ignored (the raven comes back with nothing, or as good as nothing), read (the letter
// has been read), considering (the hero is weighing it), coming (it answers your call). And now and then a raven is lost on the way:
// flavour only, never a change to the odds (the owner's call). Each hero has a home land, where its raven flies. Words only, for stage 2's
// Rookery and stage 3's letters; nothing in the sim reads this. Pure: no Pixi, no DOM.

import type { Area } from './sim/board';

/** The four stages of a hero's reply, in order. */
export const LETTER_STAGES = ['ignored', 'read', 'considering', 'coming'] as const;
export type LetterStage = (typeof LETTER_STAGES)[number];

export interface HeroLetters {
  /** The land its raven flies to. */
  land: Area;
  /** Its reply at each stage, in `LETTER_STAGES`' order. */
  lines: readonly [ignored: string, read: string, considering: string, coming: string];
}

/** Every hero's replies, by kind (`ALL_HEROES`). */
export const HERO_LETTERS: Readonly<Record<string, HeroLetters>> = {
  knight: { land: 'highlands', lines: [
    'The raven came back with a scrap of tabard. Kwame was on watch and could not be spared.',
    'Your letter is read, and kept in my gauntlet. A wall does not move until it is sure where it is needed.',
    'I have asked my captain for leave. He asked who would hold the gate. I said: a keep is a bigger gate.',
    'I come. Make room on your front line, and point me at whatever is hitting hardest.',
  ] },
  samurai: { land: 'shrine', lines: [
    'The raven returned with a single cherry petal. Kenji is at his meditation and does not break it.',
    'I have read your words twice. A blade drawn in haste is a blade drawn badly.',
    'The sea is calm and my sword is restless. Tell me: do your foes stand still long enough to duel?',
    'I will cross the water. Keep a quiet corner for the mornings, and a loud one for the fights.',
  ] },
  kunoichi: { land: 'shrine', lines: [
    'The raven came back with its message untouched. Then it noticed the knot was not its own.',
    'Read. Burned. Remembered. That is how I keep letters.',
    'I have watched your keep from three rooftops. Your guards look up too rarely. I like that in a client.',
    'Leave a window open. Not the front gate. I will be inside before you have finished reading this.',
  ] },
  archer: { land: 'highlands', lines: [
    'The raven came back tired. Natsu was out on the high crags and saw it coming a mile off, then went back to her hunt.',
    'I read it from a ledge with the wind at my back. Your seal has a good shape. Easy to hit.',
    'Tell me where your highest tower is. I do not fight from anywhere else.',
    'I come with a full quiver and no patience for low ground. Find me a hill.',
  ] },
  wizard: { land: 'volcano', lines: [
    'The raven came back singed and in a very bad mood. Ravi apologises, mostly.',
    'Your letter caught fire before I finished it. I finished it anyway. From memory.',
    'Do you have room for a man who sets things alight? I ask because the last keep did not.',
    'I am on my way. If you smell smoke, that is me, and also possibly the road.',
  ] },
  peasant: { land: 'plains', lines: [
    'The raven came back with a turnip. Minh thanks you, but the harvest will not bring itself in.',
    'Read it out to the whole village. They want to know if the keep pays in bread.',
    'We have talked it over at the well. Ten of us would come. I am the one who can find a pike.',
    'The harvest is in and the pikes are sharp. The commons answer the keep. Feed us, and we hold.',
  ] },
  ninjaMonk: { land: 'shrine', lines: [
    'The raven returned with a folded paper: a drawing of a closed fist. Jiro keeps his vow of quiet.',
    'Read in silence, as all things are. My answer will also be quiet. For now.',
    'One strike, then another, then another. I am counting how many your foes will need.',
    'The vow allows a journey. I break my silence once: yes.',
  ] },
  wanderer: { land: 'forest', lines: [
    'The raven came back smelling of hops. Rhian is mid-brew and cannot be moved without ruining a batch.',
    'Got your letter. Read it by the fire with something warm. Very persuasive, the warm thing.',
    'I have been on the Long Road twenty years. What is one more road to a keep, I ask myself, and the brew says go.',
    'Packing the good bottles. Tell your healers to keep their hands off them. I will share. Eventually.',
  ] },
  lightningMage: { land: 'highlands', lines: [
    'The raven came back with its feathers standing on end. Malia does not answer letters during a storm.',
    'Read between flashes. Your keep sits under a fine stormy sky. I noticed.',
    'Mark the foe, then light the mark. Do your heroes stand clear of things? Ask them to.',
    'The storm turns towards the keep. So do I. Keep your armour off the walls.',
  ] },
  kitsune: { land: 'shrine', lines: [
    'The raven came back carrying a different message, in your own hand, that you did not write.',
    'I read it wearing your face. It was a strange way to read a letter. Very flattering.',
    'Kohaku has many faces and one curiosity. Your keep has been on all of them lately.',
    'I am coming. You may already have met me. Count your cooks.',
  ] },
  karasu: { land: 'shrine', lines: [
    'The raven came back missing its message and one tail feather. Kurogane admires its own handiwork.',
    'Read it after I took it. A raven carrying a letter is very easy to rob. Tell yours.',
    'You want a thief on your side? Everyone does, until they count the spoons.',
    'I come. Your spoons are safe. Your foes\' are not.',
  ] },
  yamabushi: { land: 'highlands', lines: [
    'The raven was blown back the way it came. Kazan was testing the wind and did not see it.',
    'The gale brought your letter to me by itself. I took that as a sign worth reading.',
    'Arrows turn on a strong wind. Do yours come at you often? I could make them reconsider.',
    'The mountain releases me. I ride the gale to your keep; open the high windows.',
  ] },
  werewolf: { land: 'autumn', lines: [
    'The raven came back with tooth marks on the tube. Vuk was not himself at the time.',
    'Read, by moonlight, with some difficulty. Write larger next time.',
    'I hunt alone. But a pack that keeps a keep... the wolf in me likes the sound of it.',
    'At the full moon I come. Keep the dogs indoors and the meat outdoors.',
  ] },
  minotaur: { land: 'dungeon', lines: [
    'The raven flew into the labyrinth and came out four days later, mortified. No reply.',
    'Asterion has read your letter. He read it to the walls as well. The walls had nothing to add.',
    'Your keep has corridors, yes? Straight ones? I would very much like to see a straight corridor.',
    'I come out of the maze for you. Show me a wall and a foe to put against it.',
  ] },
  satyr: { land: 'forest', lines: [
    'The raven came back dancing. Dorion was at a revel and sent only a tune, which it hums.',
    'Read it aloud to the grove. Everyone agreed it scans terribly. I like you already.',
    'A keep, at war? There must be songs that want playing. And foes that want to follow the music.',
    'Pipes tuned, hooves polished. Tell your heroes I play faster than they march.',
  ] },
  gorgon: { land: 'temple', lines: [
    'The raven came back made of stone. Xanthe sends her apologies, and a softer bird next time.',
    'I read it with my eyes closed. Letters are safer that way. For the letters.',
    'Statues make very poor company. Your heroes would make better. If they do not look me in the eye.',
    'I will come, veiled. Warn your sculptor that the competition has arrived.',
  ] },
  samuraiCommander: { land: 'warcamp', lines: [
    'The raven came back to a bridge held by one man. He did not look up. He was holding the bridge.',
    'Read and folded into my sleeve. A standard should know where it will be planted before it moves.',
    'My men ask whether your keep keeps its promises. I have told them I will find out first.',
    'I bring my standard. Plant me where the line must not break, and it will not.',
  ] },
  paladin: { land: 'ruins', lines: [
    'The raven came back with a bandage on its wing. Karim had tended it and sent it home to rest.',
    'Read, and prayed over. Your keep has many wounds. Someone should carry them.',
    'I bear wounds that are not mine. I could bear a few of your heroes\' too. That is what I am for.',
    'I come. Show me your bravest fool, and I will stand behind them.',
  ] },
  cleric: { land: 'temple', lines: [
    'The raven came back with a blessing tied to its foot, and no answer. Selam blesses all the post.',
    'Your letter is read and kept by the lantern. It has your hope in it. I could feel it through the seal.',
    'A priest who heals by striking. Do your foes mind? Mine never stay to complain.',
    'The lantern is lit for the road. I come to mend your heroes, and to smite the rest.',
  ] },
  druid: { land: 'forest', lines: [
    'The raven came back with moss on its feathers. Isla was listening to an oak and did not want to be rude.',
    'The oaks read it with me. They are slow readers. They liked the part about the walls.',
    'Your keep is stone, but its gardens are hungry. I could bring a treant. Or become one.',
    'The old oaks let me go. I come with seeds, and a temper like a storm in spring.',
  ] },
  barbarian: { land: 'snow', lines: [
    'The raven came back to a frozen camp. Eirik was asleep in the snow, and dreaming of axes.',
    'Read it. Laughed at it. Read it again. Good letter. Tell your king I liked the threats.',
    'You have foes? Big ones? I bleed better against big ones.',
    'My axe is red and my boat is ready. I come south. Make the ale strong.',
  ] },
  ranger: { land: 'autumn', lines: [
    'The raven came back wary. Inti had snared the path it took, and it had to go round.',
    'Read under a tree I trust. Your words are honest. Your messenger walks very loudly.',
    'Every foe walks somewhere. I would like to be waiting where they walk.',
    'I come with wire, caltrops and quiet boots. Do not walk where I tell you not to.',
  ] },
  warlock: { land: 'graveyard', lines: [
    'The raven came back paler than it left. Zenon does not reply to strangers before midnight.',
    'Read by candle, signed in something darker than ink. You may keep the signature.',
    'A pact with a keep. Interesting terms. I drink from your foes; your heroes drink from me.',
    'The pact is sealed. I am coming. Do not worry about the candles going out. They do that now.',
  ] },
  illusionist: { land: 'ruins', lines: [
    'Three ravens came back. Two of them were not real. Luana is very sorry and also very pleased.',
    'Read in a mirror, which was more interesting. The mirror says yes. I am still deciding.',
    'A decoy here, a friend moved out of harm there. Your heroes would hardly know I was helping.',
    'I am coming. Or a version of me is. Look for the one that arrives last.',
  ] },
  gunslinger: { land: 'desert', lines: [
    'The raven came back with a hole through its letter tube. Maeve says it was a warning shot.',
    'Read it at noon in a bad mood. Read it again at dusk in a better one. Still on the fence.',
    'How many foes, and how far off? I do not like to waste slugs on things I can walk to.',
    'Saddling up. Three fast shots for every one of yours. Tell the keep to hold its fire till I am in.',
  ] },
  shambler: { land: 'graveyard', lines: [
    'The raven came back with a fly. Hobb tried to eat the letter. And the raven. Mostly the raven.',
    'Hobb has read the letter. Hobb has also eaten some of it. The good part was the seal.',
    'Hobb has heard your keep feeds its fighters. Hobb is very interested in feeding.',
    'Hobb comes. Hobb is unburied and hungry. Keep the cook away from Hobb.',
  ] },
  rifleBot: { land: 'forge', lines: [
    'The raven came back to an unanswered whirr. Rook-7 was in standby and logged it for later.',
    'MESSAGE RECEIVED. CONTENTS: PLEA. ASSESSMENT: REASONABLE. CONTINUING TO ASSESS.',
    'SUPPRESSION REQUESTED? LANE OF FIRE AVAILABLE. AMMUNITION SUPPLIED BY KEEP: PLEASE CONFIRM.',
    'DEPLOYING TO KEEP. ETA: SOON. PLEASE DO NOT STAND IN THE LANE.',
  ] },
  mercenary: { land: 'warcamp', lines: [
    'The raven came back with a price written on the back of your letter, and nothing else.',
    'Read. Your terms are vague. My terms are not. I will send them.',
    'You pay for the strongest foe I bring down? Then I will bring down the strongest. Every time.',
    'Contract agreed. I come for the bounty and stay for the fighting. Point me at your worst.',
  ] },
  mummy: { land: 'desert', lines: [
    'The raven came back wrapped in linen. Seneb was asleep. He has been asleep for some centuries.',
    'The sands read your letter to me. They are slow, but very thorough.',
    'I bind what walks against you and walk it into its friends. Is your keep fond of puppet shows?',
    'The tomb opens. I come with a long rope and a longer memory.',
  ] },
  buccaneer: { land: 'swamp', lines: [
    'The raven came back with a single gold coin and no word. Tiago bet the reply on dice and lost it.',
    'Read it on deck with a hook through the corner. Nice paper. Would sell well.',
    'Odds of profit at your keep? I have rolled them. They come up interesting.',
    'Weighing anchor. Keep my winnings safe and my dice where I can see them.',
  ] },
  wolfBard: { land: 'autumn', lines: [
    'The raven came back with a song stuck in its head and no answer in its beak.',
    'Read it to the wolves, who howled. That is good reviews, from wolves.',
    'A keep at war needs a song for each part of the fight. I have one for every part.',
    'I come to sing your keep a standing song. The wolves will come too; they like an audience.',
  ] },
  beastmaster: { land: 'forest', lines: [
    'The raven came back escorted by a fox. Itzel was with the pack and the pack does not do post.',
    'The grey pack sniffed your letter and approved. So I read it.',
    'A pack needs a hunt. Do your foes run? Mine like the ones that run.',
    'We come, the grey pack and I. Keep the sheep inside and the gates wide open.',
  ] },
  kraken: { land: 'swamp', lines: [
    'The raven came back soaked through. Skerry pulled it under for a look and gave it back. Mostly.',
    'Read it underwater. The ink ran. I liked the parts I could see.',
    'You have a moat? Ponds? A big bucket? I would like to know what I am working with.',
    'Coming up the river with the tide behind me. Tell your guards I am friendly and very wet.',
  ] },
  lancer: { land: 'plains', lines: [
    'The raven came back exhausted. Bataar was riding and it could not catch him.',
    'Read it in the saddle at a gallop. The words were blurry. The meaning was not.',
    'I hit harder the further I ride. How far is your keep from here? Good. That is a long run-up.',
    'I come at full charge. Clear the road and keep a field open for turning.',
  ] },
  reaper: { land: 'graveyard', lines: [
    'The raven came back older than it left. Vesper does not reply before the last hour.',
    'Read. It is not yet your keep\'s last hour. Good. I prefer to arrive before that.',
    'The foes I reap rise again for me. Your keep would have a great many friends very quickly.',
    'The hour is right. I come. Do not be alarmed by who follows me in.',
  ] },
  timeWitch: { land: 'crystal', lines: [
    'The raven came back before you sent it. Adaeze has already replied. You have not read it yet.',
    'I read your letter last week. You will write it tomorrow. It is a good letter.',
    'Hasten here, slow there, turn back a hero\'s clock now and then. Your war has time for me.',
    'I am already on my way. I have, in fact, already arrived. Look behind you. Not yet. Now.',
  ] },
  arcBlade: { land: 'forge', lines: [
    'The raven came back with a little shock in its feathers. Minjun was charging and sparked at it.',
    'Read it and stored it, with all the other things that hit me. I let it go later. Gently.',
    'Your foes hit hard? Good. I keep every blow and give it back with interest.',
    'Fully charged and on my way. Do not touch my blade. Do not touch me, either.',
  ] },
  dreadPirate: { land: 'swamp', lines: [
    'The raven came back with a fuse in its beak, still lit. Harrow has a sense of humour, of a kind.',
    'Read it twice: once alive, once after. The second time it was funnier.',
    'Your battlefields have barrels on them? Powder barrels? Oh, I am very interested indeed.',
    'Setting sail with a hold full of kegs. Do not light anything until I say. Then light everything.',
  ] },
  siegeBot: { land: 'forge', lines: [
    'The raven came back to a closed hatch. Bastion was in siege mode and does not move in siege mode.',
    'LETTER RECEIVED. KEEP HAS WALLS. BASTION APPROVES OF WALLS.',
    'ANCHOR POINT REQUESTED. GROUND MUST BE LEVEL. GROUND MUST BE YOURS.',
    'UNANCHORING. TRAVELLING TO KEEP. WILL ANCHOR ON ARRIVAL. PLEASE STAND BACK.',
  ] },
  priestess: { land: 'temple', lines: [
    'The raven came back with a feather of light, and no answer. Linnea was at a deathbed, and stayed.',
    'Read, with a prayer for each of your heroes, and one for the raven, who was tired.',
    'The dying need someone at their side. Your keep has more than its share. I hear them from here.',
    'I come with my halo and my vigil. None of yours will fall alone again.',
  ] },
  dragoon: { land: 'volcano', lines: [
    'The raven came back and hid under a bench. The wyvern looked at it.',
    'Read it in the air, on the wyvern\'s neck. She tried to eat it. She did not like the seal.',
    'A queen does not answer every plea. But a keep holding out against the dark... that is worth a jump.',
    'We fly to the keep, the wyvern and I. Keep the sheep in. Keep the roof clear.',
  ] },
  juggernaut: { land: 'highlands', lines: [
    'The raven came back to a wall that had not been there that morning. Kerem was building it.',
    'Read, slowly. Marching walls do everything slowly. Except arrive.',
    'Your keep needs walls in the field, where the foes are. I bring my own, and I am one.',
    'The wall marches. Clear the road; I will not walk round you.',
  ] },
  sage: { land: 'crystal', lines: [
    'The raven came back with a star chart, and no reply. Seydou was counting.',
    'Read it under the stars, which agreed with every word. The stars are easily pleased.',
    'Your king spends mana like water. I could fill a few pools. I could fill all of them.',
    'The stars point at the keep. I follow them gladly. Have a tower with a clear sky waiting.',
  ] },
  demonSwordsman: { land: 'volcano', lines: [
    'The raven came back with blood on its talons, not its own. Aram fed it to the blade.',
    'The blade read it first. It is hungry. I read it second. I am less hungry.',
    'I pay in blood for power. Your keep pays in crowns. We could each afford the other.',
    'The hungry steel answers. I come. Do not ask the blade what it wants; it will tell you.',
  ] },
  tyrant: { land: 'ruins', lines: [
    'The raven was sent back with a verdict: insufficient grovelling. Edmund keeps to the forms.',
    'Read, and annotated. Your grammar is a disgrace. Your cause is adequate.',
    'You want a foe condemned before the whole party? I have a great deal of practice.',
    'The court is adjourned. I come to sit in judgement on your foes. Guilty, all of them.',
  ] },
  vampireLord: { land: 'graveyard', lines: [
    'The raven came back at dusk, very pale. Vladislav does not take letters by day.',
    'Read in the Red Keep, by candle. Your keep, too, has a very old stone smell. I approve.',
    'A lord does not serve. A lord allies. Tell me the terms, and the hour of the feast.',
    'I come by night, with my cloak and my appetite. Keep the windows shuttered.',
  ] },
  hemomancer: { land: 'graveyard', lines: [
    'The raven came back with a ribbon round its neck, red, very pretty, and no reply.',
    'I read it from my chalice. The letter tasted of iron and urgency. Charming.',
    'Tethered foes are polite foes. They go where I pull them. Would your keep like some manners?',
    'I glide to your keep in a mist. Have a chalice ready. And a guest room with no sunlight.',
  ] },
  nightstalker: { land: 'graveyard', lines: [
    'The raven came back with talon marks. Sorin hunts by night and mistook it for supper.',
    'Read upside down from a crypt rafter. It reads better that way, honestly.',
    'I swoop and carry off. Your foes would vanish one at a time, and never know where.',
    'The crypt wing opens. I come at dusk. Leave the belfry to me.',
  ] },
  bloodGargoyle: { land: 'ruins', lines: [
    'The raven perched on Gavril for an hour before it realised he was not a statue. No reply.',
    'Read, from the eaves of the old fane. I have read every letter that passed beneath me since the mortar was wet.',
    'Your keep has eaves? Good ones? I have opinions about eaves.',
    'I come down from the fane. Find me a high ledge with a view of the gate.',
  ] },
  dhampir: { land: 'graveyard', lines: [
    'The raven came back with a silver bolt beside it, not through it. Klara is a very careful shot.',
    'Read, between hunts. Half of me wants to come. Half of me wants to hunt. Both halves win at your keep.',
    'Silver bolts, pinned foes, no mercy for the undead. Does your keep fight the undead? Often?',
    'Coming, with a full quiver of silver. Keep your vampires on a short leash. Present company aside.',
  ] },
  warDrummer: { land: 'shrine', lines: [
    'The raven came back deaf for a week. Raiden was practising.',
    'Read it to the beat. It has a good rhythm, for a plea.',
    'A keep at war needs a drum to march to. Mine shoves the foes and pushes my friends forward.',
    'The taiko is on its cart. I come thundering. Plug your ears, not your hearts.',
  ] },
  geomancer: { land: 'highlands', lines: [
    'The raven came back carrying a pebble. Tenzin is listening to the bedrock, and it is talking.',
    'The rock read your letter to me through my boots. It grumbled. That is a good sign, with rock.',
    'Your fields are flat? I can fix that. Your foes are standing? I can fix that, too.',
    'The crags let me go. I come with my staff and my mountains. Mind the floors.',
  ] },
  bellWarden: { land: 'temple', lines: [
    'The raven came back with its ears ringing. Kavi was tolling the hour and did not hear it land.',
    'Read between tolls. Your plea has a good, clear tone, like a well-cast bell.',
    'A keep with a bell tower? Or one that needs one? I bring my own, on my back.',
    'The temple bell rides with me. I come to toll for your foes. Stand where the sound cannot reach.',
  ] },
  falconer: { land: 'highlands', lines: [
    'The falcon caught the raven. Then let it go. Aisling says that counts as a reply.',
    'Read on the glen with the hawk on my arm. She was not impressed. I was.',
    'Perches, prey, and a high wind: does your keep have those? Then it has a falconer\'s welcome.',
    'I come with the hawk. Keep your ravens inside a little while. She is still learning.',
  ] },
  banneret: { land: 'warcamp', lines: [
    'The raven came back to a rampart, saluted by a sentry, and was sent home with a polite no.',
    'Read aloud on the rampart. The garrison cheered your keep\'s name. I did not tell them to.',
    'A standard is for following. Do your heroes need something to follow? I would like to lead them.',
    'Isolde answers. Raise your banners; mine comes with ramparts of its own.',
  ] },
  astralSphinx: { land: 'desert', lines: [
    'The raven came back with a riddle and no answer. Nenet is waiting for you to solve it.',
    'Read under the stars. Your letter is not a riddle. How disappointing. How refreshing.',
    'What has many walls, one king, and needs a lioness? I think I know the answer.',
    'Riddle solved. I come, pouncing across the rifts. Have the stars been told?',
  ] },
  mirageDancer: { land: 'oasis', lines: [
    'The raven came back to a mirage of Zahara, who waved. The real one was elsewhere.',
    'Read in the shade of the oasis, then read again by a mirage of me. We both liked it.',
    'A dance, a spin, a swap with my own mirage. Do your foes like to be confused? They will learn to.',
    'The sirocco carries me. I come dancing. Do not try to tell which of me is real.',
  ] },
  plagueDoctor: { land: 'swamp', lines: [
    'Six crows came back in place of your raven, cawing professionally. Corvus is busy.',
    'Read, through the mask, with a herb under the nose. Your keep smells of battle. I can fix that.',
    'Ash, censers, quarantines of thorn. Your keep needs a physician who is not squeamish.',
    'I come as crows and then as myself. Keep the infirmary clean; I will see to the rest.',
  ] },
  bombardier: { land: 'forge', lines: [
    'The raven came back with its feathers smoking. Soren was testing a shell. It went well. Mostly.',
    'Read it while the rocket cooled. Your letter is a good deal more stable than my work.',
    'You need shells landing where the foes stand? I have a formula for that.',
    'Rocket-jumping to the keep now. Keep your heads down when you hear a whistle.',
  ] },
  astrologer: { land: 'crystal', lines: [
    'The raven came back on an orbit, round and round the tower. Cyra had not let it land.',
    'Read under the astrolabe. The stars say yes. The stars always say yes to me.',
    'Gravity wells, starlit bridges, orbits to glide on. Your war is short of all three.',
    'The astrolabe is set for the keep. I come by starlight. Keep the roof open.',
  ] },
  inquisitor: { land: 'temple', lines: [
    'The raven was searched, found wanting, and returned. Soraya means nothing personal by it.',
    'Read and weighed. Your cause is heavier than your foes\'. The scales do not lie.',
    'Chains for the wicked, edicts that blaze, scales that tip: does your keep need judgement?',
    'The sun-judge rides. I come to weigh your foes, and find them wanting.',
  ] },
  seraph: { land: 'temple', lines: [
    'The raven came back with one white feather tucked beside its own. Gabriela was in the reliquary.',
    'Read beneath the windows, in the light. Your keep is braver than it knows.',
    'The fallen can be raised. Your keep has fallen many times. It might like help getting up.',
    'I come on wings. Keep your fallen close; I will bring them back to their feet.',
  ] },
  corsairSurgeon: { land: 'oasis', lines: [
    'The raven came back with a splint on one leg, neatly done. Tariq practises on everything.',
    'Read it on the rigging between patients. Your keep, I hear, makes a great many patients.',
    'A surgeon who swings in on a rope. Is that useful to you? It is very useful to me.',
    'Coming ashore with my saw and my stitches. Keep a table clear and a rope hung high.',
  ] },
  harpooner: { land: 'snow', lines: [
    'The raven came back frosted, having been mistaken for a seal. Siku is very sorry.',
    'Read on the ice by the hole I fish through. Your plea is warmer than anything up here.',
    'Far prey, reeled close. Your foes stand at a distance? I prefer it that way.',
    'I come over the floes with my line. Keep the ice off your paths; I will bring my own.',
  ] },
  seaReaver: { land: 'swamp', lines: [
    'The raven came back on a wave, and a very large anchor followed it in. Nakoa was busy.',
    'Read it on the prow while a hull broke under me. Not mine. It was a good letter.',
    'I ride the crest into the line and drag the rest in after. Your foes hold a line? Not for long.',
    'The sea carries me to your keep. Keep the harbour open. I am bringing the tide.',
  ] },
  vael: { land: 'volcano', lines: [
    'The raven came back into an eclipse and did not see the reply. Vael was ruling.',
    'Read under a dark sun. A sovereign does not often receive pleas. Most send demands.',
    'An eclipse builds slowly and then all at once. Your war could use one. Shall I build it?',
    'The eclipse answers. I come to command, and to shield those who stand beside me.',
  ] },
  astrax: { land: 'crystal', lines: [
    'The raven came back from very far up, frozen, and quite dazzled. The last star does not answer letters.',
    'Read by its own light. The last star rarely reads anything closer than the moon.',
    'Shields consumed, clusters burnt with starfire. Your foes bunch together? I would like them to.',
    'The last star falls towards the keep, slowly and gladly. Look up.',
  ] },
  ilyra: { land: 'graveyard', lines: [
    'The raven came back from a tomb with no door. Ilyra prays, and the dead do not take messages.',
    'Read beside the tomb, by a candle that never goes out. Your plea is a good one, and a sad one.',
    'Mercy earned in battle, and death refused once. Your keep has need of both, I think.',
    'The unburied saint rises. I come, and none of yours dies twice while I stand.',
  ] },
  orrun: { land: 'forest', lines: [
    'The raven roosted in the antlers for a season. Orrun did not notice. He is very old.',
    'The roots read your letter and passed it up. I have it now. It took a little while.',
    'A sanctuary, rooted where your heroes stand. Your keep is stone, but stone can be held.',
    'The Worldroot walks. I come slowly, but I come. Keep a wide gate.',
  ] },
  nyxara: { land: 'ruins', lines: [
    'The raven came back with a blank page. Nyxara writes the answer later. She has not yet.',
    'I read tomorrow\'s letter from you. It is better than today\'s. Keep writing.',
    'Health rewritten, places rewritten, tomorrow stolen. Your war might like a different ending.',
    'The unwritten queen answers. I come to write the last chapter. You may keep the pen.',
  ] },
};

/** The lands a raven may be lost over, in words (`menuArt.ts`' `AREA_NAMES`, kept here so this file needs nothing else). */
export const LOST_OVER: Readonly<Record<Area, string>> = {
  highlands: 'the Highlands', forest: 'the Greenwood', snow: 'the Snowfields', desert: 'the Dunes', volcano: 'the Ashlands', dungeon: 'the Dungeon',
  plains: 'the Meadows', autumn: 'the Autumn Wood', swamp: 'the Mire', graveyard: 'the Graveyard', ruins: 'the City Ruins', temple: 'the Ancient Temple',
  crystal: 'the Crystal Caves', forge: 'the Forge', shrine: 'the Moonlit Shrine', warcamp: 'the War Camp', oasis: 'the Oasis',
};

/** The flavour line of a raven lost on the way (never a change to the odds: the owner's call). */
export const lostRavenLine = (land: Area): string => `One raven was lost over ${LOST_OVER[land]}`;

/** A hero's reply at a stage, by its pleas received against those needed: none yet is ignored, under half read, half or more considering,
 *  all of them coming. */
export function letterStage(have: number, need: number): LetterStage {
  if (need <= 0 || have >= need) return 'coming';
  const share = have / need;
  return share <= 0 ? 'ignored' : share < 0.5 ? 'read' : 'considering';
}

/** A hero's reply line at its stage, or undefined for a kind with no letters. */
export const letterOf = (kind: string, stage: LetterStage): string | undefined => HERO_LETTERS[kind]?.lines[LETTER_STAGES.indexOf(stage)];
