// IPHONE-SAVES (docs/notes/iphone-saves.md): the save code. Every key of the save (the meta, the run, the modes' slots, the tips and the
// small marks Start over wipes: `SAVE_KEYS`) and the ruler chosen, as JSON, compressed with the browser's own deflate (`CompressionStream`,
// Safari 16.4 and later, every Chrome) and written in base64, so a keep can move between browsers or phones: copied from one, pasted into
// another. A code is read in full and checked before anything is written; a bad one is refused and the save is left as it was.
// Pure: no Pixi, no DOM (the stream classes are the platform's own, in the browser and in Node alike).

import { count } from './sim/numWords';
import { tooNew } from './sim/saveFormat';

/** A code starts with this and its form: '1' deflated, '0' plain (where the browser has no `CompressionStream`). */
export const CODE_HEAD = 'LOTK';
/** The longest code read (a guard against a paste of something else entirely): far over any real save. */
export const CODE_MAX = 8_000_000;

/** What a code holds. */
export interface SavePack {
  v: 1;
  /** Each save key that was there, and its text. */
  keys: Record<string, string>;
  /** The ruler chosen in Settings, when there is one. */
  ruler?: string;
}

/** Why a code was refused (the page's words for each are `CODE_WORDS`). */
export type CodeTrouble = 'empty' | 'notCode' | 'broken' | 'noSave' | 'unsupported' | 'newer';

const toBase64 = (bytes: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromBase64 = (text: string): Uint8Array => {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
};

async function through(bytes: Uint8Array, stream: { readable: ReadableStream<Uint8Array>; writable: WritableStream<BufferSource> }): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  void writer.write(bytes as BufferSource).then(() => writer.close()).catch(() => {});
  const parts: Uint8Array[] = [];
  const reader = stream.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const hasStreams = (): boolean => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

/** The pack of what is saved in `store` now (only the keys that are there). */
export function packSave(store: Pick<Storage, 'getItem'>, keys: readonly string[], ruler?: string): SavePack {
  const out: SavePack = { v: 1, keys: {} };
  for (const k of keys) {
    const v = store.getItem(k);
    if (v !== null) out.keys[k] = v;
  }
  if (ruler) out.ruler = ruler;
  return out;
}

/** The code for a pack: deflated where the platform can (`plain` forces the plain form, for the test and an old browser). */
export async function encodeSave(pack: SavePack, plain = !hasStreams()): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(pack));
  if (plain) return `${CODE_HEAD}0${toBase64(bytes)}`;
  return `${CODE_HEAD}1${toBase64(await through(bytes, new CompressionStream('deflate')))}`;
}

/** Read a code back: the pack, or why it was refused. Every check is made here, before the page writes anything: the head, the base64,
 *  the inflate, the JSON, the form, and a meta among its keys that reads as a save (crowns, heroes and a seed). */
export async function decodeSave(code: string): Promise<{ pack: SavePack } | { trouble: CodeTrouble }> {
  // (a code pasted from a message may come wrapped across lines or with spaces: those are dropped)
  const text = code.replace(/\s+/g, '');
  if (!text) return { trouble: 'empty' };
  if (!text.startsWith(CODE_HEAD) || text.length > CODE_MAX) return { trouble: 'notCode' };
  const form = text[CODE_HEAD.length];
  if (form !== '0' && form !== '1') return { trouble: 'notCode' };
  if (form === '1' && !hasStreams()) return { trouble: 'unsupported' };
  let pack: SavePack;
  try {
    let bytes = fromBase64(text.slice(CODE_HEAD.length + 1));
    if (form === '1') bytes = await through(bytes, new DecompressionStream('deflate'));
    pack = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as SavePack;
  } catch {
    return { trouble: 'broken' };
  }
  if (!pack || pack.v !== 1 || typeof pack.keys !== 'object' || pack.keys === null) return { trouble: 'broken' };
  if (Object.values(pack.keys).some((v) => typeof v !== 'string')) return { trouble: 'broken' };
  if (pack.ruler !== undefined && typeof pack.ruler !== 'string') return { trouble: 'broken' };
  const meta = pack.keys['legends.meta'];
  // (SAVE-FORMAT: a newer version's keep is told as such before its shape is judged. The code's own form stays 1: the keep's number says it all)
  if (tooNew(meta)) return { trouble: 'newer' };
  try {
    const m = JSON.parse(meta ?? 'null') as { crowns?: unknown; unlocked?: unknown; seed?: unknown } | null;
    if (!m || typeof m.crowns !== 'number' || !Array.isArray(m.unlocked) || typeof m.seed !== 'number') return { trouble: 'noSave' };
  } catch {
    return { trouble: 'noSave' };
  }
  return { pack };
}

/** Put a pack in place of the save: every save key it does not hold is removed (the old run must not outlive the keep it belonged to), every
 *  one it holds written. True when every write went in; on a refused write what was there before is put back, as far as the storage
 *  allows, and false is returned. */
export function applySave(store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, keys: readonly string[], pack: SavePack): boolean {
  const before = new Map(keys.map((k) => [k, store.getItem(k)] as const));
  try {
    for (const k of keys) if (!(k in pack.keys)) store.removeItem(k);
    for (const [k, v] of Object.entries(pack.keys)) if (keys.includes(k)) store.setItem(k, v);
    return true;
  } catch {
    for (const [k, v] of before) {
      try {
        if (v === null) store.removeItem(k);
        else store.setItem(k, v);
      } catch {
        /* (the storage is refusing writes: what it holds is all there is) */
      }
    }
    return false;
  }
}

/** FIX-SAVES: clear the device's records of what the keep replaced was shown (`SHOWN_KEYS`); a storage that refuses is left as it is. */
export function clearShown(store: Pick<Storage, 'removeItem'>, shown: readonly string[]): void {
  for (const k of shown)
    try {
      store.removeItem(k);
    } catch {
      /* (a look only: the worst is a notice shown to the wrong keep) */
    }
}

/** A short account of a pack for the confirmation (pure: the test reads it). */
export function packSummary(pack: SavePack): string {
  try {
    const m = JSON.parse(pack.keys['legends.meta']) as { unlocked?: unknown[]; crowns?: number; bestStage?: number };
    const heroes = Array.isArray(m.unlocked) ? m.unlocked.length : 0;
    return `${heroes} hero${heroes === 1 ? '' : 'es'}, ${count(Math.floor(m.crowns ?? 0), 'crown')}, furthest wave ${Math.max(1, m.bestStage ?? 1)}`;
  } catch {
    return '';
  }
}

/** The words of the save code's cards (the test reads them). */
export const CODE_WORDS = {
  copyTitle: 'Your save code',
  copyLines: [
    'This code is your whole keep: heroes, crowns, castle, armies and relics. Paste it into Load save code in another browser or on another phone to carry on there.',
    'Anyone with the code can play your keep, so share it only with yourself.',
  ],
  copy: 'Copy save code',
  copied: 'Copied',
  copyFailed: 'Select the code and copy it',
  loadTitle: 'Load save code',
  loadLine: 'Paste a save code copied from this game. It replaces the keep on this phone.',
  load: 'Load',
  confirmTitle: 'Replace this keep?',
  confirm: (summary: string): string => `The code holds a keep with ${summary}. Loading it replaces everything saved here, and the game starts again from it.`,
  replace: 'Replace and reload',
  failed: 'The phone would not let the game save the code’s keep, so nothing was changed.',
  trouble: {
    empty: 'Paste a save code first.',
    notCode: 'That is not a save code from this game.',
    broken: 'That code is damaged or cut short. Copy it again in full.',
    noSave: 'That code holds no keep to load.',
    unsupported: 'This browser cannot read a compressed save code. Update it, or load the code in another browser.',
    newer: 'That code is from a newer version of the game. Update this one first.',
  } satisfies Record<CodeTrouble, string>,
} as const;
