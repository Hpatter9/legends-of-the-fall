// MUSIC-REDO (docs/notes/music-redo.md): the new score replaces the old one track by track, as each file lands. The plan
// (`musicPlan.json`: the new tracks and the old ids each one replaces) and the files that have landed (`redoManifest.ts`, written by
// `tools/music-redo/ingest.mjs`) are read here: a track id the player asks for (`camp`, `battle`, `victory`...) plays the new file
// that replaces it once there is one, else the old file as before. The rules of which id plays when (the battle track wave to wave,
// the boss track for a boss's wave, the victory sting into the triumph loop: `battleMusic.ts`) are untouched: only the file behind
// an id changes. Pure: no Web Audio and no DOM.

import plan from './musicPlan.json';
import { REDO_MANIFEST } from './redoManifest';

/** A landed file: as an old manifest entry (`epicManifest.ts`: the file, whether it loops, the loop's end and its start again after
 *  an intro, its size), the old ids it plays for, and its loudness as `tools/epic-music/loudness.mjs` measures it (integrated LUFS,
 *  true peak dBTP, and LUFS on a phone's speaker), so the page's trims treat it as they do the old files. */
export interface RedoEntry {
  file: string;
  loop: boolean;
  seconds: number;
  start: number;
  bytes: number;
  replaces: string[];
  lufs: number;
  tp: number;
  phone: number;
}

/** A track of the plan. */
export interface PlannedTrack {
  id: string;
  title: string;
  priority: 1 | 2 | 3;
  loop: boolean;
  seconds: number;
  replaces: string[];
  where: string;
  mood: string;
  style: string;
}

export const PLAN = plan as unknown as { motif: string; common: string; exclude: string; tracks: PlannedTrack[] };

/** A plan track's full Suno style: its own words with the shared ones filled in. */
export const styleOf = (t: PlannedTrack): string =>
  t.style
    .replace('{common}', PLAN.common)
    // (the motif opening a sentence takes a capital)
    .replace(/(^|\. )\{motif\}/, (_, p: string) => p + PLAN.motif[0].toUpperCase() + PLAN.motif.slice(1))
    .replace('{motif}', PLAN.motif);

/** The landed file that plays for an old id (`town` is the camp's), from `manifest` (the shipped one by default); null while the old
 *  file still plays. */
export function redoOf(id: string, manifest: Record<string, RedoEntry> = REDO_MANIFEST): RedoEntry | null {
  const key = id === 'town' ? 'camp' : id;
  for (const e of Object.values(manifest)) if (e.replaces.includes(key)) return e;
  return null;
}
