// MUSIC-REDO: writes docs/music-needed.md from the plan (`src/render/musicPlan.json`) and what has landed
// (`src/render/redoManifest.ts`): `node tools/music-redo/doc.mjs`. `ingest.mjs` runs it after taking tracks in, so a landed track's
// status changes by itself. Fails if a track's Suno style runs past Suno's 1000 characters.

import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url).pathname;
const plan = JSON.parse(readFileSync(`${root}src/render/musicPlan.json`, 'utf8'));
const man = readFileSync(`${root}src/render/redoManifest.ts`, 'utf8');
const landed = JSON.parse(/REDO_MANIFEST: Record<string, RedoEntry> = (\{[\s\S]*?\});\s*$/m.exec(man)?.[1] ?? '{}');
const style = (t) =>
  t.style
    .replace('{common}', plan.common)
    // (the motif opening a sentence takes a capital, as `styleOf` in src/render/musicRedo.ts)
    .replace(/(^|\. )\{motif\}/, (_, p) => p + plan.motif[0].toUpperCase() + plan.motif.slice(1))
    .replace('{motif}', plan.motif);
const len = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const status = (t) => (landed[t.id] ? 'Landed' : 'Needed');
const over = plan.tracks.filter((t) => style(t).length > 1000);
if (over.length) throw new Error(`Suno's style box holds 1000 characters: ${over.map((t) => `${t.id} (${style(t).length})`).join(', ')}`);

// (today's music, as the game plays it: the old ids, where each plays, its mood, and which new track takes it over)
const OLD = [
  ['camp', 'The home screen and all its tabs (camp, Castle map, Heroes, War Room, summoning, hall, shop)', 'Warm, wistful gothic town theme', 'Loop', 'camp'],
  ['tavern', 'Nowhere now (the tavern became a camp tab; its place still names it)', 'Lighter town theme', 'Loop', 'camp'],
  ['deploy', 'The board before and between fights (placing, merging, spells)', 'Tense planning', 'Loop', 'deploy'],
  ['battle', 'Every fight, unbroken wave to wave: armies, the Daily, the Trial, quests, the Last Stand, Calamity spots', 'Heroic, driving: the main theme', 'Loop (4-bar intro once)', 'battle'],
  ['boss', 'A boss\'s wave (crossfades in, back to `battle` after); a boss entrance\'s impact', 'The main theme, heavier and faster', 'Loop (intro once)', 'boss'],
  ['victory', 'Once, as a battle is won (leads into `triumph`)', 'Fanfare', 'Once', 'victory'],
  ['defeat', 'Once, as a battle is lost for good', 'Sombre sting', 'Once', 'defeat'],
  ['triumph', 'Under the results of a won battle; the victory, clear, oath and hero-earned scenes; the Calamity\'s end', 'Proud, warm', 'Loop', 'triumph'],
  ['calmap', 'The Calamity\'s map; the Last Hold\'s table', 'Dark, ominous', 'Loop', 'calmap'],
  ['tower', 'The old tower map (a climb can no longer be started: only an old save\'s map)', 'Mysterious ascent', 'Loop', 'calmap'],
  ['opening', 'The opening story film', 'Legend, scale', 'Loop (until the scene ends)', 'opening'],
  ['solemn', 'Fourteen quiet story scenes: awakenings, the act scenes, remembrance', 'Reverent, sad', 'Loop', 'solemn'],
  ['comic', 'The first loss\'s scene, the Duchess joining, the castle scenes', 'Wry, playful', 'Loop', 'comic'],
  ['spire', 'An elite\'s first meeting, the Daily\'s boss, the spire scenes', 'Suspense', 'Loop', 'spire'],
  ['warend', 'The Nemesis War\'s end scene and the Council\'s end card', 'The main theme as an ending', 'Loop', 'warend'],
  ['gorvak', 'The Calamity opening; Gorvak the Ashen; villain arrival scenes', 'Fire, menace', 'Loop', 'gorvak'],
  ['herald2', 'The Thorn Warden\'s scene', 'Uncanny', 'Loop', 'herald2'],
  ['herald3', 'Malphas\'s scene', 'Shadowy', 'Loop', 'herald2'],
  ['herald4', 'Hrungar\'s scene', 'Brutal', 'Loop', 'herald4'],
  ['herald5', 'Vorgrath\'s scene', 'Heavy', 'Loop', 'herald4'],
  ['herald6', 'Karnok\'s scene (the last herald)', 'Apocalyptic', 'Loop', 'herald6'],
];

const out = [];
out.push(`# Music needed (for the owner, made in Suno)

This file is written by \`node tools/music-redo/doc.mjs\` from \`src/render/musicPlan.json\`: edit the plan, not this file. The owner is
redoing the whole score ("I'm not feeling it") and makes the new tracks in Suno, on a paid plan (so the game may use them), the way
ChatGPT paints the art (\`docs/art-needed.md\`). Each track below replaces one or more of the old ones by name as it lands; until a
track lands, the old one keeps playing. The builders' note is \`docs/notes/music-redo.md\`.

## How to make and upload (for the owner)

1. In Suno, choose **Custom**, turn **Instrumental** on, and paste the track's **Style** into the style box and its **Exclude** into
   the exclude-styles box (under the advanced options). Give it the track's **Title**. Leave the lyrics empty.
2. Make **two takes**, listen to both, and keep the better one. A take longer than the target is fine: the game cuts its own loop out of
   it. A take shorter than the target can be lengthened with Suno's **Extend**. If one fades out at its end, that is fine too: the loop is
   cut before the fade.
3. **Download it as WAV** (or MP3 if WAV is not offered).
4. Name the file exactly as the table says (\`camp.wav\`, \`battle.wav\`...) and upload it to \`music-source/<file name>\` in the
   repository \`hpatter9/legends-of-the-fall\`, on a branch \`music/<name>\` (for example \`music/camp\`), and open a pull request
   **"Music: <name>"**. Several tracks may go on one branch. **Change nothing else.**
5. A builder then runs \`node tools/music-redo/ingest.mjs\`: the loop is found and its seam smoothed, the track is levelled to the
   game's loudness, encoded small for phones and offline play, and wired in. It can be heard on a listening page before it ships.

## The whole score

One game, one sound: **${plan.common}**. Every track is built on one shared figure, so they all feel related:
**${plan.motif}**. Each prompt names its own instruments, tempo, key or mode, and energy. Loops have no fade-out and end as steady as
they begin, so they can loop.

## The list

Priority 1: heard all the time; 2: heard often; 3: heard now and then.

| Priority | Track | File name | Length | Loop or once | Status | Plays for (old tracks) |
| --- | --- | --- | --- | --- | --- | --- |
${plan.tracks.map((t) => `| ${t.priority} | **${t.title}** | \`${t.id}.wav\` | ${len(t.seconds)} | ${t.loop ? 'Loop' : 'Once'} | ${status(t)} | ${t.replaces.map((r) => `\`${r}\``).join(', ')} |`).join('\n')}

${plan.tracks.length} tracks replace the ${OLD.length} the game has today (the heralds go from six to four: two pairs share one, and the
old tavern and tower themes are no longer needed on their own).

## The prompts (copy these)
`);
for (const t of plan.tracks) {
  out.push(`### ${t.title} (\`${t.id}.wav\`, priority ${t.priority})

- **Plays:** ${t.where}
- **Mood:** ${t.mood}
- **Length:** about ${len(t.seconds)} or more. **${t.loop ? 'Loops' : 'Plays once'}.**${t.loop ? ' No fade-out: it must end as steady as it began.' : ' It rings out on its last chord.'}

**Title**

\`\`\`text
${t.title}
\`\`\`

**Style** (Instrumental on)

\`\`\`text
${style(t)}
\`\`\`

**Exclude styles**

\`\`\`text
${plan.exclude}
\`\`\`
`);
}
out.push(`## Today's music (what each new track replaces)

| Old track | Where it plays now | Mood | Loop or once | New track |
| --- | --- | --- | --- | --- |
${OLD.map(([id, where, mood, kind, to]) => `| \`${id}\` | ${where} | ${mood} | ${kind} | \`${to}\` |`).join('\n')}

Every battle plays \`battle\` unbroken from wave to wave, and a boss's wave \`boss\` (crossfading in, and back after); a won battle rings
\`victory\` and then holds \`triumph\` under its results. Those rules stay as they are: only the files behind the names change.
The short sound cues (a boss arriving in a scene, a victory chime, the summoning's flourishes) are sound effects, not music, and are not
part of this list.

## Landing a track (for builders)

1. \`node tools/music-redo/ingest.mjs <id>\` (or no ids for every file in \`music-source/\`); \`--dry\` tries it without changing the game.
2. \`npm run web\`, then \`node tools/music-redo/listen.mjs\`: hear the seam of each loop (the last seconds into the first again) against
   the old track.
3. Run the music's tests (\`npm test -- music\`), commit \`src/audio/redo/\`, \`src/render/redoManifest.ts\`, \`tools/music-redo/ingested.json\`
   and this file (its status), and move nothing else. The source files stay in \`music-source/\`.
`);
writeFileSync(`${root}docs/music-needed.md`, out.join('\n'));
console.log(`docs/music-needed.md: ${plan.tracks.length} tracks, ${Object.keys(landed).length} landed`);
