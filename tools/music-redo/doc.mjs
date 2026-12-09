// MUSIC-REDO: writes docs/music-needed.md from the plan (`src/render/musicPlan.json`), the candidates (`music-source/sources.json`, and what
// `candidates.mjs` found in each: `music-source/candidates.json`) and what has landed (`src/render/redoManifest.ts`):
// `node tools/music-redo/doc.mjs`. `ingest.mjs` runs it after taking tracks in, so a landed track's status changes by itself.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url).pathname;
const plan = JSON.parse(readFileSync(`${root}src/render/musicPlan.json`, 'utf8'));
const man = readFileSync(`${root}src/render/redoManifest.ts`, 'utf8');
const landed = JSON.parse(/REDO_MANIFEST: Record<string, RedoEntry> = (\{[\s\S]*?\});\s*$/m.exec(man)?.[1] ?? '{}');
const { candidates, notes = {} } = JSON.parse(readFileSync(`${root}music-source/sources.json`, 'utf8'));
const found = existsSync(`${root}music-source/candidates.json`) ? JSON.parse(readFileSync(`${root}music-source/candidates.json`, 'utf8')) : {};
const len = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const of = (t) => candidates.filter((c) => c.track === t.id);
const status = (t) => (landed[t.id] ? 'Landed' : of(t).length ? `${of(t).length} candidates${/likely gap/i.test(notes[t.id] ?? '') ? ', likely a gap' : ''}` : 'Gap');
const loopWord = (f) => (!f ? 'not yet made' : f.loop ? `loop ${len(f.seconds - f.start)} (ends match ${f.match})` : `sting ${f.seconds.toFixed(1)} s`);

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
out.push(`# Music needed

This file is written by \`node tools/music-redo/doc.mjs\` from \`src/render/musicPlan.json\` and \`music-source/sources.json\`: edit those,
not this file. The owner is redoing the whole score ("I'm not feeling it") with **human-composed music under licences fit for a commercial
game on Google Play**: CC0 first, then CC-BY (credited on the Credits page and in CREDITS.md), never NC or ND (and, to be safe, never
share-alike or GPL). Each track below replaces one or more of the old ones by name as it lands; until a track lands, the old one keeps
playing. The builders' note is \`docs/notes/music-redo.md\`.

## How to choose (for the owner and the director)

1. \`node tools/music-redo/fetch.mjs\` downloads every candidate (its page's licence checked again), \`node tools/music-redo/candidates.mjs\`
   makes each into what the game would play (the loop it would loop, or the sting), and \`npm run web && node tools/music-redo/listen.mjs\`
   serves the listening page: each track's candidates beside the old track, each with Play, Seam (the loop's end running into its start
   again) and its licence.
2. Pick one per track (or none: a gap). Prefer one or two composers across the set, so the score sounds like one game.
3. A builder lands the pick: copies its source to \`music-source/<track>.<ext>\`, runs \`node tools/music-redo/ingest.mjs <track>\`, and, for a
   CC-BY or OGA-BY pick, adds its credit to \`CREDITS.md\` and the in-game Credits page (\`src/data/credits.ts\`) in the same change.

## The score's sound

${plan.sound}.

## The list

Priority 1: heard all the time; 2: heard often; 3: heard now and then.

| Priority | Track | File name | Length | Loop or once | Status | Plays for (old tracks) |
| --- | --- | --- | --- | --- | --- | --- |
${plan.tracks.map((t) => `| ${t.priority} | **${t.title}** | \`${t.id}\` | ${len(t.seconds)} | ${t.loop ? 'Loop' : 'Once'} | ${status(t)} | ${t.replaces.map((r) => `\`${r}\``).join(', ')} |`).join('\n')}

${plan.tracks.length} tracks replace the ${OLD.length} the game has today (the heralds go from six to four: two pairs share one, and the
old tavern and tower themes are no longer needed on their own).

## The tracks and their candidates
`);
for (const t of plan.tracks) {
  const cs = of(t);
  out.push(`### ${t.title} (\`${t.id}\`, priority ${t.priority})

- **Plays:** ${t.where}
- **Mood:** ${t.mood}
- **Brief:** ${t.brief}
- **Length:** ${t.loop ? `loops (any length from about ${len(t.seconds / 2)}: the game cuts its own loop)` : `plays once, about ${len(t.seconds)}`}.

${cs.length ? `| | Candidate | Composer | Licence | Why | As the game would play it |
| --- | --- | --- | --- | --- | --- |
${cs.map((c) => `| \`${c.id}\`${c.lead ? ' **lead**' : ''} | [${c.title}](${c.url}) | ${c.composer} | [${c.licence}](${c.licenceUrl}) | ${c.why} | ${loopWord(found[c.id])} |`).join('\n')}` : '**A gap:** no candidate yet.'}${notes[t.id] ? `\n\n**Note:** ${notes[t.id]}` : ''}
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

1. Copy the chosen candidate's source (\`music-source/candidates-src/<candidate>.<ext>\`, fetched by \`fetch.mjs\`) to \`music-source/<track>.<ext>\`.
2. \`node tools/music-redo/ingest.mjs <track>\` (\`--dry\` tries it without changing the game).
3. \`npm run web\`, then \`node tools/music-redo/listen.mjs\`: hear the landed loop's seam against the old track.
4. A CC-BY or OGA-BY track: its credit in \`CREDITS.md\` and \`src/data/credits.ts\` (\`PLAYER_CREDITS\`), as \`sources.json\`'s \`credit\` gives it.
5. Run the music's tests (\`npm test -- music\`) and commit \`music-source/<track>.<ext>\`, \`src/audio/redo/\`, \`src/render/redoManifest.ts\`,
   \`tools/music-redo/ingested.json\` and this file.
`);
writeFileSync(`${root}docs/music-needed.md`, out.join('\n'));
console.log(`docs/music-needed.md: ${plan.tracks.length} tracks, ${candidates.length} candidates, ${Object.keys(landed).length} landed`);
