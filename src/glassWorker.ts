// HERO-WINDOWS (docs/notes/hero-windows.md, "Off the page's thread"): draws the Heroes page's windows apart from the page, so a finger that swipes
// never waits for one. It is asked for a window (`GlassAsk`), fetches the painting and its leading, draws the glass, lays it in its arch, and
// sends back the finished window and its light as pictures the page only has to copy. Built as a file of its own (`glass.js`, build.mjs),
// kept for offline play with the rest; where it cannot run, the page draws its windows itself (`heroWindows.ts`).
import { GlassGl, type GlassJob } from './render/glassGl';
import { glowOf, layBody } from './windowPaint';
import type { RankLook } from './heroWindowRules';

/** A window asked for: its name and the size it was asked at, its two pictures, the glass (`w` x `h` px), and how it is laid in its arch. */
export interface GlassAsk {
  sig: string;
  gen: number;
  art: string;
  lead: string;
  arch: string;
  job: Omit<GlassJob, 'art' | 'lead'>;
  w: number;
  h: number;
  s: number;
  kx: number;
  look: RankLook;
  dark: boolean;
}
/** The answer: the window laid and its light; or why there is none (`pic`: a picture could not be had; `gl`: no glass can be drawn here). */
export interface GlassReply {
  sig: string;
  gen: number;
  body?: ImageBitmap;
  glow?: ImageBitmap;
  fault?: 'pic' | 'gl';
}

const scope = self as unknown as { onmessage: ((e: MessageEvent<GlassAsk | 'end'>) => void) | null; postMessage(m: GlassReply, take?: Transferable[]): void };
let gl: GlassGl | null = null;
let losses = 0;
let arch: ImageBitmap | null = null;
let line: Promise<void> = Promise.resolve();

const pic = async (url: string): Promise<ImageBitmap> => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return createImageBitmap(await r.blob());
};

async function answer(a: GlassAsk): Promise<void> {
  const { sig, gen } = a;
  let got: ImageBitmap[];
  try {
    arch ??= await pic(a.arch);
    got = await Promise.all([pic(a.art), pic(a.lead)]);
  } catch {
    return scope.postMessage({ sig, gen, fault: 'pic' });
  }
  const [art, lead] = got;
  try {
    if (gl?.lost) {
      gl.end();
      gl = null;
      losses++;
    }
    if (!gl && losses < 3) gl = new GlassGl();
    if (!gl?.draw({ ...a.job, art, lead }, a.w, a.h)) return scope.postMessage({ sig, gen, fault: 'gl' });
    const glass = gl.canvas as unknown as HTMLCanvasElement;
    const light = glowOf(glass);
    const [body, glow] = [layBody(a.s, a.kx, glass, arch, a.look, a.dark, light), light].map((c) => (c as unknown as OffscreenCanvas).transferToImageBitmap());
    scope.postMessage({ sig, gen, body, glow }, [body, glow]);
  } catch {
    scope.postMessage({ sig, gen, fault: 'gl' });
  } finally {
    gl?.forget(art);
    gl?.forget(lead);
    art.close();
    lead.close();
  }
}

scope.onmessage = (e) => {
  const a = e.data;
  // (one at a time, in the order asked: the page asks for what is in view first)
  line = line.then(() => {
    if (a !== 'end') return answer(a);
    // (nothing left to draw for a while: the graphics card's memory given back)
    gl?.end();
    gl = null;
  });
};
