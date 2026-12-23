/**
 * EIDOLON-CALLS: the music of the film an Eidolon's call plays in the fight (`src/audio/call/<film>.opus`, cut by `tools/eidolon-shadow/score.py`). The
 * music alone: the film's other sounds are the page's own cues (`eidolonShadowRules.ts`). One at a time, kept to the film as the film's picture is
 * kept to the call. It never holds a film up: not decoded yet, it joins late at the film's place, and one that will not load or decode is not heard.
 */

/** How far the music may stand from the film before it is taken up again at the right place (s). */
export const SCORE_DRIFT = 0.15;
/** It is not taken up again sooner than this after it last began (s), so a stuttering phone never chops it. */
export const SCORE_AGAIN = 0.5;
/** With less of the film left than this, it does not begin (s). */
export const SCORE_LEAST = 0.4;
/** Gone in about this long when the film is skipped (s): no click, nothing left ringing. */
export const SCORE_OUT = 0.1;

/** What to do with the music `at` seconds into the film: begin it (or take it up again there), or leave it. `pos`: where in its file it is now, null
 *  when it is not playing; `since`: how long ago it last began. */
export function scoreStep(at: number, length: number, pos: number | null, since: number): 'begin' | 'leave' {
  if (length - at < SCORE_LEAST) return 'leave';
  if (pos === null) return 'begin';
  return Math.abs(pos - at) > SCORE_DRIFT && since > SCORE_AGAIN ? 'begin' : 'leave';
}

interface Now {
  file: string;
  src: AudioBufferSourceNode;
  gain: GainNode;
  /** The audio clock's time at which its file would have begun. */
  from: number;
  /** When it was last begun. */
  begun: number;
}

export class FilmScore {
  private readonly bufs = new Map<string, AudioBuffer | null>();
  private now: Now | null = null;

  /** `on`: told as the music starts and as it is over, for the battle's track to go down under it and come back. */
  constructor(
    private readonly load: (file: string) => Promise<AudioBuffer>,
    private readonly on: (playing: boolean) => void,
  ) {}

  /** Fetches and decodes a film's music ahead of its call. One that fails is asked for again the next time. */
  async warm(file: string): Promise<void> {
    if (this.bufs.has(file)) return;
    this.bufs.set(file, null);
    try {
      this.bufs.set(file, await this.load(file));
    } catch {
      this.bufs.delete(file);
    }
  }

  /** The film is `at` seconds in: its music sounds from there, into `out`. Asked every frame the film is up. */
  at(ac: BaseAudioContext, out: AudioNode, file: string, at: number): void {
    const buf = this.bufs.get(file);
    if (!buf) return;
    const t = ac.currentTime;
    const n = this.now?.file === file ? this.now : null;
    if (scoreStep(at, buf.duration, n ? t - n.from : null, n ? t - n.begun : 0) === 'leave') return;
    const was = !!this.now;
    this.let(SCORE_OUT / 2);
    const src = new AudioBufferSourceNode(ac, { buffer: buf });
    const late = at > 0.05;
    const gain = new GainNode(ac, { gain: late ? 0 : 1 });
    // (begun part-way: in over a moment, so it does not click)
    if (late) gain.gain.setTargetAtTime(1, t, 0.03);
    src.connect(gain).connect(out);
    src.start(t, Math.max(0, at));
    const mine: Now = { file, src, gain, from: t - at, begun: t };
    this.now = mine;
    src.onended = () => {
      gain.disconnect();
      if (this.now !== mine) return;
      this.now = null;
      this.on(false);
    };
    if (!was) this.on(true);
  }

  /** The film is over, skipped or held, or the music has been turned off: gone in a moment. */
  stop(): void {
    if (!this.now) return;
    this.let(SCORE_OUT);
    this.on(false);
  }

  /** What is playing and where it is in its file, for the tools. */
  where(ac: BaseAudioContext): { file: string; at: number } | null {
    return this.now && { file: this.now.file, at: ac.currentTime - this.now.from };
  }

  private let(over: number): void {
    const n = this.now;
    if (!n) return;
    this.now = null;
    const t = n.gain.context.currentTime;
    n.gain.gain.cancelScheduledValues(t);
    n.gain.gain.setTargetAtTime(0, t, over / 4);
    n.src.stop(t + over * 1.5);
  }
}
