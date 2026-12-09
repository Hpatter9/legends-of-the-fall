// MUSIC-REDO: the new score's files that have landed. Written by tools/music-redo/ingest.mjs: do not edit by hand.
// Each entry is a file in src/audio/redo/ (served as audio/redo/<file>), the old track ids it now plays for, its loop (`seconds`, the
// loop's end; `start`, where the loop starts again after the intro) and its measured loudness. Empty until the first new track lands:
// every old track plays as before.

import type { RedoEntry } from './musicRedo';

export const REDO_MANIFEST: Record<string, RedoEntry> = {};
