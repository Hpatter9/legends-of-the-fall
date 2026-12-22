// The bond scenes (DEPTH-BUILD, docs/notes/depth-design.md section 4): a kindred pair's short scene at bond levels 1, 3 and 5, played the
// next time the player is at the camp or the castle. Drafted in batches of ten for the owner to read (Q4.2), in the cinematic style of the
// opening (docs/notes/opening-v2.md): a held wide shot on one backdrop, the two walking on, three to six lines in their own voices, and a
// closer framing for the last word. Batches 1 to 4: every kindred pair's and every rivalry's first scene (bond level 1). Pure data: no Pixi, no DOM.

import { shoot, wide, say, type Scene, type Shot } from './sceneKit';
import type { Area } from './board';
import { BONDS, bondKey, levelOf, type BondMeta } from './bonds';

interface BondDraft {
  a: string;
  b: string;
  level: 1 | 3 | 5;
  title: string;
  blurb: string;
  look: Area;
  /** The lines, each `a` or `b` speaking (the first stands left, the second right). */
  lines: ['a' | 'b', string][];
}

const D = (a: string, b: string, level: 1 | 3 | 5, title: string, look: Area, blurb: string, lines: ['a' | 'b', string][]): BondDraft => ({ a, b, level, title, look, blurb, lines });

/** Batch 1: the first ten kindred pairs, bond level 1. */
const DRAFTS: readonly BondDraft[] = [
  D('knight', 'peasant', 1, 'The Lane', 'plains', 'The knight asks the peasant about the night he held a lane with a hayfork.', [
    ['a', 'You held the left with a fork. I have seen trained men give ground there.'],
    ['b', 'I have stood in a narrow place before, sir. There were thirteen of us then.'],
    ['a', 'How many are left?'],
    ['b', 'Three. We still stand in the same order. We leave the gaps.'],
    ['a', 'Then tomorrow I will stand in one of them, if you will let me.'],
  ]),
  D('samurai', 'kunoichi', 1, 'Two Kinds of Quiet', 'shrine', 'A sword drawn in the open, and a blade that never is.', [
    ['a', 'You struck him from behind. I was facing him.'],
    ['b', 'He had a second knife. You could not see it. I could.'],
    ['a', '...Then I owe you my life, and I must think about what I was taught.'],
    ['b', 'Go on facing them. I will watch their hands.'],
  ]),
  D('archer', 'lightningMage', 1, 'One Shot, One Mark', 'highlands', 'The archer and the storm-mage brought down the same ogre, and neither knows who did it.', [
    ['b', 'My bolt and your arrow struck together. I could not see which one felled it.'],
    ['a', 'It was a long way off. I could not have done it alone.'],
    ['b', 'I have never had anyone to aim beside. People stand well back from me.'],
    ['a', 'I like high ground, and so does your storm. Come up to the ledge tomorrow.'],
  ]),
  D('wizard', 'wanderer', 1, 'A Fire to Sit By', 'autumn', 'The wizard will not sit close to the wanderer\'s fire.', [
    ['b', 'You always sit so far back. It is only a cooking fire.'],
    ['a', 'I burned a barn when I was a boy. I do not trust myself near a small one.'],
    ['b', 'I have lit this fire every night for twenty years. It has never hurt anyone.'],
    ['a', 'Show me how you bank it, then. No one ever taught me how to make one stay.'],
    ['b', 'Give me your hand. You start by going slowly.'],
  ]),
  D('paladin', 'cleric', 1, 'The Same Hymn', 'temple', 'Two of the faithful, one with a shield and one with a lantern.', [
    ['b', 'You were singing when you charged. I knew the hymn. My mother sang it.'],
    ['a', 'I sing it so that the wounded know which way help is coming from.'],
    ['b', 'I heard you, and I ran that way.'],
    ['a', 'Then I will keep singing, and you keep running.'],
  ]),
  D('werewolf', 'barbarian', 1, 'Who Howled', 'forest', 'Two who are feared by their own side share a watch.', [
    ['b', 'They have given us the far wall again. The others do not like to sit near us.'],
    ['a', 'I would not sit near me either, on some nights.'],
    ['b', 'My hall was full of loud people once. I miss the noise.'],
    ['a', 'I can howl, if it would help.'],
    ['b', 'Do it. I will join in, and they can both be afraid of us.'],
  ]),
  D('rifleBot', 'siegeBot', 1, 'Calibration', 'forge', 'Two machines compare what they were built to do.', [
    ['a', 'UNIT WAS BUILT TO HOLD ONE LANE. QUERY: WHAT WERE YOU BUILT FOR?'],
    ['b', 'TO BRING DOWN CITIES. NINE COMPLETED.'],
    ['a', 'QUERY: WHY DID YOU STOP?'],
    ['b', 'THERE WERE PEOPLE INSIDE. NO ONE HAD TOLD THIS UNIT.'],
  ]),
  D('kitsune', 'karasu', 1, 'Feathers and Foxfire', 'shrine', 'The fox spirit and the crow tengu, old neighbours on one mountain.', [
    ['b', 'You wore my shape once. Eighty years ago. You flew over my own nest.'],
    ['a', 'Your chicks had been alone for two days. You were caught in a net on the far side.'],
    ['b', '...I never knew who had fed them.'],
    ['a', 'I did not think that you would thank a fox.'],
  ]),
  D('knight', 'paladin', 1, 'Oaths, Compared', 'warcamp', 'Two sworn men speak of their oaths over the campfire.', [
    ['a', 'To whom did you swear, before the keep?'],
    ['b', 'To the wounded. There were a great many of them, and no one else was there.'],
    ['a', 'I swore to a king, and he is dust. I kept on standing at his gate.'],
    ['b', 'Then you did not swear to him. You swore to the people behind you.'],
  ]),
  D('archer', 'ranger', 1, 'Fletching', 'forest', 'Two bow hands sit up late, making arrows.', [
    ['b', 'You use duck feather. We used hawk, where I come from.'],
    ['a', 'We ate the ducks. Nothing was wasted in my village.'],
    ['b', 'Here. Take six of mine. They hold straight in a high wind.'],
    ['a', 'They do. My mother would have liked these. I will shoot them well.'],
    ['b', 'I know that you will. I have been counting.'],
  ]),
  // (batch 2: the next ten pairs, bond level 1)
  D('ninjaMonk', 'yamabushi', 1, 'The Mountain Path', 'highlands', 'Two who were taught by mountains climb one together.', [
    ['b', 'You climb as if you were asking the stone for leave.'],
    ['a', 'I hit a stone every morning for twelve years. I think I owe it some courtesy.'],
    ['b', 'The wind took two of my fingers before it would speak to me.'],
    ['a', 'And what did it say, when it did?'],
  ]),
  D('samurai', 'samuraiCommander', 1, 'The Old Banner', 'warcamp', 'A swordsman, and the commander whose banner he once saw across a river.', [
    ['b', 'I know that stance. You serve the house by the eastern sea.'],
    ['a', 'I did. My lord is dead. I came to him a day too late.'],
    ['b', 'I left eighty-one men on a bridge. I was not late. It did not help them.'],
    ['a', 'Then let us neither of us be alone with it tonight, my lord.'],
  ]),
  D('cleric', 'priestess', 1, 'Two Prayers', 'temple', 'A village cleric and a temple priestess keep the same vigil.', [
    ['b', 'You pray quickly. In the temple we take an hour.'],
    ['a', 'I had forty sick in one valley, and one lamp. I learned to pray while I walked.'],
    ['b', 'Will you teach me that? There are more beds here than I have hours.'],
    ['a', 'Take the other end of the row. I will meet you in the middle.'],
  ]),
  D('druid', 'satyr', 1, 'The Grove Song', 'forest', 'The druid tends the saplings, and the satyr plays to them.', [
    ['b', 'They grow better if someone plays. My grove was the tallest in the land.'],
    ['a', 'What became of it?'],
    ['b', 'Axes. I play so that the new ones will know what the old ones sounded like.'],
    ['a', 'Sit here by the smallest, then. It is afraid of the wind.'],
  ]),
  D('druid', 'wolfBard', 1, 'A Song for the Wood', 'autumn', 'A bard asks the druid for the year that nobody saw.', [
    ['b', 'They say the oaks kept you for a year when you were small.'],
    ['a', 'They did. I remember being warm. I remember that nobody hurried me.'],
    ['b', 'May I make a song of it?'],
    ['a', 'If you make it slowly. They would like to hear it, and they do not like to be rushed.'],
  ]),
  D('werewolf', 'wolfBard', 1, 'Full Moon Ballad', 'graveyard', 'One was born a wolf, and one was made into one.', [
    ['b', 'You flinch when the moon comes up. I was born under it. I sing to it.'],
    ['a', 'It took me from my own house. I cannot sing to that.'],
    ['b', 'The pack has a song for that too. It is for those who came to us hurt.'],
    ['a', '...Play it, then. Quietly. I will try to listen to the end.'],
  ]),
  D('beastmaster', 'minotaur', 1, 'No Collar', 'ruins', 'The beastmaster has never kept a creature against its will, and the minotaur has been kept.', [
    ['b', 'You have a whip at your belt.'],
    ['a', 'It is for the enemy. I have never raised it to one of mine.'],
    ['b', 'And if one of them wishes to go?'],
    ['a', 'The gate is open. It is always open. Sit with us, if you like.'],
  ]),
  D('gorgon', 'minotaur', 1, 'The Labyrinth Remembers', 'temple', 'Two who were shut in the old labyrinth meet by daylight.', [
    ['a', 'You were the one in the east wing. I heard you count the turnings at night.'],
    ['b', 'And you sang to the statues. I used to stop and listen at the wall.'],
    ['a', 'I thought that no one could hear me.'],
    ['b', 'It was how I knew which way the garden was. It was how I got out.'],
  ]),
  D('kraken', 'buccaneer', 1, 'Old Sea Debts', 'oasis', 'The buccaneer lost his ship in the same water where the kraken\'s mate was lost.', [
    ['b', 'I went down off the Salt Isles. One bad night. All hands but me.'],
    ['a', 'I was below, that year. I saw a ship come down with her lamps still lit.'],
    ['b', '...Did they look frightened?'],
    ['a', 'No. They looked as though they had stopped to rest. I stayed with them a while.'],
  ]),
  D('buccaneer', 'dreadPirate', 1, 'Two Flags', 'desert', 'Two captains who came back, and whose crews did not.', [
    ['a', 'How many did you lose?'],
    ['b', 'Two ships, two crews. They come up at high tide and tell me so. And you?'],
    ['a', 'One crew. Mine say nothing at all. I think that I would rather they shouted.'],
    ['b', 'Come and stand with me at the next tide, then. They can shout at us both.'],
  ]),
  // (batch 3: rivalries settled. A rival pair reaches bond level 1 only when it settles, so its level-1 scene is the settling scene)
  D('samuraiCommander', 'mercenary', 1, 'Paid in Respect', 'warcamp', 'The commander and the sellsword, after ten battles side by side.', [
    ['a', 'I called you a man without a banner. I was wrong to say it as I did.'],
    ['b', 'I had one put in my hands when I was twelve. I did not choose it.'],
    ['a', 'Ten battles. You never once broke the line.'],
    ['b', 'You never once put a boy in it. I would have fought for that alone.'],
  ]),
  D('wizard', 'warlock', 1, 'Two Kinds of Fire', 'crystal', 'Two who paid for their power, out of quarrels at last.', [
    ['a', 'I said that you had bought your power, as if I had come by mine honestly.'],
    ['b', 'Mine saved my brother. What did yours do?'],
    ['a', 'It burned my father\'s barn. I was seven. I had only wanted to see it dance.'],
    ['b', 'Ten fights, and no one beside us has been burned. Let that be the end of the quarrel.'],
  ]),
  D('paladin', 'demonSwordsman', 1, 'The Sword Remembers', 'volcano', 'A holy knight and a cursed blade, with nothing left to prove.', [
    ['a', 'I have watched that sword. It wanted me, today, when I fell in front of you.'],
    ['b', 'It did. I held it. My arm still shakes.'],
    ['a', 'Ten battles, and you have held it every time.'],
    ['b', 'Stand beside me and I will go on holding it. It is easier when someone knows.'],
  ]),
  D('priestess', 'reaper', 1, 'The Last Rites', 'graveyard', 'The one who calls them back, and the one who comes for them, keep a vigil together.', [
    ['b', 'You called one back tonight. I had his name half written.'],
    ['a', 'Are you angry with me?'],
    ['b', 'No. I scratched it out. I do not often have the chance.'],
    ['a', 'Then sit with me by the next one. We will see which of us he needs.'],
  ]),
  D('knight', 'tyrant', 1, 'An Oath and a Sentence', 'ruins', 'The knight of a dead king and the judge who hanged his own brother, after ten fights.', [
    ['b', 'You think me hard. You have said so where I could hear it.'],
    ['a', 'I guard a gate. I have never had to choose who was let through.'],
    ['b', 'I chose, each day, for forty years. I should have liked a gate.'],
    ['a', 'Then stand at mine tonight. Nothing will be asked of you but to stand.'],
  ]),
  D('ranger', 'werewolf', 1, 'The Hunter and the Hunted', 'forest', 'The ranger once set her snares for wolves.', [
    ['a', 'I set wire on the pass one winter, for something that was taking goats.'],
    ['b', 'I know. I stepped over it. I saw that you had cut one snare loose.'],
    ['a', 'There were cubs on that path.'],
    ['b', 'There were. I left your goats alone after that.'],
  ]),
  D('dreadPirate', 'lancer', 1, 'Boarding the Charge', 'oasis', 'A captain and a horseman find that they carry the same thing.', [
    ['a', 'You speak three names before you charge. I have heard you do it.'],
    ['b', 'My horses. They carried me well, and I did not bring them home.'],
    ['a', 'I have two whole crews to name. It takes me most of the night.'],
    ['b', 'Say them at a gallop. I will ride beside you until you have finished.'],
  ]),
  D('gunslinger', 'arcBlade', 1, 'Quickest Draw', 'desert', 'Two who fight fast ask each other why.', [
    ['a', 'You go in before I can get a clear shot. You will be killed doing that.'],
    ['b', 'I have been. They put a coil in me, and I got up again.'],
    ['a', 'I had eleven names on a list. I thought there was nobody left on my own side to mind.'],
    ['b', 'Ten fights. I should mind, if it were you.'],
  ]),
  D('cleric', 'mummy', 1, 'Unquiet Rest', 'dungeon', 'The cleric who lays the dead to rest, and a man who was not allowed to die.', [
    ['a', 'Every prayer I know is for people who have finished.'],
    ['b', 'I was not asked if I had finished. They closed the door while I was speaking.'],
    ['a', 'What were you saying?'],
    ['b', 'My daughter\'s name. You are the first to ask me.'],
  ]),
  D('timeWitch', 'illusionist', 1, 'Seen It Before', 'temple', 'One looks for a lost hour, and the other for a lost face.', [
    ['a', 'I have met you before, in other years. You are always looking into the crowd.'],
    ['b', 'In any of those years, did I find her?'],
    ['a', 'I do not know. I always lost the city first. I never saw how your story ended.'],
    ['b', 'Then this time let us both stay, and see.'],
  ]),
  // (batch 4: the last twenty kindred pairs, bond level 1)
  D('mummy', 'shambler', 1, 'Old Bones', 'graveyard', 'Two who should be at rest sit up through the night.', [
    ['b', 'Hobb does not know who buried him. Do you know who buried you?'],
    ['a', 'A king. He wanted company. He never once spoke to me in the dark.'],
    ['b', 'Hobb is not good at speaking. But Hobb will sit here.'],
    ['a', 'That is more than the king did. Stay as long as you like.'],
  ]),
  D('reaper', 'demonSwordsman', 1, 'Two Edges', 'volcano', 'Both carry a blade that knows what a life is worth.', [
    ['b', 'Your scythe is quiet. Mine screams all night.'],
    ['a', 'Mine takes only what is due. Yours has never been told what is enough.'],
    ['b', 'How do I teach it?'],
    ['a', 'Say their names, afterwards. All of them. It cannot be hungry and ashamed at once.'],
  ]),
  D('timeWitch', 'sage', 1, 'The Long View', 'temple', 'The witch who has seen the end, and the sage who has seen the beginning.', [
    ['a', 'I have seen this keep fall four hundred times.'],
    ['b', 'I have read the sky above it for sixty years. It has never said the same thing twice.'],
    ['a', 'Then you think that this time could be different?'],
    ['b', 'I think that you would not have come back again if you did not think so too.'],
  ]),
  D('illusionist', 'wizard', 1, 'Real Fire', 'crystal', 'The wizard sees a flame that does not burn.', [
    ['b', 'That flame. I put my hand in it. There was no heat.'],
    ['a', 'I made it for the children in the hall. They were cold, and they were afraid of the dark.'],
    ['b', 'I have never made a fire that nobody needed to fear.'],
    ['a', 'Light a real one behind mine, then. They will have both.'],
  ]),
  D('warlock', 'tyrant', 1, 'Terms of the Pact', 'ruins', 'Two who know the price of power set theirs side by side.', [
    ['b', 'You signed without reading it. That is no defence, in law.'],
    ['a', 'My brother was dying. I would sign it again tonight.'],
    ['b', 'Mine stood before my bench. The law asked for him, and I gave him up.'],
    ['a', 'Then you have paid more than I have. I am sorry. I had not known.'],
  ]),
  D('gunslinger', 'rifleBot', 1, 'One Shot Each', 'desert', 'A gunslinger, and a machine that has waited a long time to be useful.', [
    ['a', 'You stood ninety years in that hall. Did nobody come for you?'],
    ['b', 'NEGATIVE. DOOR WAS NOT OPENED. UNIT REMAINED READY.'],
    ['a', 'I would have gone out of my mind.'],
    ['b', 'UNIT COUNTED ITS AMMUNITION. IT IS GOOD TO HAVE SOMEONE TO COVER.'],
  ]),
  D('lancer', 'dragoon', 1, 'Up and Through', 'highlands', 'One charges along the ground, and one comes down from the sky.', [
    ['a', 'I go through them. When I am through I am alone, on the wrong side.'],
    ['b', 'I see it from above. You look very small out there.'],
    ['a', 'Then look for me. When I stop, that is where I need you.'],
    ['b', 'I will be over you before you have turned your horse.'],
  ]),
  D('juggernaut', 'siegeBot', 1, 'Walls', 'forge', 'One was a wall that fell to hunger, and one was built to bring walls down.', [
    ['a', 'I was a wall, before. No gun ever broke me. Everyone behind me starved.'],
    ['b', 'THIS UNIT BROKE NINE. THERE WERE PEOPLE BEHIND THEM ALSO.'],
    ['a', 'Then neither of us kept anyone alive. I have thought about it for a long time.'],
    ['b', 'PROPOSAL: BEGIN HERE. THIS WALL. THESE PEOPLE.'],
  ]),
  D('kunoichi', 'ninjaMonk', 1, 'Quiet Feet', 'shrine', 'Two who move without a sound share a roof.', [
    ['b', 'You were behind me. You have been there since the bell.'],
    ['a', 'I was seeing if you would turn round. My teachers would have struck you.'],
    ['b', 'And you?'],
    ['a', 'I sat down. It is a clear night. I had never sat on a roof without a reason.'],
  ]),
  D('peasant', 'ranger', 1, 'Snares and Supper', 'plains', 'The peasant watches the ranger set a snare the way his father did.', [
    ['a', 'You tie that like my dad did. Left over right, and a stone on top.'],
    ['b', 'Everyone who has been hungry ties it like that.'],
    ['a', 'We used them in the lane as well. On the second night.'],
    ['b', 'Show me where you put them. I should like to learn that from you.'],
  ]),
  D('sage', 'priestess', 1, 'The Old Texts', 'temple', 'The sage reads to the sick from a book he saved in his head.', [
    ['b', 'You read them that prayer without a page in front of you.'],
    ['a', 'The page burned with my library. I had a night to save it, and I saved the students.'],
    ['b', 'And you kept the words.'],
    ['a', 'Some of them. Will you write while I speak? I am not young, and it is a long book.'],
  ]),
  D('kitsune', 'yamabushi', 1, 'Fox on the Mountain', 'snow', 'The tengu left food on a rock each winter, and never knew who took it.', [
    ['b', 'Rice cakes, on the flat rock, each winter. I left them for the mountain.'],
    ['a', 'I know. There were three winters when I had nothing else.'],
    ['b', 'Why did you never come to the fire?'],
    ['a', 'I did not know that I was allowed. Is it still lit?'],
  ]),
  D('arcBlade', 'lightningMage', 1, 'Spark', 'crystal', 'A man who holds lightning, and a woman whom it follows.', [
    ['b', 'It does not throw you down when you stand by me. Everyone else has to step back.'],
    ['a', 'It goes into the coil. It does not hurt. It is almost warm.'],
    ['b', 'I have not stood this near to anyone since I was nine.'],
    ['a', 'Then stay a while. I have room for a great deal of it.'],
  ]),
  D('mercenary', 'gunslinger', 1, 'The Last Name', 'warcamp', 'Two who fight for hire speak of what they are owed.', [
    ['b', 'There is a name left on my list. He rides with a free company. You might know it.'],
    ['a', 'I know it. They bought me when I was twelve. What did he take from you?'],
    ['b', 'Everyone I had.'],
    ['a', 'Then I will not ask for a fee. Tell me when you ride.'],
  ]),
  D('paladin', 'lancer', 1, 'The Charge', 'plains', 'The paladin and the lancer, side by side before a charge.', [
    ['b', 'If I fall out there, look to the horse before me.'],
    ['a', 'I shall look to you both.'],
    ['b', 'I have buried three. I do not think that I could do it again.'],
    ['a', 'Then ride close. Whatever is meant for either of you will come to me.'],
  ]),
  D('barbarian', 'juggernaut', 1, 'Shoulder to Shoulder', 'snow', 'Two of the largest in the keep hold one gap in the wall.', [
    ['a', 'There was a gap in the wall. I went to stand in it. You were there already.'],
    ['b', 'I have been a wall. I do not like to see a gap in one.'],
    ['a', 'There was hardly room for the two of us.'],
    ['b', 'No one came through. I liked it better than being alone.'],
  ]),
  D('wanderer', 'sage', 1, 'Roads and Books', 'autumn', 'The wanderer has walked every road that the sage has only read about.', [
    ['b', 'My book said that the eastern road ends in a sea of glass.'],
    ['a', 'It ends in a fishing village. They took me in for a month when I had a fever.'],
    ['b', 'I should have liked to put that in the book.'],
    ['a', 'There is time. I will tell you their names, and you write them down.'],
  ]),
  D('beastmaster', 'ranger', 1, 'Tracks', 'forest', 'Two who read the ground find the same bad news in it.', [
    ['a', 'Three days old. Heavy, and in step. The pack will not put a foot on it.'],
    ['b', 'They have been using the goat path. I have wire enough for half of it.'],
    ['a', 'My wolves can watch the other half.'],
    ['b', 'Then nobody comes up that way in the dark. Good. Sleep first. I will wake you.'],
  ]),
  D('karasu', 'yamabushi', 1, 'Two Tengu', 'snow', 'A crow tengu and a mountain tengu look down at the same war.', [
    ['b', 'You take things from armies and hang them in a tree. What is it for?'],
    ['a', 'So that when they are gone, something remembers what they thought was worth so much.'],
    ['b', 'And what have you taken from us?'],
    ['a', 'Nothing. I have been looking. I think it is all still in use.'],
  ]),
  D('druid', 'kitsune', 1, 'The Fox in the Grove', 'forest', 'The druid finds the fox spirit asleep among the oldest trees.', [
    ['a', 'No one sleeps here. The oaks do not allow it.'],
    ['b', 'They let me. I told them that I was tired of faces, and they said to lie down.'],
    ['a', '...They said the same to me once. I was six years old.'],
    ['b', 'There is room by the root. It is still warm.'],
  ]),
  // (batch 4: the last five rivalries settled)
  D('dragoon', 'kraken', 1, 'Sky and Sea', 'oasis', 'One rules from the air, and one was given back by the deep.', [
    ['a', 'You pulled me into the river, the first time we fought side by side.'],
    ['b', 'There were archers. Under the water is the safest place I know.'],
    ['a', 'I thought that you meant to drown me. Ten fights, and I have not thanked you.'],
    ['b', 'You came down into the water after me, the next week. That was thanks.'],
  ]),
  D('samurai', 'ninjaMonk', 1, 'The Open Hand', 'shrine', 'The swordsman and the monk who put his sword down.', [
    ['a', 'I have wondered why you carry no blade. I thought that you looked down on mine.'],
    ['b', 'I killed a man with one. He was unarmed. I was sixteen, and I was angry.'],
    ['a', '...I have never drawn mine in anger. I did not know how much that was worth.'],
    ['b', 'Ten fights beside you. I have been watching how it is done.'],
  ]),
  D('barbarian', 'minotaur', 1, 'Horns and Axes', 'ruins', 'Two who go in first have stopped getting in each other\'s way.', [
    ['a', 'The first day, you ran straight across me.'],
    ['b', 'I had been a long time in narrow places. I did not know how to leave room.'],
    ['a', 'Ten fights. Now I go left, and you go right, and nobody says a word.'],
    ['b', 'I was never part of a line before. I like it.'],
  ]),
  D('satyr', 'shambler', 1, 'The Dance', 'swamp', 'The satyr plays for a dead man who has forgotten how to dance.', [
    ['a', 'You stopped walking when I played that. It is a wedding song. Do you know it?'],
    ['b', 'Hobb\'s feet know it. Hobb does not know why.'],
    ['a', 'Then I will play it again, as slowly as you like.'],
    ['b', 'Hobb would like that. Hobb thinks there was someone who held his hand.'],
  ]),
  D('juggernaut', 'rifleBot', 1, 'Covering Fire', 'forge', 'The juggernaut walks in front, and the rifle bot shoots past him.', [
    ['b', 'SHOTS FIRED PAST YOU: THREE HUNDRED. SHOTS THAT TOUCHED YOU: NONE.'],
    ['a', 'I knew. I did not look round.'],
    ['b', 'QUERY: WHY NOT? A FAULT WAS POSSIBLE.'],
    ['a', 'You were behind me. I had never had that before. I wanted to enjoy it.'],
  ]),
  // (batch 5: bond level 3, "Sworn", for the first ten kindred pairs)
  D('knight', 'peasant', 3, 'The Thirteenth Place', 'plains', 'The knight asks for a place in the peasant\'s line.', [
    ['a', 'Kneel. I mean to make you a sergeant of the gate.'],
    ['b', 'I would rather stand, sir. We said we would all stay standing. We promised.'],
    ['a', 'Then stand. I will do the kneeling.'],
    ['b', 'Sir, there is no need for that.'],
    ['a', 'There is. Nine of yours cannot be asked. So I am asking you. May I stand with them?'],
  ]),
  D('samurai', 'kunoichi', 3, 'The Shadow at His Back', 'shrine', 'The samurai asks the kunoichi to guard the one place he cannot see.', [
    ['a', 'In a duel I face forward. My back is always open.'],
    ['b', 'I know. I was offered gold for it, once. Before I knew you.'],
    ['a', 'Then guard it. I ask it as a friend.'],
    ['b', 'I turned the gold down. I have been standing there ever since.'],
  ]),
  D('archer', 'lightningMage', 3, 'Storm Arrow', 'highlands', 'The archer and the mage make one shot together.', [
    ['b', 'Hold still. I am putting it into the arrowhead. If you let go too soon it will kill us both.'],
    ['a', 'I can hold a bow drawn until dark. I will not let go too soon.'],
    ['b', 'I have never given it to anyone else to hold.'],
    ['a', 'I know. I have it. Tell me when.'],
  ]),
  D('wizard', 'wanderer', 3, 'The Last Page', 'autumn', 'The wizard has started writing down the wanderer\'s roads.', [
    ['b', 'You are writing about me?'],
    ['a', 'About everyone you stopped for. You never kept count. I have two hundred, so far.'],
    ['b', 'Leave some room at the end. I am not done walking.'],
    ['a', 'I have left half the book. I hope that it is not enough.'],
  ]),
  D('paladin', 'cleric', 3, 'One Shield, One Lantern', 'temple', 'The paladin and the cleric swear to hold the line together.', [
    ['b', 'You take their wounds. Who takes yours?'],
    ['a', 'No one has asked me that before.'],
    ['b', 'I am asking. When you fall, look for my light. I will already be on my way.'],
    ['a', 'Then I swear it too. No one will reach you while I can stand.'],
  ]),
  D('werewolf', 'barbarian', 3, 'The Pack of Two', 'forest', 'The werewolf asks the barbarian to stay with him through the full moon.', [
    ['a', 'It is full tonight. I have always gone away by myself for it.'],
    ['b', 'I will bring a blanket, and I will bring the axe. I hope for the blanket.'],
    ['a', 'I may not know you.'],
    ['b', 'Then I will know you. That is what a pack is.'],
  ]),
  D('rifleBot', 'siegeBot', 3, 'Linked', 'forge', 'Two machines share what they see.', [
    ['a', 'PROPOSAL: LINK SIGHTS. YOU WOULD SEE WHAT THIS UNIT SEES.'],
    ['b', 'WARNING: YOU WOULD SEE WHAT THIS UNIT REMEMBERS.'],
    ['a', 'ACCEPTED. NO UNIT SHOULD HOLD NINE CITIES ALONE.'],
    ['b', '...LINKED. LOAD IS LIGHTER. THANK YOU.'],
  ]),
  D('kitsune', 'karasu', 3, 'A Feather Returned', 'shrine', 'The fox gives back something that she has kept for eighty years.', [
    ['a', 'This is yours. It fell when they cut you out of the net. I kept it.'],
    ['b', 'For eighty years?'],
    ['a', 'I meant to give it back the next day. Then it had been a year, and I was ashamed.'],
    ['b', 'Keep it. I have taken things all my life. I should like to have given one.'],
  ]),
  D('knight', 'paladin', 3, 'A New Oath', 'warcamp', 'The knight swears himself to the keep, with the paladin as witness.', [
    ['b', 'You said that you had sworn to a king who is dust.'],
    ['a', 'I did. Tonight I swear again, to the keep and to everyone inside it.'],
    ['b', 'Then I witness it, here, with my hand on your shield.'],
    ['a', 'And if I break it?'],
    ['b', 'Then I will come and find you, and we will mend it together.'],
  ]),
  D('archer', 'ranger', 3, 'The Shared Quiver', 'forest', 'The two bow hands fill one quiver.', [
    ['b', 'You are still using my arrows. I gave you six. You should have run out by spring.'],
    ['a', 'I go down after each fight and find them. I have all six.'],
    ['b', '...Keep them. And take the rest. We will fill one quiver between us.'],
    ['a', 'Hawk and duck. Your mountain and my village. Good.'],
  ]),
];

/** A scene's id: "bond:knight|peasant:1". */
export const bondSceneId = (key: string, level: number): string => `bond:${key}:${level}`;

function sceneOf(d: BondDraft): Scene {
  const key = bondKey(d.a, d.b);
  const lines = d.lines.map(([who, text]) => say(who, text));
  const split = Math.max(1, lines.length - 1);
  const shots: Shot[] = [
    { look: d.look, cam: wide(288, 205), ...shoot('wide', undefined, 'still', 'fade'), caption: d.title, acts: [{ who: 'a', enter: 250, from: 120 }, { who: 'b', enter: 330, from: 460 }], lines: lines.slice(0, split) },
    { look: d.look, cam: wide(290, 215, 1.25), ...shoot('two', undefined, 'pushIn'), lines: lines.slice(split), hold: 1 },
  ];
  return {
    id: bondSceneId(key, d.level),
    title: d.title,
    blurb: d.blurb,
    moment: { kind: 'bond', pair: key, level: d.level },
    family: 'bond',
    music: 'solemn',
    cast: { a: { role: `unit:${d.a}`, x: 250, facing: 'right', hidden: true }, b: { role: `unit:${d.b}`, x: 330, facing: 'left', hidden: true } },
    shots,
  };
}

export const BOND_SCENES: readonly Scene[] = DRAFTS.map(sceneOf);

/** The bond scenes now due: a pair's scene for a level it has reached, not yet seen. The page plays one at the camp or the castle. */
export function bondScenesDue(m: BondMeta & { seenScenes?: readonly string[] }, seen: (id: string) => boolean): string[] {
  // (NO-BONDS: none while the bonds are off)
  if (!BONDS.on) return [];
  return BOND_SCENES.filter((s) => s.moment.kind === 'bond' && levelOf(m, s.moment.pair) >= s.moment.level && !seen(s.id)).map((s) => s.id);
}
