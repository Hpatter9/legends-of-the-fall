// The quest battles (batch 2 of the quests design, `docs/notes/quests-summons-design.md`): eleven one-off fights, each opened by a
// quest from a fitting giver (`questData/battles.ts`), each on a land of its own, with its own waves, a boss of its own (a name and a
// title on an existing boss, who keeps its kit and its signature attacks), a required cast from the real roster, and a short story in
// the cinematics' style before it and a beat after a win. The voice: `docs/design/voice.md`, in British spelling. Lines name the heroes
// filling a slot of several by `{a}`, `{b}` (the actor's own name), so the words fit whoever came. Pure data: the rules are in
// `questBattles.ts`.

import { close, say, shoot, tell, wide, type CastMember, type Scene, type Shot } from './sceneKit';
import type { Area } from './board';
import type { QuestBattle } from './questBattles';
import { heroName } from './heroNames';

export const hero = (kind: string, x: number, more: Partial<CastMember> = {}): CastMember => ({ role: `unit:${kind}`, x, facing: 'right', name: heroName(kind), ...more });
export const foe = (kind: string, x: number, scale = 1.2, more: Partial<CastMember> = {}): CastMember => ({ role: `unit:${kind}`, x, facing: 'left', scale, ...more });

/** A story: its cast and shots, in the cinematics' own shape (played by the page's scene player, not kept in the Scenes list). The
 *  story before a battle ends on a smash cut into the fight; the beat after fades (CINE-001: the shot language, `sceneKit.ts`). */
export const story = (id: string, title: string, look: Area, cast: Scene['cast'], shots: Shot[]): Scene => ({
  id: `qb-${id}`,
  title,
  blurb: title,
  moment: { kind: 'questBattle', battle: id },
  music: 'solemn',
  out: id.endsWith('After') ? 'fade' : 'smash',
  cast,
  shots: shots.map((s, i) => (i === 0 ? { look, fx: ['fadeIn'], ...s } : s)),
});
/** A quest giver, heard over the opening: their face fills the picture as they speak (`face:<giver>`). */
export const giver = (key: string, name: string): CastMember => ({ role: `face:${key}`, x: 0, facing: 'right', hidden: true, name });
/** A boss's title card, as it arrives: its title over its name. */
export const card = (name: string, title: string): Shot['title'] => ({ over: title, name });

export const QUEST_BATTLES: readonly QuestBattle[] = [
  {
    id: 'bridgeBlades',
    title: 'Two Blades on the Bridge',
    blurb: 'Kenji and Hideo go back to the eastern bridge, to take it from the Night Parade.',
    land: 'shrine',
    like: { army: 'yokai', wave: 11 },
    ease: 0.4,
    cast: [{ heroes: ['samurai'] }, { heroes: ['samuraiCommander'] }],
    waves: [
      { foes: ['yokaiFox', 'yokaiCrow', 'yokaiFox'] },
      { foes: ['yokaiCrow', 'yokaiFox', 'yokaiMonk', 'yokaiCrow'] },
      { foes: ['oniKing', 'yokaiFox', 'yokaiCrow', 'yokaiWitch'], boss: 'final' },
    ],
    boss: { name: 'The Bridge Oni', title: 'Who Chained the Eastern Bridge' },
    before: () =>
      story('bridgeBlades', 'Two Blades on the Bridge', 'shrine', { kenji: hero('samurai', 230), hideo: hero('samuraiCommander', 196), oni: foe('oniKing', 420, 1.3, { name: 'The Bridge Oni', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), rays: true, caption: 'The eastern bridge', lines: [tell('Lanterns on the water. Two men on the bridge. Both of them have been here before.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'pushIn'), lines: [say('kenji', 'I lost my first duel here, and he let me live. I was standing where you are now.')] },
        { cam: close(['kenji', 'hideo']), ...shoot('ots', 'hideo'), lines: [say('hideo', "Oda stood at this post. Then Shin. Then Shin's brother.")] },
        { cam: close('kenji'), ...shoot('close', 'kenji', 'still', 'match'), lines: [say('kenji', 'We can go back, if you wish it.', undefined, 0.6)] },
        { cam: close('hideo'), ...shoot('close', 'hideo', 'pushIn'), lines: [say('hideo', 'No. I left them here once. Stand on my right.')] },
        { cam: wide(420, 205), ...shoot('low', 'oni', 'pushIn', 'smash'), acts: [{ who: 'oni', enter: 420, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Bridge Oni', 'Who Chained the Eastern Bridge'), lines: [tell('At the far end, something with an iron club pulls a chain tight across the road.')] },
        { cam: close('oni'), ...shoot('dutch', 'oni', 'drift'), lines: [say('oni', 'You again, bridge-holder. You have brought me *one more*.', 'shout')] },
        { cam: close(['kenji', 'hideo']), ...shoot('two', undefined, 'snapZoom'), acts: [{ who: 'kenji', pose: 'strike' }], lines: [say('kenji', 'He has brought a friend.', 'whisper')] },
      ]),
    after: () =>
      story('bridgeBladesAfter', 'Two Blades on the Bridge', 'shrine', { kenji: hero('samurai', 260), hideo: hero('samuraiCommander', 226) }, [
        { cam: close('hideo'), ...shoot('close', 'hideo', 'pushIn'), lines: [say('hideo', 'It is dawn. I had not thought that I would see it from here again.')] },
        { cam: close('kenji'), ...shoot('close', 'kenji'), lines: [say('kenji', 'Tell me the rest of their names. We have time.')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), rays: true, hold: 1.4, lines: [tell('The lanterns drift on downriver. In the morning, people begin to cross.')] },
      ]),
  },
  {
    id: 'saltAndCannon',
    title: 'Salt and Cannon',
    blurb: "Tiago and Harrow on a sea cliff, against the drowned crew of Harrow's first ship.",
    land: 'highlands',
    like: { army: 'beasts', wave: 13 },
    ease: 1.3,
    cast: [{ heroes: ['buccaneer'] }, { heroes: ['dreadPirate'] }],
    waves: [
      { foes: ['skeleton', 'spearman', 'skeleton'] },
      { foes: ['skeleton', 'boneVolley', 'spearman', 'skeleton', 'boneVolley'] },
      { foes: ['boneCaptain', 'skeleton', 'boneVolley', 'spearman'], boss: 'final' },
    ],
    boss: { name: 'The Mate of the Constance', title: 'Speaker for Forty Drowned' },
    before: () =>
      story('saltAndCannon', 'Salt and Cannon', 'highlands', { tiago: hero('buccaneer', 236), harrow: hero('dreadPirate', 200), brine: foe('boneCaptain', 420, 1.3, { name: 'The Mate of the Constance', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), weather: 'rain', caption: 'A cliff over the grey sea', lines: [tell("Grey sea, grey sky, and under the water, men's voices singing a hauling song.")] },
        { cam: close('harrow'), ...shoot('close', 'harrow', 'pushIn'), weather: 'rain', lines: [say('harrow', 'That is my first crew. I would not turn back, and I drowned them. Forty.')] },
        { cam: close(['tiago', 'harrow']), ...shoot('ots', 'tiago'), weather: 'rain', lines: [say('tiago', 'You never told me that.')] },
        { cam: close('harrow'), ...shoot('close', 'harrow', 'still', 'match'), weather: 'rain', lines: [say('harrow', 'No. I let you think it was the storm. Stay behind me, boy. It is me that they want.')] },
        { cam: wide(420, 205), ...shoot('low', 'brine', 'pushIn', 'smash'), weather: 'rain', acts: [{ who: 'brine', enter: 420, from: 'right' }], cue: 'slam', title: card('The Mate of the Constance', 'Speaker for Forty Drowned'), lines: [say('brine', 'We asked you to turn back, Captain. *Three times* we asked you.', 'shout')] },
        { cam: close('tiago'), ...shoot('close', 'tiago', 'snapZoom'), weather: 'rain', lines: [say('tiago', 'I am not standing behind you. Move over.')] },
      ]),
    after: () =>
      story('saltAndCannonAfter', 'Salt and Cannon', 'highlands', { tiago: hero('buccaneer', 260), harrow: hero('dreadPirate', 226) }, [
        { cam: close('harrow'), ...shoot('close', 'harrow', 'pushIn'), lines: [say('harrow', 'It was my doing. I should have turned. I am sorry, lads. I should have said so long ago.')] },
        { cam: close('tiago'), ...shoot('ots', 'tiago'), lines: [say('tiago', 'They heard you. Look. They are going down.')] },
        { cam: wide(250, 205), ...shoot('wide', undefined, 'pullOut', 'dissolve'), hold: 1.2, lines: [tell('The singing sinks under the water. Two men stand on the cliff until it is quite gone.')] },
      ]),
  },
  {
    id: 'kilnRoad',
    title: 'The Kiln Road',
    blurb: 'Ravi carries a crown of cinders home along the old kiln road, through the lava field.',
    land: 'volcano',
    like: { army: 'orcs', wave: 11 },
    ease: 1.75,
    cast: [{ heroes: ['wizard'] }],
    waves: [
      { foes: ['hellImp', 'hellImp', 'hellImp'] },
      { foes: ['hellImp', 'hellDemon', 'hellImp', 'hellImp'] },
      { foes: ['devilLeader', 'hellImp', 'hellImp', 'hellDemon'], boss: 'final' },
    ],
    boss: { name: 'The Ash Warden', title: 'Keeper of the Kiln Road' },
    before: () =>
      story('kilnRoad', 'The Kiln Road', 'volcano', { pedlar: giver('pedlar', 'The pedlar'), ravi: hero('wizard', 230), warden: foe('devilLeader', 420, 1.3, { name: 'The Ash Warden', hidden: true }) }, [
        { cam: wide(290, 200), ...shoot('wide', undefined, 'pan'), fx: ['fadeIn', 'glow'], caption: 'The old kiln road', lines: [say('pedlar', 'It is getting warmer. It has not done that before. The town is just past the ridge, I think.')] },
        { cam: close('ravi'), ...shoot('close', 'ravi', 'pushIn'), fx: ['glow'], lines: [say('ravi', 'There is someone in this. It is very small, and it has been alight for a long time.')] },
        { cam: close('ravi'), ...shoot('extreme', 'ravi', 'still', 'match'), fx: ['glow'], lines: [say('ravi', 'I will take you home. It is not far now.', 'whisper')] },
        { cam: wide(420, 200), ...shoot('low', 'warden', 'pushIn', 'smash'), acts: [{ who: 'warden', enter: 420, from: 'right' }], cue: 'earthRumble', fx: ['rumble'], title: card('The Ash Warden', 'Keeper of the Kiln Road'), lines: [say('warden', 'The town is *mine*. I burned it. Nothing goes in, and nothing goes out.', 'shout')] },
        { cam: close('ravi'), ...shoot('close', 'ravi', 'snapZoom'), lines: [say('ravi', 'I know what it is to burn a thing by mistake. You did not do it by mistake.')] },
      ]),
    after: () =>
      story('kilnRoadAfter', 'The Kiln Road', 'volcano', { ravi: hero('wizard', 260) }, [
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut'), lines: [tell('In the last kiln, the crown goes out. A feather of grey ash lies where it was.')] },
        { cam: close('ravi'), ...shoot('close', 'ravi', 'pushIn'), lines: [say('ravi', 'There. You are home. You can stop now. I know. I know that it is hard to stop.')] },
      ]),
  },
  {
    id: 'frozenMeadow',
    title: 'The Frozen Meadow',
    blurb: 'Vuk and a friend of the wild go up to ask a frost-backed pack what it is following.',
    land: 'snow',
    like: { army: 'beasts', wave: 12 },
    ease: 1.1,
    cast: [{ heroes: ['werewolf'] }, { heroes: ['beastmaster', 'ranger'] }],
    waves: [
      { foes: ['packWhite', 'packWhite', 'packBlack'] },
      { foes: ['packWhite', 'packRed', 'packWhite', 'packBlack'] },
      { foes: ['packWhite', 'packWhite', 'packRed', 'packBlack', 'packWhite'] },
      { foes: ['alphaWolf', 'packWhite', 'packWhite', 'packRed'], boss: 'final' },
    ],
    boss: { name: 'The Rime Alpha', title: 'Who Must Follow the Bell' },
    before: (c) =>
      story('frozenMeadow', 'The Frozen Meadow', 'snow', { hunter: giver('hunter', 'The hunter'), vuk: hero('werewolf', 236), b: hero(c[1] ?? 'beastmaster', 200), alpha: foe('alphaWolf', 420, 1.3, { name: 'The Rime Alpha', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), caption: 'A meadow under the snow', lines: [say('hunter', 'There they go. Nose to tail. Listen, now. Can you hear it?')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'pushIn'), lines: [say('vuk', 'A bell. It is inside my teeth. They cannot stop. They have not eaten for a month.')] },
        { cam: close(['vuk', 'b']), ...shoot('ots', 'b'), lines: [say('b', 'Then we find who rings it. Keep hold of my arm, and do not listen.')] },
        { cam: wide(420, 205), ...shoot('low', 'alpha', 'pushIn', 'smash'), acts: [{ who: 'alpha', enter: 420, from: 'right' }], cue: 'eliteSting', title: card('The Rime Alpha', 'Who Must Follow the Bell'), hold: 1.2 },
        { cam: close('vuk'), ...shoot('extreme', 'vuk', 'still'), lines: [say('vuk', 'Brother, I am sorry. Lie still. I will make it stop.', 'whisper', 0.6)] },
      ]),
    after: (c) =>
      story('frozenMeadowAfter', 'The Frozen Meadow', 'snow', { vuk: hero('werewolf', 260), b: hero(c[1] ?? 'beastmaster', 226) }, [
        { cam: wide(250, 205), ...shoot('wide', undefined, 'drift'), lines: [tell('A bell of clear ice lies in the snow. All around it, wolves are lying down to sleep.')] },
        { cam: close('vuk'), ...shoot('close', 'vuk', 'pushIn'), lines: [say('vuk', 'They were calling to me too, at the end. I would have gone.')] },
        { cam: close('b'), ...shoot('close', 'b'), lines: [say('b', 'I know. I had hold of your arm.')] },
      ]),
  },
  {
    id: 'underCourtyard',
    title: 'Under the Courtyard',
    blurb: "Duchess has found a stair under the courtyard. Something down there is breaking the keep's foundations.",
    land: 'ruins',
    like: { army: 'labyrinth', wave: 12 },
    ease: 1.6,
    cast: [{ heroes: ['knight', 'peasant'] }, { heroes: ['minotaur', 'juggernaut'] }],
    duchess: true,
    waves: [
      { foes: ['stoneGolem', 'stoneGolem', 'crystalGolem'] },
      { foes: ['stoneGolem', 'ironGolem', 'crystalGolem', 'stoneGolem'] },
      { foes: ['sapphireColossus', 'stoneGolem', 'crystalGolem'], boss: 'final' },
    ],
    boss: { name: 'The Mortar Warden', title: 'The First Guardian of the Keep' },
    before: (c) =>
      story('underCourtyard', 'Under the Courtyard', 'ruins', { a: hero(c[0] ?? 'knight', 236), b: hero(c[1] ?? 'minotaur', 196), duchess: { role: 'duchess', x: 280, facing: 'right' }, warden: foe('sapphireColossus', 430, 1.3, { name: 'The Mortar Warden', hidden: true }) }, [
        { cam: wide(280, 205), ...shoot('wide', undefined, 'pan'), caption: 'The courtyard, before dawn', lines: [tell('Duchess stands over a broken flagstone. A stair goes down into the dark, and a cold wind comes up.')] },
        { cam: close('duchess', 2), ...shoot('low', 'duchess', 'pushIn'), lines: [say('duchess', 'Mehh.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'There is a stair here, older than the keep. She heard something under it, and nobody believed her.')] },
        { cam: close('b'), ...shoot('ots', 'b'), lines: [say('b', 'I hear it too. It is pushing at the walls. I know that sound. I used to make it.')] },
        { cam: wide(430, 205), ...shoot('low', 'warden', 'pushIn', 'smash'), acts: [{ who: 'warden', enter: 430, from: 'right' }], cue: 'earthRumble', fx: ['rumble'], title: card('The Mortar Warden', 'The First Guardian of the Keep'), hold: 1.2 },
        { cam: close('duchess', 2), ...shoot('close', 'duchess', 'still'), lines: [say('duchess', 'Mehh.'), tell('She goes down first. The others follow the sound of her hooves.')] },
      ]),
    after: (c) =>
      story('underCourtyardAfter', 'Under the Courtyard', 'ruins', { a: hero(c[0] ?? 'knight', 250), duchess: { role: 'duchess', x: 290, facing: 'left' } }, [
        { cam: wide(270, 205), ...shoot('high', undefined, 'pullOut'), lines: [tell('Under the rubble lies a stone hand, carved with a crest that nobody living has seen.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'It guarded this place before there was a keep. They built on top of it, and they forgot.')] },
        { cam: close('duchess', 2), ...shoot('medium', 'duchess'), lines: [say('duchess', 'Mehh.'), tell('She stands beside the broken stones until the lamps burn low, and will not be led away.')] },
      ]),
  },
  {
    id: 'cellarTenant',
    title: 'What Knocks Below',
    blurb: "Two heroes, a candle, and whatever is knocking under Gwen's cellar.",
    land: 'dungeon',
    like: { army: 'undead', wave: 6 },
    ease: 0.8,
    cast: [{ heroes: ['archer', 'kunoichi'] }],
    most: 2,
    waves: [
      { foes: ['skeleton', 'skeleton', 'boneVolley'] },
      { foes: ['boneCaptain', 'skeleton', 'spearman'], boss: 'final' },
    ],
    boss: { name: 'The Thing That Knocks', title: 'It Learned From the Dead' },
    before: (c) =>
      story('cellarTenant', 'What Knocks Below', 'dungeon', { gwen: giver('gwen', 'Gwen'), a: hero(c[0] ?? 'archer', 236), tenant: foe('boneCaptain', 420, 1.2, { name: 'The Thing That Knocks', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), fx: ['fadeIn', 'darken'], caption: 'Gwen\'s cellar', lines: [say('gwen', 'Three, a wait, and one. "Three living, one hurt." That was their signal. It was a hundred years ago.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), fx: ['darken'], lines: [say('a', 'There is room for two of us, and one candle. Close the trapdoor. Do not open it if we knock.')] },
        { cam: wide(330, 205), ...shoot('wide', undefined, 'still'), fx: ['darken'], hold: 1.3, lines: [] },
        { cam: wide(420, 205), ...shoot('low', 'tenant', 'pushIn', 'smash'), acts: [{ who: 'tenant', enter: 420, from: 'right' }], cue: 'slam', fx: ['darken'], title: card('The Thing That Knocks', 'It Learned From the Dead'), lines: [say('tenant', '*Three living.* One hurt. Come down. Come down. Come down.', 'whisper')] },
        { cam: close('a'), ...shoot('extreme', 'a', 'still'), fx: ['darken'], lines: [say('a', 'They are not living. You are not them.')] },
      ]),
    after: (c) =>
      story('cellarTenantAfter', 'What Knocks Below', 'dungeon', { gwen: giver('gwen', 'Gwen'), a: hero(c[0] ?? 'archer', 260) }, [
        { cam: wide(280, 205), ...shoot('wide', undefined, 'drift'), lines: [tell('Behind it is a small door, held shut from this side. Four people are sitting against it, long dead.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), lines: [say('a', 'They were nearly out. They had got as far as the door. Help me. We will carry them up.')] },
        { cam: close('a'), ...shoot('close', 'a'), lines: [say('gwen', 'Bring them in by the fire. I know that they are past it. Bring them in by the fire.')] },
      ]),
  },
  {
    id: 'sweptFloor',
    title: 'The Swept Floor',
    blurb: "A pilgrim's last shrine lies at the heart of the Labyrinth, with the one who sweeps its floor.",
    land: 'temple',
    like: { army: 'ogres', wave: 10 },
    ease: 0.72,
    cast: [{ heroes: ['cleric', 'priestess'] }],
    waves: [{ foes: ['minotaurChampion', 'mazeGorgon1', 'mazeMino2', 'mazeGorgon2'], boss: 'final' }],
    boss: { name: 'The Sweeper', title: 'Who Keeps the Graves' },
    before: (c) =>
      story('sweptFloor', 'The Swept Floor', 'temple', { pilgrim: giver('pilgrim', 'The pilgrim'), a: hero(c[0] ?? 'cleric', 230), sweeper: foe('minotaurChampion', 420, 1.3, { name: 'The Sweeper', hidden: true }) }, [
        { cam: wide(300, 200), ...shoot('wide', undefined, 'pan'), rays: true, caption: 'The heart of the Labyrinth', lines: [say('pilgrim', 'There are graves under that floor. He dug every one of them. He sweeps it each night.')] },
        { cam: close('a'), ...shoot('close', 'a', 'pushIn'), rays: true, lines: [say('a', 'Then I will go in to him. No one has ever gone in to see if he was hurt.')] },
        { cam: wide(420, 205), ...shoot('low', 'sweeper', 'pushIn', 'smash'), acts: [{ who: 'sweeper', enter: 420, from: 'right' }], cue: 'boom', fx: ['shake'], title: card('The Sweeper', 'Who Keeps the Graves'), lines: [say('sweeper', 'NO MORE. THERE IS NO MORE ROOM.', 'shout', 0.4)] },
        { cam: close('a'), ...shoot('close', 'a', 'still'), lines: [say('a', 'I have not come to be buried. I have come to help you.')] },
        { cam: close('sweeper'), ...shoot('dutch', 'sweeper', 'drift'), lines: [say('sweeper', 'GO BACK. PLEASE. I DO NOT WANT TO DIG *ANOTHER*.', 'shout')] },
      ]),
    after: (c) =>
      story('sweptFloorAfter', 'The Swept Floor', 'temple', { a: hero(c[0] ?? 'cleric', 250), sweeper: foe('minotaurChampion', 330, 1.3, { name: 'The Sweeper' }) }, [
        { cam: close(['a', 'sweeper']), ...shoot('high', 'sweeper', 'pullOut'), acts: [{ who: 'sweeper', pose: 'down' }], lines: [say('a', 'You can rest. Give me the broom. I will sweep tonight.')] },
        { cam: wide(300, 205), ...shoot('wide', undefined, 'drift', 'dissolve'), rays: true, lines: [tell('She sweeps until the morning. When she turns round he is asleep, and he does not wake.')] },
      ]),
  },
  {
    id: 'theAudit',
    title: 'The Reckoning',
    blurb: "Zenon's patron has sent its collector to try him by battle. Only scholars may stand with him.",
    land: 'swamp',
    like: { army: 'wildwood', wave: 12 },
    ease: 0.75,
    cast: [{ heroes: ['warlock'] }],
    only: { traits: ['caster', 'arcanist', 'mystic'] },
    waves: [
      { foes: ['hellImp', 'hellImp', 'hellImp', 'hellImp'] },
      { foes: ['demonLord', 'hellImp', 'hellDemon', 'hellImp'], boss: 'final' },
    ],
    boss: { name: 'Quill the Collector', title: 'Keeper of the Nine Books' },
    before: () =>
      story('theAudit', 'The Reckoning', 'swamp', { zenon: hero('warlock', 230), quill: foe('demonLord', 420, 1.3, { name: 'Quill the Collector', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), fx: ['fadeIn', 'darken'], caption: 'A burnt field, where nothing casts a shadow', lines: [tell('A thin man waits at the end of the lane with nine black books. One page is still clean.')] },
        { cam: close('zenon'), ...shoot('close', 'zenon', 'pushIn'), fx: ['darken'], lines: [say('zenon', "There is a name in every line of those. I have looked. My brother's was to be next.")] },
        { cam: wide(420, 205), ...shoot('low', 'quill', 'pushIn', 'smash'), acts: [{ who: 'quill', enter: 420, from: 'right' }], cue: 'slam', title: card('Quill the Collector', 'Keeper of the Nine Books'), lines: [say('quill', 'Your kind does not stand together. It *never* has. I have nine books of proof.')] },
        { cam: close('quill'), ...shoot('dutch', 'quill', 'drift'), lines: [say('quill', 'You will each let the others fall. And then I will write you down.')] },
        { cam: close('zenon'), ...shoot('close', 'zenon', 'snapZoom'), lines: [say('zenon', 'No one steps back. Whatever he promises you, no one steps back.')] },
      ]),
    after: () =>
      story('theAuditAfter', 'The Reckoning', 'swamp', { zenon: hero('warlock', 260) }, [
        { cam: close('zenon'), ...shoot('close', 'zenon', 'pushIn'), lines: [say('zenon', 'He has closed the book. He did not write us in. Is everyone here? Is everyone still here?')] },
        { cam: wide(300, 205), ...shoot('high', undefined, 'pullOut', 'dissolve'), lines: [tell('One of the nine books is lying in the road. Every page in it has gone blank.')] },
      ]),
  },
  {
    id: 'wolfDen',
    title: 'The White Wolf\'s Den',
    blurb: "Inti goes up to the old white wolf's den for the hunter, to clear it for the cubs she left behind.",
    land: 'forest',
    like: { army: 'ogres', wave: 8 },
    ease: 0.65,
    cast: [{ heroes: ['ranger'] }],
    waves: [
      { foes: ['packWhite', 'packBlack', 'packWhite'] },
      { foes: ['packRed', 'packWhite', 'packBlack', 'packRed'] },
      { foes: ['boarKing', 'packWhite', 'packBlack', 'packRed'], boss: 'final' },
    ],
    boss: { name: 'Old Tusk', title: "Who Took the White Wolf's Den" },
    before: () =>
      story('wolfDen', 'The White Wolf\'s Den', 'forest', { hunter: giver('hunter', 'The hunter'), inti: hero('ranger', 230), tusk: foe('boarKing', 420, 1.3, { name: 'Old Tusk', hidden: true }) }, [
        { cam: wide(300, 205), ...shoot('wide', undefined, 'pan'), rays: true, caption: 'Up the old trail', lines: [say('hunter', 'She had three cubs. They will be coming home tonight. I promised her that it would be empty.')] },
        { cam: close('inti'), ...shoot('close', 'inti', 'pushIn'), lines: [say('inti', 'These tracks are not hers. Something heavy has gone in there, and it has not come out.')] },
        { cam: wide(420, 205), ...shoot('low', 'tusk', 'pushIn', 'smash'), acts: [{ who: 'tusk', enter: 420, from: 'right' }], cue: 'earthRumble', fx: ['rumble'], title: card('Old Tusk', "Who Took the White Wolf's Den"), hold: 1.3 },
        { cam: close('inti'), ...shoot('extreme', 'inti', 'still'), lines: [say('inti', 'There you are. This is not your house.', 'whisper')] },
      ]),
    after: () =>
      story('wolfDenAfter', 'The White Wolf\'s Den', 'forest', { inti: hero('ranger', 260) }, [
        { cam: close('inti'), ...shoot('close', 'inti', 'pushIn'), lines: [say('inti', 'It is clear. I have swept out the old leaves, and I have left it as she had it.')] },
        { cam: wide(330, 200), ...shoot('wide', undefined, 'pullOut', 'dissolve'), rays: true, hold: 1.2, lines: [tell('Far off, three white shapes come down from the ridge, one behind another, towards home.')] },
      ]),
  },
];
