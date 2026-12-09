// MUSIC-REDO: the new score's files that have landed. Written by tools/music-redo/ingest.mjs: do not edit by hand.
// Each entry is a file in src/audio/redo/ (served as audio/redo/<file>), the old track ids it now plays for, its loop (`seconds`, the
// loop's end; `start`, where the loop starts again after the intro) and its measured loudness. Empty until the first new track lands:
// every old track plays as before.

import type { RedoEntry } from './musicRedo';

export const REDO_MANIFEST: Record<string, RedoEntry> = {
  "battle": {
    "file": "redo/battle.opus",
    "loop": true,
    "seconds": 53.6,
    "start": 5.6,
    "bytes": 280599,
    "replaces": [
      "battle"
    ],
    "lufs": -18,
    "tp": -6.2,
    "phone": -20.4
  },
  "boss": {
    "file": "redo/boss.opus",
    "loop": true,
    "seconds": 123.4286,
    "start": 0,
    "bytes": 635211,
    "replaces": [
      "boss"
    ],
    "lufs": -18,
    "tp": -7.4,
    "phone": -21.2
  },
  "calmap": {
    "file": "redo/calmap.opus",
    "loop": true,
    "seconds": 95.4676,
    "start": 3.05,
    "bytes": 494465,
    "replaces": [
      "calmap",
      "tower"
    ],
    "lufs": -18,
    "tp": -4.4,
    "phone": -20.3
  },
  "comic": {
    "file": "redo/comic.opus",
    "loop": true,
    "seconds": 56.3077,
    "start": 0,
    "bytes": 295384,
    "replaces": [
      "comic"
    ],
    "lufs": -18,
    "tp": -5.9,
    "phone": -21.7
  },
  "defeat": {
    "file": "redo/defeat.opus",
    "loop": false,
    "seconds": 14.097,
    "start": 0,
    "bytes": 72717,
    "replaces": [
      "defeat"
    ],
    "lufs": -18,
    "tp": -7.3,
    "phone": -20
  },
  "gorvak": {
    "file": "redo/gorvak.opus",
    "loop": true,
    "seconds": 199.8204,
    "start": 99.7,
    "bytes": 1029099,
    "replaces": [
      "gorvak"
    ],
    "lufs": -18,
    "tp": -5.2,
    "phone": -19.7
  },
  "herald4": {
    "file": "redo/herald4.opus",
    "loop": true,
    "seconds": 47.7843,
    "start": 12.05,
    "bytes": 248548,
    "replaces": [
      "herald4",
      "herald5"
    ],
    "lufs": -18,
    "tp": -3.7,
    "phone": -23.7
  },
  "herald6": {
    "file": "redo/herald6.opus",
    "loop": true,
    "seconds": 196.6572,
    "start": 55.85,
    "bytes": 1014652,
    "replaces": [
      "herald6"
    ],
    "lufs": -18,
    "tp": -5.2,
    "phone": -21.4
  },
  "opening": {
    "file": "redo/opening.opus",
    "loop": true,
    "seconds": 26.9636,
    "start": 1,
    "bytes": 144941,
    "replaces": [
      "opening"
    ],
    "lufs": -18,
    "tp": -5.9,
    "phone": -22.6
  },
  "solemn": {
    "file": "redo/solemn.opus",
    "loop": true,
    "seconds": 136.0424,
    "start": 3.05,
    "bytes": 696910,
    "replaces": [
      "solemn"
    ],
    "lufs": -18,
    "tp": -1.3,
    "phone": -21.2
  },
  "triumph": {
    "file": "redo/triumph.opus",
    "loop": true,
    "seconds": 104.79,
    "start": 43.35,
    "bytes": 543446,
    "replaces": [
      "triumph"
    ],
    "lufs": -18,
    "tp": -5.1,
    "phone": -19.9
  },
  "victory": {
    "file": "redo/victory.opus",
    "loop": false,
    "seconds": 15.1759,
    "start": 0,
    "bytes": 78279,
    "replaces": [
      "victory"
    ],
    "lufs": -18,
    "tp": -4.9,
    "phone": -19.1
  },
  "warend": {
    "file": "redo/warend.opus",
    "loop": true,
    "seconds": 127.1628,
    "start": 49.15,
    "bytes": 656968,
    "replaces": [
      "warend"
    ],
    "lufs": -18,
    "tp": -8.3,
    "phone": -20.8
  }
};
