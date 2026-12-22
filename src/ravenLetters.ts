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
    'The raven came back with its letter unopened. Kwame was on watch, and would not take his hand from the shield.',
    'I have read your letter by the gate lamp. I have a gate of my own. Give me time to think on it.',
    'My captain asked who would hold here if I went. I said that if your keep falls, there will be nothing here to hold.',
    'The young ones have the gate now. I am coming. Put me where the blow will land.',
  ] },
  samurai: { land: 'shrine', lines: [
    'The raven waited at the edge of the courtyard until dark. Kenji did not break off his practice, and it flew home.',
    'I have read your words. I made one promise in my life and was too late to keep it. I do not make another lightly.',
    'At dawn I put your letter beside the sword and sat with them both. The sword was not the heavier.',
    'I will cross the water again. This time I mean to be there before the end.',
  ] },
  kunoichi: { land: 'shrine', lines: [
    'The raven came back with its letter still tied. The knot was not the one your keeper had tied.',
    'Read and burned. Send no more by daylight. There are people who watch who writes to me.',
    'Three nights I have watched your keep from the roofs. Your guards are tired, and they share their bread. I had not expected that.',
    'Leave a window open on the north side. By the time you read this I will be inside.',
  ] },
  archer: { land: 'highlands', lines: [
    'The raven came back worn out. Natsu had seen it from the crags, and she had gone higher.',
    'I read it on the ledge with the wind at my back. You write that they are many. I can count from here. You are right.',
    'Tell me which is your highest tower, and how far a person can see from it.',
    'My people are safe in the caves for the winter. I am coming down. Keep the high tower for me.',
  ] },
  wizard: { land: 'volcano', lines: [
    'The raven came back with scorched feathers and no answer. There had been a fire at Ravi\'s door, and he would not open it.',
    'I read it, and then I put it in water. I do not keep paper near me now.',
    'You should know that I burned my father\'s harvest when I was a boy. If you still want me after that, write again.',
    'You wrote again. I am on the road. Keep the straw out of the yard, and show me where they will come from.',
  ] },
  peasant: { land: 'plains', lines: [
    'The raven came back with a crust of bread tied to its leg. Minh had no one to read him the letter.',
    'The miller\'s girl read it to me twice. I am no soldier. I held one lane for one night, with my neighbours.',
    'There are three of us left who stood in that lane. We sat by the graves and talked about your wall.',
    'The harvest is in and the forks are sharp. We are coming, the three of us, and we will stand close together.',
  ] },
  ninjaMonk: { land: 'shrine', lines: [
    'The raven sat all morning on the broken post while Jiro trained. He bowed to it and sent it home.',
    'I have read your letter. I ask one thing before I answer. Would you have me carry a sword?',
    'You say my hands are enough. No one has said that to me before. I will sit with it until the snow stops.',
    'I come as I am, with nothing in my hands. It will be enough.',
  ] },
  wanderer: { land: 'forest', lines: [
    'The raven came back smelling of wood smoke and mint. Rhian had been gone from her camp for two days.',
    'Your letter found me at a sickbed, and I read it aloud there. The boy wants to know if your keep is real.',
    'He is well enough to walk now, and I have no one else to stop for. Twenty years on this road, and I never asked where it ended.',
    'I have packed the herbs and the kettle, and I am on my way. Tell your wounded to hold on until I come.',
  ] },
  lightningMage: { land: 'highlands', lines: [
    'No raven could reach her. The storm over Malia\'s hill turned three of them back.',
    'I read it between the flashes. Do not send another bird up here. I could not have saved that one if it had flown a yard to the left.',
    'People ask me to leave when the sky goes dark. You ask me to come. I have read that line many times.',
    'I am coming, and the storm is coming with me. Bring everyone in from the walls and leave the enemy where they stand.',
  ] },
  kitsune: { land: 'shrine', lines: [
    'The raven came back with your letter answered in your own hand. You had not written it.',
    'I read it wearing the face of an old woman, and then a soldier\'s. I wished to know how it felt to each of them. They were both afraid.',
    'I have walked through your market this week. A child gave me half her apple. She did not know what I was.',
    'I will stand with you, and I will wear my own face to do it. Few have seen it.',
  ] },
  karasu: { land: 'shrine', lines: [
    'The raven came back without its letter, and with one tail feather missing. Kurogane takes what crosses his sky.',
    'Your letter hangs in my nest beside a general\'s banner. I have not decided yet which of the two is worth more.',
    'They have archers behind their line. I have seen them from above. No one down there ever looks up.',
    'I am coming down from the crag. Watch their last rank, and you will know that I have arrived.',
  ] },
  yamabushi: { land: 'highlands', lines: [
    'A great wind blew the raven back the way it had come. Kazan was speaking with the mountain.',
    'The gale set your letter down at my feet, unopened and dry. I do not ignore such things.',
    'The wind has changed. It blows from the west now, and it smells of burning. I know what that means for you.',
    'The mountain has given me leave. When the wind drops at your gate, look up. I will be there.',
  ] },
  werewolf: { land: 'autumn', lines: [
    'The raven came back with torn feathers. It had come to the sheep fold on the wrong night.',
    'I am sorry about your bird. I read the letter by day, when I can. Do not send another when the moon is round.',
    'You have children behind that wall. The lambs do not mind me, but you must know what I am before you ask me to stand near them.',
    'You asked again, so I will come. Put me in front, facing out, and bar the gate behind me when the moon is up.',
  ] },
  minotaur: { land: 'dungeon', lines: [
    'The raven was gone four days in the old corridors and came out half starved. It had not found Asterion.',
    'I had your letter read to me by a shepherd. He read it from the far side of a wall. I understand why.',
    'You live behind walls because you choose to. I did not know that there could be a choice in it.',
    'I will come. I will sleep outside, under the sky. But if they try to shut you in, I know what to do with a wall.',
  ] },
  satyr: { land: 'forest', lines: [
    'The raven came back humming a slow tune. Dorion was playing at a graveside and had not looked up.',
    'I read your letter to the grove. It was quiet for a long time, and then the old ones asked me to play something.',
    'I have buried forty friends since the axes came. I know every kind of song but one. I do not know how a won war sounds.',
    'The pipes are tuned. I am coming to learn that song. Tell your people to march when they hear me.',
  ] },
  gorgon: { land: 'temple', lines: [
    'The raven came back with its eyes bound in green silk. Xanthe had been careful with it.',
    'I read it alone, with the shutters closed. It is a long time since anyone wrote to me without asking for a death.',
    'You say there would be a chair for me at your fire. Would they sit with me, do you think, if I kept the veil on?',
    'I have cut back the ivy, and I have told them where I am going. I am coming, veiled. Tell your people not to be afraid.',
  ] },
  samuraiCommander: { land: 'warcamp', lines: [
    'The raven found a man standing under a banner in the mist. Hideo bowed to it, but he would not leave the road to take the letter.',
    'I have read it. Every night I hold a road, for the men who stayed behind on a bridge. I could not answer you before the dawn.',
    'You ask me to command. The last men I commanded are under the river. You should weigh that.',
    'I have asked the eighteen who are left, and they are already packing. We bring the standard. Show us where it must stand.',
  ] },
  paladin: { land: 'ruins', lines: [
    'The raven came back with its wing bound in clean linen. Karim was among the wounded, and he had no hands to spare.',
    'I read it on the chapel step with another man\'s blood on my sleeve. I will answer when these men can stand.',
    'The last of them walked home today. I have been asking who is worst hurt in the world, and each time I think of your keep.',
    'I am coming. Show me who stands in the front rank, and I will take my place beside them.',
  ] },
  cleric: { land: 'temple', lines: [
    'The raven came back with a thread of blue wool round its leg, for a blessing. Selam was out with her lantern.',
    'Your letter is under the lantern, where I can see it. There is fever in this valley, and I cannot leave it yet.',
    'The fever has broken. There are nineteen more here than I had feared. I have begun to think of your wall at night.',
    'I am walking to you. If you see one small light on the south road after dark, open the gate.',
  ] },
  druid: { land: 'forest', lines: [
    'The raven came back with moss between its feathers. It had stood a whole day on Isla\'s shoulder, and she had not stirred.',
    'I read your letter to the oaks. They have not answered yet. They think in seasons.',
    'They want to know whether your keep cuts living wood. I told them I would find out before I asked them for anything.',
    'They have agreed. One of them is coming with me. We walk slowly, but do not lose heart. We are on our way.',
  ] },
  barbarian: { land: 'snow', lines: [
    'The raven came back with frost on its wings. Eirik had been out on the ice for a week, alone.',
    'Read. I have my own dead to sing for first. Then I will think about yours.',
    'How many are they? You did not say. A man wants to know what he is being asked to spend himself on.',
    'Too many, then. Good. The boat is in the water. I will be with you before the ice closes.',
  ] },
  ranger: { land: 'autumn', lines: [
    'The raven came back by the long way round. Inti had strung wire across the pass, and it had been afraid to land.',
    'I watched your bird for an hour before I let it come. It was not followed. Now I will read what it carries.',
    'I walked your valley. The enemy uses the same three paths every night. No one of yours has noticed.',
    'I am already below your walls. Tell your people to keep off the east path. I have been working there.',
  ] },
  warlock: { land: 'graveyard', lines: [
    'The raven came back with one white feather it had not had before. Zenon had not opened his door to it.',
    'I read it by one candle. Be careful how you word your letters. I signed a thing once that was written as kindly as yours.',
    'My brother asks why I do not go. He is alive to ask it. I suppose that is an answer.',
    'I will come. Do not sign anything I offer you, whatever my voice sounds like. Put me in front of the enemy.',
  ] },
  illusionist: { land: 'ruins', lines: [
    'Three ravens came back, and only one of them cast a shadow. It carried no letter.',
    'I read it in a crowd, where I read everything. I was looking for one face there. I am always looking.',
    'Many people have come to your keep for shelter. Have you kept a list of their names? I would like to see it.',
    'I will come. While I look for her I will keep your people from harm. You will see several of me. Trust the one who arrives last.',
  ] },
  gunslinger: { land: 'desert', lines: [
    'The raven came back with a grazed feather. Maeve does not let anything come up on her unseen.',
    'Read it. I have one more thing to do out here, and then we will see.',
    'The last name on my list is riding with the army at your gate. It took me nine years to learn that.',
    'I am coming in by the south road at night. Tell your watch to hold their fire. I will not be long about it.',
  ] },
  shambler: { land: 'graveyard', lines: [
    'The raven came back in the rain. Hobb had held it in both hands all night to keep it dry, and let it go.',
    'Hobb can read. Hobb did not know that until your letter came. He read it many times.',
    'There is a stone here with a name on it. It says that he was kind. Hobb thinks a kind man would go.',
    'Hobb is coming. He walks at night, so that he will not frighten anyone. Please tell them at the gate.',
  ] },
  rifleBot: { land: 'forge', lines: [
    'The raven tapped at a sealed iron door and heard something move behind it. The door did not open.',
    'MESSAGE RECEIVED. IT IS THE FIRST IN NINETY YEARS. READING IT AGAIN.',
    'QUERY. THE WAR THIS UNIT WAS BUILT FOR IS OVER. IS THERE ANOTHER? CONFIRM WHO IS TO BE PROTECTED.',
    'CONFIRMED. DOOR OPEN. THIS UNIT IS MARCHING TO THE KEEP. ASSIGN A LANE AND IT WILL BE HELD.',
  ] },
  mercenary: { land: 'warcamp', lines: [
    'The raven came back with a price on the back of your letter. It was a very high one. Kian did not mean to be hired.',
    'I have read your terms. Too many people have sent me fair words and then a boy of twelve to die beside me.',
    'You write that no child will carry a spear for you. Put that in the contract, first line, and we can talk.',
    'It is signed. I fight for you until the work is done. Send me after the worst of them, and keep the young ones back.',
  ] },
  mummy: { land: 'desert', lines: [
    'The raven came back with sand in its feathers. It had called down into the tomb, and nothing had answered.',
    'The sand carried your words down to me. I have been alone here for three thousand years, and I read them slowly.',
    'A king put me in the dark so that he should not be alone. What would you ask of me? Say it plainly.',
    'You ask me to stand in the sun beside others. The tomb is open. I am coming.',
  ] },
  buccaneer: { land: 'swamp', lines: [
    'The raven came back with a salt-stained coin tied to its leg. It had landed on its edge, and Tiago would not read that as an answer.',
    'I have read it on the beach where I lost her. My ship, I mean. I come here when I have something to decide.',
    'I once threw the dice with forty lives on the table. I do not throw them for other people any more. I will have to choose this one.',
    'I have chosen. I am coming up the coast with fifty hands who have all been wrecked once. We know how to hold on.',
  ] },
  wolfBard: { land: 'autumn', lines: [
    'The raven came back with a tune in its throat. Lovell had sung to it until it slept, and sent it home at dawn.',
    'I read it to the pack, and they howled for you. It is what we do when one of us is lost.',
    'You have no songs left there, the bird says. That is a bad sign in a keep. I have seen it before the end of others.',
    'I am coming, and those who raised me are coming too. When you hear us on the hill at night, do not shoot. Sing back.',
  ] },
  beastmaster: { land: 'forest', lines: [
    'The raven came back with a grey wolf walking beneath it as far as the wall. Itzel\'s pack had seen it home.',
    'I read it with my back against the old she-wolf. She smelled the smoke on it before I had broken the seal.',
    'I do not order them. I told them what is coming to your gate, as well as I could. Now we wait and see who gets up.',
    'They all got up. We are running to you. Open the gate wide, and let no one reach for a whip.',
  ] },
  kraken: { land: 'swamp', lines: [
    'The raven came back drenched, on a day with no rain. Skerry had come up out of the water to look at it, and gone down again.',
    'The ink ran. I could still read the end of it, where you say that you are going under. I know those words.',
    'Seven years I was below. I thought no one had looked for me. Did you look for your own, when they were lost?',
    'Then I will not let you drown either. I am coming up the river. The tide will be with me.',
  ] },
  lancer: { land: 'plains', lines: [
    'The raven followed Bataar for a day and a night and could not catch his horse.',
    'Read in the saddle. Your keep is eleven days away. I have a mare in foal, and I do not leave her.',
    'The foal is standing. My mother says that a rider who hears a call and stays home has no right to a horse.',
    'I have taken the grey, and I ride tonight. Keep a gate open and the ground in front of it clear.',
  ] },
  reaper: { land: 'graveyard', lines: [
    'The raven came back quiet, and it would not leave the lamp all night. Vesper had only looked at it.',
    'I have read your letter. I looked in my book for your keep\'s last hour. It is not written yet.',
    'You write down the names of your dead. I have seen the pages. Not every keep does.',
    'Then I will come before I am needed, for once. Do not fear those who walk behind me. They asked to.',
  ] },
  timeWitch: { land: 'crystal', lines: [
    'The raven came back an hour before it was sent. Adaeze had turned it away, and she would not say why.',
    'I have read this letter in more than one year. In each of them you were brave. I do not yet know if it is enough.',
    'Four hundred times I have watched a city fall. I know the hour when it is lost. You have not reached it.',
    'I have put one grain aside for you. I am coming, and this time I will not turn the glass.',
  ] },
  arcBlade: { land: 'forge', lines: [
    'The raven came back with its feathers standing. Minjun had warned it off. He was holding too much that day.',
    'I have read it at arm\'s length, so as not to burn the paper. I am not easy to stand beside.',
    'You say they strike hard. I can take that. It is what they made me for. I would like it to be of use to someone.',
    'I am on the road, and I am carrying very little. Let them fill me up. Then stand clear.',
  ] },
  dreadPirate: { land: 'swamp', lines: [
    'The raven came back at night with weed in its claws. There had been lights on the water, and voices, and no ship.',
    'I have read it, when they let me. My old crews talk all through the high tide. They do not forgive me for coming up without them.',
    'What flag do you fly, and have you ever struck it? I struck mine once, to save my own neck. I have had two deaths to think about that.',
    'Never struck. Then I will stand under it. I come in on the night tide. If you hear guns where there is no ship, that is Harrow.',
  ] },
  siegeBot: { land: 'forge', lines: [
    'The raven sat on a rusted cannon in a silent city. Something turned to look at it, slowly, and turned away.',
    'LETTER READ. NOTE: THIS UNIT HAS BROUGHT DOWN NINE CITIES. SENDER MAY WISH TO RECONSIDER.',
    'SENDER HAS NOT RECONSIDERED. QUERY: ARE THERE CHILDREN BEHIND YOUR WALL?',
    'THEN IT WILL NOT FALL. ANCHORS RAISED. BASTION IS COMING TO THE KEEP.',
  ] },
  priestess: { land: 'temple', lines: [
    'The raven came back at dawn. Linnea had been at a deathbed, and it had waited with her until the end.',
    'I have read your letter in the hour after. I am sorry to be slow. I do not like to hurry away from them.',
    'You write that some of yours have died with no one beside them. I have not slept well since I read that.',
    'I am coming. From tonight, no one in your keep will be alone at the last. Some of them I may be able to call back.',
  ] },
  dragoon: { land: 'volcano', lines: [
    'The raven came back shaking. The wyvern had flown beside it for a mile, wing to wing, to see what it was.',
    'I read your letter in the air. I have been asked for my help by many crowns. Most of them watched my mountains fall.',
    'You sent grain over the pass that winter. My people remember it. I had to ask them which keep it was.',
    'We are above the clouds, and we will be with you by morning. Clear the great roof, and do not let anyone run from her.',
  ] },
  juggernaut: { land: 'highlands', lines: [
    'The raven followed footprints the size of carts for three days, and lost them where the rock began.',
    'I have read it, slowly. No one has written to me before. You put my name at the top. I chose that name myself.',
    'I was made to break keeps like yours. I walked away from it. I do not know if you would want me to stand near your wall.',
    'I am walking to you. It is far, and I am heavy, but I do not stop at night. Your wall will have another in front of it.',
  ] },
  sage: { land: 'crystal', lines: [
    'The raven came back with a chart of the winter sky. A single star on it had been ringed in red. There was no letter.',
    'Your letter is read. I was at my charts. Something is written over your valley, and I want to be certain of it before I speak.',
    'Once the stars warned me, and I had one night to choose what to save. I chose well. I think that they are warning me again.',
    'My students are safe, and they have the charts. I am coming to you myself. Give me a roof with a clear sky.',
  ] },
  demonSwordsman: { land: 'volcano', lines: [
    'The raven came back with your letter cut cleanly in two. The sword had moved before Aram could hold it.',
    'I have pieced it together. Do not send a living thing to me again. I was only just in time.',
    'The Host is on your road, you say. I wore their colours for a year. I know how they fight, and what they do afterwards.',
    'I will come. Put me far out in front, alone. If you see me turn towards the wall, do not wait to ask me why.',
  ] },
  tyrant: { land: 'ruins', lines: [
    'The raven was sent back with the letter sealed again. Edmund does not hear a plea on the day that it is brought.',
    'I have read your plea. You ask for mercy in the second line and for a sword in the third. Decide which you want of me.',
    'I have heard the witnesses. Nine villages burned, and none of them had raised a hand. The case is not a close one.',
    'I find for the keep. I am coming to carry out the sentence myself, as I have always done.',
  ] },
  vampireLord: { land: 'graveyard', lines: [
    'The raven came back at dusk with a black ribbon at its throat. Vladislav had not yet risen.',
    'I have read it at my window. I watched your fires tonight, across all those miles. I had fires like that once.',
    'Three hundred years ago I wrote this same letter to seven lords. I have it still. None of them came.',
    'I will not be the eighth. I ride tonight. Keep a cellar without windows for me, and I will hold your wall until dawn.',
  ] },
  hemomancer: { land: 'graveyard', lines: [
    'The raven came back sleek and well fed, and it brought no reply. Carmilla had been working and would see no one.',
    'I have read it. Tell me what your surgeons do for a wound that will not close. I ask as a physician.',
    'They do what they can, you say, and it is not enough. That is how I began.',
    'I am coming. Have the worst of them brought to one room. Do not tell them what I am until they are well enough to mind.',
  ] },
  nightstalker: { land: 'graveyard', lines: [
    'The raven came back at first light, very fast. Something had flown above it all the way, and had let it go.',
    'I read it in the belfry where I live. The rope still hangs here. There is no one in this town to ring it for.',
    'You have a bell, and people who wake when it rings. I had forgotten that sound had a use.',
    'I am coming after dark. Leave me the belfry. I will ring if they come at night, and then I will go down to meet them.',
  ] },
  bloodGargoyle: { land: 'ruins', lines: [
    'The raven sat an hour on a stone shoulder before the head beneath it turned. There was no reply.',
    'I have read it. I have looked down on many people praying for help. I did not know then that I could move.',
    'How many steps are there from your gate to the great door? I counted mine too late.',
    'I have left my ledge. I am coming to yours. No one will get as far as the steps.',
  ] },
  dhampir: { land: 'graveyard', lines: [
    'The raven came back with a silver bolt laid across its letter case. It meant that Klara was hunting, and not to follow.',
    'I have read it by daylight, before I slept. I hunt alone. It is easier when nobody waits for me to come home.',
    'There is something with the army at your gate that walks only at night. I have found its marks before. Is it tall?',
    'I am coming. If it is him, he is mine. If it is not, I have silver enough for the rest.',
  ] },
  warDrummer: { land: 'shrine', lines: [
    'The raven heard one slow drum in the hills and could not find where it came from. It turned for home.',
    'I have read your letter. I do not drum for kings who mean to run. I must ask you whether you mean to run.',
    'You sent back one word. I have written it on the skin of the drum, where I will strike it.',
    'I am coming over the ridge with the taiko on my back. When you hear it, take one step forward. Everyone. Together.',
  ] },
  geomancer: { land: 'highlands', lines: [
    'The raven came back with a grey pebble in its claw. Tenzin was listening to the rock, and she had held up a hand for quiet.',
    'I read your letter with my palm flat on the ground. I can feel them marching. There are more of them than you wrote.',
    'Your keep stands on good stone. It runs a long way down, and it is not tired. I thought that you would like to know.',
    'I am coming by the old road under the hill. Do not be troubled if the ground shakes. That is only me.',
  ] },
  bellWarden: { land: 'temple', lines: [
    'The raven came back slowly. Kavi had been sitting in the ashes of his temple, polishing the bell, and he had not seen it.',
    'I have read it. No one rang this bell when my own people needed it. I hear that silence more than I hear anything.',
    'Have you someone who keeps watch at night, and something for them to strike? You must have both. We had only the one.',
    'I am bringing the bell on my back. When they come, you will hear it, and so will everyone for thirty miles.',
  ] },
  falconer: { land: 'highlands', lines: [
    'The raven came back under escort. Aisling\'s falcon had flown over it as far as the last hill, and had not touched it.',
    'We have read it. She sat on the letter while I tried to think. She does that when it is something that matters.',
    'I know about long winters. We came through one together with nothing to share but what she caught. How is your store of food?',
    'We are coming, and there will be meat on your tables. Watch the sun, a little to the left of it. That is her.',
  ] },
  banneret: { land: 'warcamp', lines: [
    'The raven came back with a strip of blue silk tied to its leg. Isolde was at the front, and no one could reach her.',
    'I read your letter to my company as it was written. No one spoke. Then they began to mend their gear.',
    'You ask if I can lead. I only picked the standard up. It has been the same each day since. Someone must be holding it.',
    'We march at first light, and you will see the standard before you see us. Tell your people that the line is turning.',
  ] },
  astralSphinx: { land: 'desert', lines: [
    'The raven came back with one question tied to its leg. It was: who comes?',
    'You answered that you come in peace, and you are besieged. I have read it. It is long since anyone answered me at all.',
    'Here is another. What is a gate, when there is no city left behind it? I have lain here with that one a thousand years.',
    'A gate is for the living. I am leaving mine. I will lie down at yours, and I will ask them who they are.',
  ] },
  mirageDancer: { land: 'oasis', lines: [
    'The raven gave its letter to a woman on a dune, and she was only heat. It came back confused.',
    'I have read it, in the shade of the only tree. I left one court with nothing but my life. I do not love courts.',
    'Tell me how your ruler treats those who serve at table. I will know a true answer from a false one.',
    'That was a true answer. I am crossing the sand by night. You will see two of us coming. Let us both in.',
  ] },
  plagueDoctor: { land: 'swamp', lines: [
    'Six crows came back in place of your raven, and they waited on the wall until it was found. It was unharmed.',
    'Read, through the mask. I still wear it. I would not have you catch from me what I died of.',
    'Have any of your people a fever, with a rash at the throat? Separate them tonight. Do not wait for me to answer the rest.',
    'You did as I asked, and they lived. It is the first letter of that kind I have had. I am coming to you.',
  ] },
  bombardier: { land: 'forge', lines: [
    'The raven came back smelling of powder. There had been a red flag up at Soren\'s mine, and it had not dared to land.',
    'I have read it. I read everything twice now, and check the sum three times. I did not always.',
    'Send me the distance from your wall to the river, in paces. Have two people walk it, and send me both numbers.',
    'The numbers agree. I am bringing forty shells, each one weighed. Keep every flame away from the cart until I say so.',
  ] },
  astrologer: { land: 'crystal', lines: [
    'The raven came back with your seal unbroken. Cyra has not opened a letter from a court since one of them put her out.',
    'I opened it after all. I expected flattery, and you have written that you are losing. I had not thought to see that.',
    'I have cast your chart. It is not good news. I will tell you all of it, if you are certain that you want to hear it.',
    'You asked for the truth and did not send me away. I am coming. The stars can be moved. I have done it before.',
  ] },
  inquisitor: { land: 'temple', lines: [
    'The raven was held a night and questioned, in its way, and sent home. Soraya had not finished her judgement.',
    'Your letter is on the left scale. I am still finding what to set against it.',
    'You did not hide the villages you failed to reach. Most who write to me begin with their virtues.',
    'It is weighed. Your cause is the heavier. I am coming with the chains, and with fire for those who burned the villages.',
  ] },
  seraph: { land: 'temple', lines: [
    'The raven flew at a bright window and found it was only glass, with someone asleep in the colours. It came home.',
    'Your letter was laid below me and read aloud. I heard it. I am trying to wake. Read it again tomorrow.',
    'The last ones who prayed here went out to die, and I woke a day late. I can still smell their candles.',
    'The glass is broken, and I am in the air. I will not be late. Stand where I can see you.',
  ] },
  corsairSurgeon: { land: 'oasis', lines: [
    'The raven came back with its leg splinted, and the splint was good work. Tariq had been too busy to write.',
    'Read between two patients. How many surgeons have you? How many of them can work without a light?',
    'None can work in the dark, then. I feared so. I will need boiled linen, strong thread and a table that does not move.',
    'I have left the ship in good hands. I am coming with my needles and a long rope. Tell me where it is worst, and I will start there.',
  ] },
  harpooner: { land: 'snow', lines: [
    'The raven came back with ice on its wings. Siku was far out on the floe and would not be home before the moon changed.',
    'I have read your letter to the village. We do not have a word for siege. I told them it is a winter that people make.',
    'The old ones say that a hunter feeds whoever is hungry, and does not ask whose children they are.',
    'The meat is stored, and the village will last without me. I am coming south with one harpoon. One has always been enough.',
  ] },
  seaReaver: { land: 'swamp', lines: [
    'The raven found only open water where the chart showed an island. It circled there a long time, and came home.',
    'I have read it. I had a wall once. It was a reef, and we thought that nothing could come over it.',
    'When the wave came, I had time to hold on to one thing. I took hold of the wrong one. Do you understand why I am slow?',
    'I am coming, and I have the anchor. This time I will put it down in front of the people.',
  ] },
  vael: { land: 'volcano', lines: [
    'The raven flew into a dark noon and lost its way. If Vael saw it, he gave no sign.',
    'I have read it by the light I have left. You did not call me by my old title. That was wise.',
    'They would give me a crown if I stood with them instead. I tell you so that you know what I have turned down.',
    'You asked for a sword and offered me no throne. I accept. When the sky goes dark, stand near me.',
  ] },
  astrax: { land: 'crystal', lines: [
    'The raven flew as high as it could, and the light was still far above it. It came home half frozen.',
    'I have read. I knew a thousand lights once. Tonight I can see one, very small and far below. It is yours.',
    'The others went out one at a time, and I was too far off to help. I have not stopped looking at your light.',
    'I am falling towards you, and I will not go out. Look up.',
  ] },
  ilyra: { land: 'graveyard', lines: [
    'The raven came to a grave that was open and empty, with a candle burning in it. It left the letter there.',
    'I have read it. I am still learning to be among the living. Tell me the names of those you have lost.',
    'Thank you for the names. I have said each of them aloud. There is room for them here with the others.',
    'I am coming. I made a vow, and you have given me a place to keep it. Everyone comes home.',
  ] },
  orrun: { land: 'forest', lines: [
    'The raven slept a whole season in Orrun\'s antlers. He had not known that it was there.',
    'The roots have read me your letter. They tell me that your wall is young, and that it is brave.',
    'I remember when that hill had no keep on it. I remember who laid the first stone. She was afraid, too.',
    'I am walking. The forest is coming with me. Leave the gate open, and we will be the wall in front of it.',
  ] },
  nyxara: { land: 'ruins', lines: [
    'The raven came back with a blank page, and on the next morning there was one word on it. The word was: wait.',
    'I have read your letter, and three others that you will not now need to write.',
    'In most of the endings I hold there is no keep. In one there is smoke from its kitchens. I have been looking at that one.',
    'I have let the other endings go. I am coming to stand inside this one with you.',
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
