// The hero quests (SECRET-HEROES, the owner's ask: "let's add some quests in which a hero comes from"): ten tales, three and then seven
// more (HERO-TALES-2), each told by its own giver by the tavern's fire, two or three parts long, ending in a quest battle of its own
// (`../taleBattleData.ts`) and a secret hero joining at the hand-in. Until then the hero is only "the stranger": no part names them,
// and the reward reads as the tease.
//
// - **The Thing at the Fold** (Old Maud, a shepherd): opens with the Beast Packs cleared, where the Werewolf used to be earned. Vuk.
// - **A Captain in Chains** (Brannock, the turnkey): opens with three armies cleared and asks for twenty army waves won. Harrow.
// - **The Iron Pilgrim** (Edda Coalbrook, a forge-hand): opens with the Golem Forge cleared, and asks for its waves on Hard, as the
//   Juggernaut's old milestone did. Kerem.
//
// HERO-TALES-2, the owner's call: the other seven earned heroes come by a tale too, built the same way:
// - **The Ledger of the Unburied** (Sexton Pell): opens with the Undead Legion cleared, asks for its waves on Hard (where the Reaper was
//   earned). Vesper.
// - **The Pawned Blade** (Ottilie Marsh, a pawnbroker): opens with the Infernal Host cleared, asks for its waves on Hard. Aram.
// - **The Banner in the Mist** (Kiku, a lantern-seller): opens with the Yokai Night Parade cleared, asks for its waves on Elite. Hideo.
// - **The Second Throne** (Master Fenwick, the herald): opens with six armies cleared, asks for three army boss waves on Hard or harder
//   and three daily challenges cleared. Edmund.
// - **Yesterday's Visitor** (Hesper Tock, a clockmaker): opens with five armies cleared, asks for four army boss waves on Hard or harder
//   (it asked for the Calamity's deep guardians until CALAMITY-GONE: what it asked while the Calamity was hidden is its own now). Adaeze.
// - **The Scorched Eyrie** (Wren Halloway, a falconer): opens with six armies cleared and an Elite clear, asks for two armies cleared on
//   Elite (it asked for Calamity clears at an Ascension until CALAMITY-GONE, as the Visitor's). Tiziri.
// - **The Fallen Star** (Ivy Penhallow, the bestiary's keeper): opens with a third of the bestiary met (the Great Sage came at half).
//   Seydou.
//
// A tale's parts follow each other by `after` and go up on the board at once (`offerTales`, the `tale` slot). A save that has the hero
// already (an old save that earned it by its milestone) is told the same tale and paid the `instead` reward. Pure data.

import type { QuestDef } from '../questData';

export const TALE_QUESTS: readonly QuestDef[] = [
  /* ------------------------------------------------------------ The Thing at the Fold: the Werewolf */
  {
    id: 'taleFoldTracks',
    title: 'The Thing at the Fold, I: Tracks',
    giver: 'shepherd',
    needs: { kind: 'army', army: 'beasts' },
    text: 'Win 5 waves of the Beast Packs',
    offer: [
      'Something comes to my fold at night, and it is not after the lambs. I have not lost one since it started. The folds on either side of me have lost a score.',
      'The tracks go on two feet for half the way, and four for the rest. Drive off the packs on that hill, so that I can see whose tracks are left.',
    ],
    going: 'I sat up with the lamp. It sat up too, just past the light. I talked to it a little. I live alone, you see.',
    done: ['The hill is clear, and there is one set of tracks. They go into my fold, and they do not come out. I have put a blanket over the gate, where he can reach it.'],
    goal: { kind: 'wavesWon', n: 5, army: 'beasts' },
    reward: { crowns: 150, stones: 2 },
    mood: 'eerie',
  },
  {
    id: 'taleFoldNight',
    title: 'The Thing at the Fold, II: The Moonlit Fold',
    giver: 'shepherd',
    needs: { kind: 'army', army: 'beasts' },
    after: 'taleFoldTracks',
    text: 'Win the quest battle The Moonlit Fold (Kwame or Minh must fight)',
    offer: [
      'He spoke to me last night, through the boards. It is a full moon tomorrow, and the white-eyed one who leads the pack is coming for him. It was she who bit him. She thinks that he is hers.',
      'He wanted to go off and meet her alone on the hill, so that I would come to no harm. I told him to stop where he was, and that I would ask for help. I am asking.',
    ],
    going: 'He has told me to bar my door tomorrow and not to open it, whoever it is that calls. Whoever it is, he said. Even if it is him.',
    done: ['I did open it, in the end. It was morning, and he was asleep in the straw with a lamb on his chest. He was a woodsman once. He has a name, and he has told it to me. He would like to stand with whoever stood with him.'],
    goal: { kind: 'battle', n: 1, battle: 'moonFold' },
    reward: { hero: { kind: 'werewolf', tease: 'the stranger answers your call', instead: { crowns: 400, stones: 4 } }, keepsake: "A shepherd's crook with tooth-marks in it" },
    mood: 'warm',
  },

  /* ------------------------------------------------------------ A Captain in Chains: the Dread Pirate */
  {
    id: 'taleChainsWorth',
    title: 'A Captain in Chains, I: What Is It Worth?',
    giver: 'gaoler',
    needs: { kind: 'armies', n: 3 },
    text: 'Win 20 army waves',
    offer: [
      'We pulled a man out of the moat, in chains that nobody here put on him. He should have been drowned. He was not even cold. He says that he is a captain, and that the sea will be wanting him back.',
      'He said, "Is it worth stopping for, this keep?" I told him that he could judge for himself. There is a grate in his cell that looks out on the field. Win twenty waves where he can see you.',
    ],
    going: 'He stands at that grate all day. He keeps a tally on the wall, with a bit of slate. He has not said a word about it.',
    done: ['When you had won the twentieth he turned round and asked how many of you had died. I told him. He was quiet for a good while. "I have never kept a crew that long," he said.'],
    goal: { kind: 'wavesWon', n: 20, mode: 'army' },
    reward: { crowns: 200, stones: 2 },
    mood: 'mysterious',
  },
  {
    id: 'taleChainsCrew',
    title: 'A Captain in Chains, II: The Voices in the Wall',
    giver: 'gaoler',
    needs: { kind: 'armies', n: 3 },
    after: 'taleChainsWorth',
    text: 'Fell 40 skeletons',
    offer: [
      'There are voices in his cell at night. I thought that he had someone in there. It is his crew. They went down with him twice, and he came back, and they did not, and they talk to him.',
      'Some of them are walking. They are bone now, and they march with whoever will have them. He says that each one you break is one voice that can stop. There are forty.',
    ],
    going: 'He says their names along with them, so that they will know he is listening. I have been a turnkey for a long time. I have never had to go and stand outside before.',
    done: ['There were fewer voices last night. He slept an hour. But the ones who are left are not calling out to him any more. They are calling out to the tide.'],
    goal: { kind: 'kills', n: 40, family: 'skeletons' },
    reward: { crowns: 250, chest: 'bronze' },
    mood: 'eerie',
  },
  {
    id: 'taleChainsTide',
    title: 'A Captain in Chains, III: The Tide in the Moat',
    giver: 'gaoler',
    needs: { kind: 'armies', n: 3 },
    after: 'taleChainsCrew',
    text: 'Win the quest battle The Tide in the Moat (Kenji or Ayame must fight)',
    offer: [
      'It is spring tide tonight. The moat comes up to the cell grates, and his crew will come up with it, to take him down for the third time. He asked me to leave the key on the hook, and go home to my wife.',
      'I am not going to do that. He has done nothing here but stand at a window. Will you hold the bank with me?',
    ],
    going: 'He has wrapped the chains round his fists. He told me that if it goes badly I am to shut the grate, and I am not to look.',
    done: ['The water went down, and they went with it, and he was still standing there. He called out to them, all their names, and he told them he would not strike his flag. I unlocked the chains. He would like to sail with you, if you will have him.'],
    goal: { kind: 'battle', n: 1, battle: 'chainsTide' },
    reward: { hero: { kind: 'dreadPirate', tease: 'the prisoner answers your call', instead: { crowns: 500, stones: 4 } }, keepsake: 'A set of rusted manacles, unlocked' },
    mood: 'heroic',
  },

  /* ------------------------------------------------------------ The Iron Pilgrim: the Juggernaut */
  {
    id: 'taleIronSlag',
    title: 'The Iron Pilgrim, I: Footprints in the Slag',
    giver: 'smith',
    needs: { kind: 'army', army: 'golems' },
    text: 'Win 6 waves of the Golem Forge on Hard',
    offer: [
      'When a fortress falls, the Golem Forge hauls off the stones and makes soldiers of them. Three weeks ago one of the stones got up. The prints go out of the slag heap, each as long as a cart, and they do not go back.',
      'I have worked near that Forge my whole life, and nothing has ever walked away from it. Push in there on Hard, and find out what is going after it.',
    ],
    going: 'I followed the prints as far as the well. It had sat down there. It had mended the wall while it was sitting.',
    done: ['So they are hunting it. The Forge wants its stone back. I came out of that mountain on my own feet too, when nobody else did. I would like it to have a chance.'],
    goal: { kind: 'wavesWon', n: 6, army: 'golems', tier: 1 },
    reward: { crowns: 400, stones: 3 },
    mood: 'mysterious',
  },
  {
    id: 'taleIronMarch',
    title: 'The Iron Pilgrim, II: The Long March',
    giver: 'smith',
    needs: { kind: 'army', army: 'golems' },
    after: 'taleIronSlag',
    text: 'Win the quest battle The Long March (Kwame or Ravi must fight)',
    offer: [
      'It is on the road now, in the open. It carries a door on its back. That was the gate of its fortress. Everybody behind that gate starved, and it had to stand there and hold it shut.',
      'The Forge has sent the Foreman, who counts every stone, and will not stop until the count is right. Go and stand in the road. I do not think that anyone has ever stood in front of it before.',
    ],
    going: "It has walked all night. It stopped once, to lift a tree off somebody's cart. Then it went on.",
    done: ['It is sitting by my fire. It moves very carefully, as if everything here could break. It says a wall that only stands cannot save anyone, and it asked which way your keep is. It told me its name. It hung its door on my forge, and I said no, that is yours, and it said, "Not now."'],
    goal: { kind: 'battle', n: 1, battle: 'ironMarch' },
    reward: { hero: { kind: 'juggernaut', tease: 'the walker answers your call', instead: { crowns: 800, stones: 5 } }, keepsake: 'The gate of a starved fortress, with the mark of a great hand' },
    mood: 'warm',
  },

  /* ------------------------------------------------------------ The Ledger of the Unburied: the Reaper (HERO-TALES-2) */
  {
    id: 'taleLedgerUncounted',
    title: 'The Ledger of the Unburied, I: The Uncounted',
    giver: 'sexton',
    needs: { kind: 'army', army: 'undead' },
    text: 'Win 6 waves of the Undead Legion on Hard',
    offer: [
      "Every soul that I bury goes into my ledger, with the name and the date, and one thing that somebody remembered of them. The Legion's dead were never written down by anyone. I believe that is why they cannot lie still.",
      'There is a man who sits in my yard at night, with a lantern and a scythe. He does no harm. Push the Undead Legion back on Hard. I think that he is waiting for them.',
    ],
    going: 'He has my spare ledger open on his knee. Each time one of them falls, out there, he bends his head and writes.',
    done: ['He has filled four pages. I read them when he had gone. "Afraid of thunder." "Sang to her cows." I do not know how he knows. I have been doing this for fifty years, and I sat down on the wall and wept.'],
    goal: { kind: 'wavesWon', n: 6, army: 'undead', tier: 1 },
    reward: { crowns: 300, stones: 3 },
    mood: 'eerie',
  },
  {
    id: 'taleLedgerBell',
    title: 'The Ledger of the Unburied, II: The Bell at Midnight',
    giver: 'sexton',
    needs: { kind: 'army', army: 'undead' },
    after: 'taleLedgerUncounted',
    text: "Fell 60 of the Undead Legion's foes",
    offer: [
      'He spoke to me. He told me that the Legion keeps a roll as well, and every name that goes into our book is one lost from theirs. They mean to have them back. They will begin with whoever holds the pen.',
      'That is him and me. He was very sorry about it. Bring down sixty more, wherever you meet them, so that there are fewer who can come.',
    ],
    going: 'The bell rang by itself at midnight, and he put his hand on it, and it stopped. He told me that I might go home, if I was afraid. I said that I would rather finish the page.',
    done: ['Sixty more. We wrote them down together, he and I, turn about. He knows the hour, and I know how to spell. They will come for the book now. He says it will be on the night the bell rings thirteen.'],
    goal: { kind: 'kills', n: 60, ofArmy: 'undead' },
    reward: { crowns: 350, chest: 'bronze' },
    mood: 'mysterious',
  },
  {
    id: 'taleLedgerThirteen',
    title: 'The Ledger of the Unburied, III: The Thirteenth Bell',
    giver: 'sexton',
    needs: { kind: 'army', army: 'undead' },
    after: 'taleLedgerBell',
    text: 'Win the quest battle The Thirteenth Bell (Natsu or Ravi must fight)',
    offer: [
      'It is tonight. They are coming over the yard wall for the ledger, and he is going to stand in the gate and stop them, by himself, as he does everything.',
      'I am seventy-three, and no use to him there. I asked him if anybody ever sat with him. He did not seem to understand the question. Please go and stand there with him.',
    ],
    going: 'I am in the chapel with the book on my knees. I am reading them out, one after another, so that they will not be frightened of the noise.',
    done: ['The yard is quiet, and there is not one in it without a name. He asked if your keep had a roll, and whether there was anybody to sit with the dying. I said that there ought to be. He told me his own name then, and I wrote it down. I put: "Never let anyone go alone."'],
    goal: { kind: 'battle', n: 1, battle: 'thirteenthBell' },
    reward: { hero: { kind: 'reaper', tease: 'the visitor answers your call', instead: { crowns: 600, stones: 5 } }, keepsake: 'A ledger, its last line left blank' },
    mood: 'solemn',
  },

  /* ------------------------------------------------------------ The Pawned Blade: the Demon Swordsman (HERO-TALES-2) */
  {
    id: 'talePawnTicket',
    title: 'The Pawned Blade, I: Ticket Thirteen',
    giver: 'pawnbroker',
    needs: { kind: 'army', army: 'infernal' },
    text: 'Win 6 waves of the Infernal Host on Hard',
    offer: [
      'A man came in at midnight and laid a black sword on my counter. He asked me to keep it from him. He did not want money for it. "If I ask for it back," he said, "do not give it to me until I can tell you my mother\'s name."',
      'It is awake. It talks, when the shop is empty. The Infernal Host forged it, and they have begun to ask along the street. Push them back on their harder days, and buy him some time.',
    ],
    going: 'He came to the window tonight, and stood there with his hands under his arms. I shook my head at him. He thanked me, and went away.',
    done: ['He came in this morning and told me her name. It was Nare. He says he can carry it now, if he is the one who chooses where it feeds. But the Host know where it is. They are coming for it, and for him.'],
    goal: { kind: 'wavesWon', n: 6, army: 'infernal', tier: 1 },
    reward: { crowns: 500, stones: 3 },
    mood: 'eerie',
  },
  {
    id: 'talePawnCollectors',
    title: 'The Pawned Blade, II: The Collectors',
    giver: 'pawnbroker',
    needs: { kind: 'army', army: 'infernal' },
    after: 'talePawnTicket',
    text: 'Win the quest battle The Host on Lantern Row (Kenji or Minh must fight)',
    offer: [
      'They are coming up Lantern Row tonight. They mean to take the sword, and him, and to burn the street for having hidden them. There are nine families in this street.',
      'He was going to go out to them alone, and let them have him. I took hold of his sleeve. I am not brave, but I have run this shop for thirty years, and I have never yet given up something that was left in my care.',
    ],
    going: 'I have given him back the sword. He is standing in the road with it, in front of my door, and he is shaking. He is still there.',
    done: ['The street is standing. He gave me the ticket back, and he had written on it: "Paid". He took up that sword because his village had no other, he said, and it has been the only thing he had ever since. I told him that there was a keep where he might stand beside people. He has told me his name.'],
    goal: { kind: 'battle', n: 1, battle: 'debtCollectors' },
    reward: { hero: { kind: 'demonSwordsman', tease: 'the customer answers your call', instead: { crowns: 800, stones: 5 } }, keepsake: 'Pawn ticket number thirteen, redeemed' },
    mood: 'heroic',
  },

  /* ------------------------------------------------------------ The Banner in the Mist: the Samurai Commander (HERO-TALES-2) */
  {
    id: 'taleBannerLanterns',
    title: 'The Banner in the Mist, I: Lanterns on the Road',
    giver: 'lantern',
    needs: { kind: 'army', army: 'yokai' },
    text: 'Win 5 waves of the Yokai Night Parade on Elite',
    offer: [
      'The lanterns on my shrine road are going out, one after another. It is the Night Parade; it is coming nearer. They stop at one place only. There is a banner planted in the mist, and somebody standing under it.',
      'I do not know how long he has been there. The Parade goes round him. Walk against it on its fiercest nights, on Elite, and we may be able to reach him.',
    ],
    going: 'I left a lantern at the foot of the banner. In the morning it was still burning. He had trimmed the wick for me.',
    done: ['I got close enough to see him. The banner has been torn and mended in nine places. He bowed to me as if I were a queen, and then he heard the crows, and turned round to face them, and forgot that I was there.'],
    goal: { kind: 'wavesWon', n: 5, army: 'yokai', tier: 2 },
    reward: { crowns: 600, stones: 4 },
    mood: 'mysterious',
  },
  {
    id: 'taleBannerCrows',
    title: "The Banner in the Mist, II: The Crows' Tally",
    giver: 'lantern',
    needs: { kind: 'army', army: 'yokai' },
    after: 'taleBannerLanterns',
    text: 'Fell 30 crow tengu and crow seers',
    offer: [
      "The Parade's crows fly over him all day. They call out to him in the voices of the men he lost, one after another, and ask him why he is still alive. He does not answer. I have seen his hands.",
      'Bring them down, wherever they fly. Thirty of them would be enough to let him hear himself think.',
    ],
    going: 'There are black feathers on the shrine steps every morning. He sweeps them up. He is very careful about it, as though somebody might come to inspect.',
    done: ['It is quiet over the road. He sat down, for the first time, on the bottom step. He told me there had been a hundred men, and a bridge, and he told me every name. It took a long while. I was glad that I had oil enough.'],
    goal: { kind: 'kills', n: 30, foes: ['yokaiCrow', 'yokaiSeer'] },
    reward: { crowns: 600, chest: 'silver' },
    mood: 'eerie',
  },
  {
    id: 'taleBannerNight',
    title: 'The Banner in the Mist, III: Every Lantern Lit',
    giver: 'lantern',
    needs: { kind: 'army', army: 'yokai' },
    after: 'taleBannerCrows',
    text: 'Win the quest battle A Hundred Lanterns (Ayame or Kwame must fight)',
    offer: [
      'The Nine-Tailed Fox is bringing the whole Parade up this road tonight. He says that he will hold it. He always says that. He has never once said that he would live.',
      'I have a hundred lanterns, and I am lighting them all, one for each man he had. I want him to look round and see that road full. And I want him to see you in it.',
    ],
    going: 'They are all lit. He came to look, and he walked down the whole row. He stopped at some of them.',
    done: ['They were all burning at sunrise. He stood there, and I saw him understand that he had been relieved. He pulled the banner up out of the ground himself. "It was held," he said, to the lanterns. Then he looked about him, and said that he had no post now. I told him about your gate.'],
    goal: { kind: 'battle', n: 1, battle: 'hundredLanterns' },
    reward: { hero: { kind: 'samuraiCommander', tease: 'the soldier answers your call', instead: { crowns: 900, stones: 6 } }, keepsake: 'A paper lantern, lit for the hundredth man' },
    mood: 'heroic',
  },

  /* ------------------------------------------------------------ The Second Throne: the Tyrant (HERO-TALES-2) */
  {
    id: 'taleThroneSummons',
    title: 'The Second Throne, I: A Summons',
    giver: 'herald',
    needs: { kind: 'armies', n: 6 },
    text: 'Win 3 Hard or harder army boss waves',
    offer: [
      'I have been herald here for thirty years, and I must report something that I cannot explain. There is a second throne in the throne room. It is burnt down one side. There is a man in it, in a heavy crown, and he does not speak except to pass sentence.',
      "He has asked for the enemy's great commanders to be brought to justice. Three, on Hard or harder. I do not believe that he will move until it is done. I am not certain that he can.",
    ],
    going: 'I went in at midnight, to see to the candles. "Is the law still kept in this house?" he said. I told him that we tried to.',
    done: ['I read out the names of the three to him. He asked what each had done, and he listened to all of it. Then he said, "They would have been hanged in my day. I would have watched." He did not say it as if he were proud.'],
    goal: { kind: 'bossDown', n: 3, mode: 'army', tier: 1 },
    reward: { crowns: 600, stones: 4 },
    mood: 'mysterious',
  },
  {
    id: 'taleThroneContempt',
    title: 'The Second Throne, II: The Roads Outside',
    giver: 'herald',
    needs: { kind: 'armies', n: 6 },
    after: 'taleThroneSummons',
    text: 'Clear 3 daily challenges',
    offer: [
      'I asked him how he came here. He judged a kingdom for forty years, and he told me that in all that time he had never gone out to see where the people lived whom he sent to die. His throne burned with him in it.',
      'He asked if I would tell him what the daily road is like. I am a herald. I have only ever announced it. Clear it for three days, and bring me word of what you see, and I will read it to him.',
    ],
    going: "I read him today's. There was a woman with a barrow in it. He wished to know what was in the barrow. I could not tell him. Would you find out?",
    done: ['It was her grandmother. I told him. He put his hand over his eyes. Now those that he condemned are gathering, living and dead, orc and ogre: they mean to come here and pull him down. He says that it is their right.'],
    goal: { kind: 'clearDaily', n: 3 },
    reward: { crowns: 700, chest: 'silver' },
    mood: 'solemn',
  },
  {
    id: 'taleThroneAppeal',
    title: 'The Second Throne, III: The Appeal',
    giver: 'herald',
    needs: { kind: 'armies', n: 6 },
    after: 'taleThroneContempt',
    text: 'Win the quest battle The Appeal (Kwame or Ayame must fight)',
    offer: [
      'They come tonight, by the breach in the east wall. He intends to sit there and let them. I have never contradicted a crowned head in my life. I told him that it was cowardice.',
      'He looked at me for a long time. Then he said that he would stand, if there was anybody who would stand with him. I said that I would ask. I am asking you, in my own name, not as herald.',
    ],
    going: 'I have put on my tabard. If this is to be the last time I announce anyone, I would like to do it properly.',
    done: ['He got up out of that chair, and it fell to ash behind him. He has asked to be of use, and not to be obeyed. He gave me his name, all of it, and the names of the ones he had wronged, and asked me to announce those first. It took most of the evening. Nobody left the hall.'],
    goal: { kind: 'battle', n: 1, battle: 'theAppeal' },
    reward: { hero: { kind: 'tyrant', tease: 'the one on the second throne answers your call', instead: { crowns: 1000, stones: 6 } }, keepsake: "A judge's gavel, burnt down one side" },
    mood: 'heroic',
  },

  /* ------------------------------------------------------------ Yesterday's Visitor: the Time Witch (HERO-TALES-2) */
  {
    id: 'taleClockStopped',
    title: "Yesterday's Visitor, I: The Stopped Clocks",
    giver: 'clock',
    needs: { kind: 'armies', n: 5 },
    text: 'Win 4 Hard or harder army boss waves',
    offer: [
      'At a quarter past three this morning every clock in my shop stopped. Then a woman came in out of the dark, and thanked me, and took my hand. She knew my name. She said that I had been kind to her, on a night that has not happened yet.',
      'She told me that the great commanders have been given stolen hours to live on, and that is why they do not stay dead. Fell four of them on Hard or harder, and some of the hours will come home.',
    ],
    going: 'The clocks are going again. They are all wrong, and each one by a different amount. I have not touched them. I am a little afraid to.',
    done: ["Four, and the old clock from my father's house has begun to strike again. She came back. She has seen this street burn, she told me, again and again, and each time she turned it back, and it burned. She said that this time there was a light on in my window. That was new."],
    goal: { kind: 'bossDown', n: 4, mode: 'army', tier: 1 },
    reward: { crowns: 700, stones: 4 },
    mood: 'mysterious',
  },
  {
    id: 'taleClockHour',
    title: "Yesterday's Visitor, II: The Hour Out of Place",
    giver: 'clock',
    needs: { kind: 'armies', n: 5 },
    after: 'taleClockStopped',
    text: 'Win the quest battle The Hour Out of Place (Ravi or Natsu must fight)',
    offer: [
      'It comes tonight, at a quarter past three. She calls it the Hour-Eater. It ate the last hour of her city, and she has fought it four hundred times. She has lost four hundred times. She said so quite calmly.',
      'I asked her what was different now. She looked round at my clocks, and the kettle, and me. "I was always by myself," she said. So, would you come?',
    ],
    going: "She has set her hourglass on my counter, beside my father's clock. She keeps looking at the door. I believe that she is hoping.",
    done: ['Every clock in the shop struck four. She did not move. I do not think that she had ever heard it strike four. Then she laid her head down on my counter and slept, and I put my coat over her. When she woke she said, "And what comes next?" I had to tell her that nobody knows. She was so happy.'],
    goal: { kind: 'battle', n: 1, battle: 'hourOutOfPlace' },
    reward: { hero: { kind: 'timeWitch', tease: 'the visitor from yesterday answers your call', instead: { crowns: 1000, stones: 6 } }, keepsake: 'A pocket watch, stopped at four and started again' },
    mood: 'heroic',
  },

  /* ------------------------------------------------------------ The Scorched Eyrie: the Queen Dragoon (HERO-TALES-2) */
  {
    id: 'taleEyrieAsh',
    title: 'The Scorched Eyrie, I: Feathers and Ash',
    giver: 'falconer',
    needs: { kind: 'all', of: [{ kind: 'armies', n: 6 }, { kind: 'tier', tier: 2 }] },
    text: 'Clear an army on Elite or harder twice',
    offer: [
      'My hawks will not leave the mews. There is smoke on the high crags, and there was a scale on the roof this morning as big as my hand. Something has come here from a long way off, and it is hurt. I know how a hurt thing flies.',
      'It is being hunted. The Elite armies are searching the peaks for it. Break two of them, and it might have time to rest.',
    ],
    going: 'It went over at noon, very low. There is somebody riding it. She was lying along its neck, and she had her arms round it.',
    done: ['The smoke has thinned, and I climbed up as near as I dared. There is a nest, with two eggs in it. The rider was a girl when they put a crown on her, I think; she wears it still. She held up her hand to me, and I held up mine. Then I heard the ogres on the lower path.'],
    goal: { kind: 'clearArmy', n: 2, tier: 2 },
    reward: { crowns: 800, stones: 5 },
    mood: 'mysterious',
  },
  {
    id: 'taleEyrieNets',
    title: 'The Scorched Eyrie, II: The Net-Men',
    giver: 'falconer',
    needs: { kind: 'all', of: [{ kind: 'armies', n: 6 }, { kind: 'tier', tier: 2 }] },
    after: 'taleEyrieAsh',
    text: "Fell 40 of the Ogre Clans' foes",
    offer: [
      'The Ogre Clans hunt whatever flies. They cut the wings first, so that it can be walked to market. I have had falcons brought to me, after. I do not want to talk about it.',
      'They know there is a wyvern on my crag, and eggs. Fell forty of them, wherever they are, and it may be that the rest will not climb.',
    ],
    going: 'I found nets on the lower crag, and cut three. When I looked up, the rest had been cut from above. She must have done it in the dark.',
    done: ['There are fewer, but their chief is coming himself. She told me about the passes where her people fell. She was sixteen. That wyvern was the only living thing that came out of there with her. She is not going to leave it, and it is not going to leave the eggs.'],
    goal: { kind: 'kills', n: 40, ofArmy: 'ogres' },
    reward: { crowns: 700, chest: 'gold' },
    mood: 'grim',
  },
  {
    id: 'taleEyrieNest',
    title: 'The Scorched Eyrie, III: The Nest',
    giver: 'falconer',
    needs: { kind: 'all', of: [{ kind: 'armies', n: 6 }, { kind: 'tier', tier: 2 }] },
    after: 'taleEyrieNets',
    text: 'Win the quest battle The Scorched Eyrie (Natsu or Ayame must fight)',
    offer: [
      'He climbs tonight, with all of his clan. She has had no sleep in four days, and the wyvern cannot lift its left wing. They are going to stay there and die on that nest unless somebody comes.',
      'Nobody came for her people, at the passes. I should like her to see what it looks like when somebody does. Take a cloak. It is a hard climb.',
    ],
    going: 'There is fire up on the crags, in short bursts, and long gaps in between. I count the gaps. I am on the path with bandages.',
    done: ["When I got there they were all sitting round the nest, your heroes and her, with the wyvern's wing spread over them against the snow. One of the eggs was moving. She said that she has a crown and no country. She would like to stand on a wall, and guard somebody's children while hers are small. I told her which wall."],
    goal: { kind: 'battle', n: 1, battle: 'scorchedEyrie' },
    reward: { hero: { kind: 'dragoon', tease: 'the rider on the crags answers your call', instead: { crowns: 1200, stones: 7 } }, keepsake: "A wyvern's scale, still warm" },
    mood: 'heroic',
  },

  /* ------------------------------------------------------------ The Fallen Star: the Great Sage (HERO-TALES-2) */
  {
    id: 'taleStarMargins',
    title: 'The Fallen Star, I: Notes in the Margin',
    giver: 'archivist',
    needs: { kind: 'bestiary', share: 0.35 },
    text: "Fell 30 of the Labyrinth's foes",
    offer: [
      'Somebody has been writing in my bestiary at night. The notes are small and exact, and they are all true. Beside the entry for the Legion he has put: "They were a choir school." I did not know that. Nobody knows that.',
      'The last note says that a star has fallen into the Labyrinth, and that the maze is feeding upon it. He asks if someone would clear a path. He writes "please" twice.',
    ],
    going: 'There was a new one this morning, on the Minotaur\'s page. "He was shut in there as a calf." I have been sitting here looking at it.',
    done: ['You reached the place, and it was empty; the star had gone on, down into the crystal caves. I found the one who writes. He is an old man, and he was on our roof, counting. His library burned. He got the students out, and he left the books. He said that he had missed the sound of pages.'],
    goal: { kind: 'kills', n: 30, ofArmy: 'labyrinth' },
    reward: { crowns: 500, stones: 3 },
    mood: 'mysterious',
  },
  {
    id: 'taleStarCaves',
    title: 'The Fallen Star, II: What the Golems Build',
    giver: 'archivist',
    needs: { kind: 'bestiary', share: 0.35 },
    after: 'taleStarMargins',
    text: 'Fell 20 crystal golems',
    offer: [
      'The crystal golems are leaving the Forge and walking to the caves, as moths go to a lamp. He has shown me on his charts. They have found the star, and they are building a body round it.',
      'They do not mean any harm by it, he thinks. They are cold, and it is warm. But it is alive, and they are shutting it in. Fell twenty, so that what they build stays small.',
    ],
    going: 'He goes up to the roof as soon as it is dark. There is a gap in the sky where it was. He stands so that he can see the gap.',
    done: ['They have stopped coming, but there were enough. It is standing: a giant of sapphire, with the star inside. He can hear it. The stars talk to him; he did not want me to think that he was mad. It is asking to go home, over and over, and it does not know that it is crushing everything in its way.'],
    goal: { kind: 'kills', n: 20, foes: ['crystalGolem'] },
    reward: { crowns: 600, chest: 'silver' },
    mood: 'eerie',
  },
  {
    id: 'taleStarHome',
    title: 'The Fallen Star, III: The Way Home',
    giver: 'archivist',
    needs: { kind: 'bestiary', share: 0.35 },
    after: 'taleStarCaves',
    text: 'Win the quest battle The Star-Hearted (Minh or Kenji must fight)',
    offer: [
      'It will begin to climb tonight, and the town lies between the caves and the hill. He must get close enough to the heart to speak to it. He is over seventy. He has asked me to keep his charts, in case.',
      'I told him that he can come and ask for them himself in the morning. Please see that he does.',
    ],
    going: 'His charts are on my desk. I have not put them away. I have only straightened the edges.',
    done: ['I saw it go up from my window, one spark, very slowly, and then the gap was not there any more. He came in at sunrise, covered in dust, and asked for his charts, and we both pretended that there was something in our eyes. He has a name. I have written it in the front of the bestiary, where the authors go.'],
    goal: { kind: 'battle', n: 1, battle: 'starHearted' },
    reward: { hero: { kind: 'sage', tease: 'the star-counter answers your call', instead: { crowns: 900, stones: 6 } }, keepsake: 'A star chart with no gap in it' },
    mood: 'heroic',
  },
];
