// SCENES-ALIVE stage 1 (docs/notes/scenes-alive.md): a figure's painting brought to life in code. A small WebGL canvas takes the
// painting's place (its classes and box, so the camera, the parallax, the shade and the mirror hold) and draws it warped each frame:
// the breath (the feet planted, everything above the chest rising, the chest widening), the sway of its loose edges (a mask made once
// from the painting's outline: strongest along the silhouette and in thin parts such as hair, a cape's hem or a staff, nothing deep
// inside the body) and a light that breathes. The numbers are `figureLifeRules.ts`. The still stays underneath until the first frame
// is drawn, and comes back if WebGL is missing or lost.

import { BREATH_LIGHT, BREATH_RISE, BREATH_WIDEN, LIFE_FPS, LIFE_RES, SWAY_REACH, SWAY_S, SWAY_WAVES, bodyOf, breathAt, phaseOf, type Body } from './figureLifeRules';

const VERT = 'attribute vec2 p;varying vec2 t;void main(){t=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// (t: the output's place, y down; the painting is sampled from where its content would have come from)
const FRAG = `precision mediump float;
varying vec2 t;
uniform sampler2D img;
uniform sampler2D edge;
uniform float breath, sway, chest, foot, cx, bust, light;
void main(){
  vec2 u = t;
  // (the breath: everything above the chest rises; between the feet and the chest the rise fades out)
  float rise = 1.0 - smoothstep(chest, foot, u.y);
  float wc = exp(-pow((u.y - chest) / 0.16, 2.0));
  u.y += ${BREATH_RISE.toFixed(4)} * breath * rise;
  u.x = cx + (u.x - cx) * (1.0 - ${BREATH_WIDEN.toFixed(4)} * breath * wc);
  // (the sway: a wave running down the loose edges; the feet still)
  float m = texture2D(edge, t).r;
  float planted = bust > 0.5 ? 1.0 : 1.0 - smoothstep(foot - 0.1, foot, t.y);
  float wave = sin(sway + t.y * ${(SWAY_WAVES * 6.2832).toFixed(4)});
  u.x -= ${SWAY_REACH.toFixed(4)} * wave * m * planted;
  u.y -= ${(SWAY_REACH * 0.35).toFixed(4)} * cos(sway * 0.7 + t.x * 4.0) * m * planted;
  vec4 c = texture2D(img, clamp(u, 0.0, 1.0));
  if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) c = vec4(0.0);
  gl_FragColor = vec4(c.rgb * (1.0 + light), c.a);
}`;

/** The mask of loose edges and the body, made once a painting (at a small size: it is smooth). */
const made = new Map<string, Promise<{ edge: HTMLCanvasElement; body: Body } | null>>();
function edgesOf(img: HTMLImageElement): Promise<{ edge: HTMLCanvasElement; body: Body } | null> {
  const key = img.currentSrc || img.src;
  let p = made.get(key);
  if (p) return p;
  p = img
    .decode()
    .then(() => {
      const w = 96;
      const h = Math.max(8, Math.round((img.naturalHeight / img.naturalWidth) * w));
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true });
      if (!g) return null;
      g.drawImage(img, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h);
      const a = new Float32Array(w * h);
      const rows: number[] = [];
      for (let y = 0; y < h; y++) {
        let n = 0;
        for (let x = 0; x < w; x++) {
          const v = d.data[(y * w + x) * 4 + 3] / 255;
          a[y * w + x] = v;
          if (v > 0.5) n++;
        }
        rows.push(n);
      }
      // (the outline blurred twice by a box a twentieth of the width: half covered at the silhouette, thin parts low everywhere)
      const r = Math.max(2, Math.round(w / 20));
      const blur = (src: Float32Array): Float32Array => {
        const tmp = new Float32Array(w * h);
        const out = new Float32Array(w * h);
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            let s = 0;
            let n = 0;
            for (let k = -r; k <= r; k++) {
              const xx = x + k;
              if (xx >= 0 && xx < w) (s += src[y * w + xx]), n++;
            }
            tmp[y * w + x] = s / n;
          }
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            let s = 0;
            let n = 0;
            for (let k = -r; k <= r; k++) {
              const yy = y + k;
              if (yy >= 0 && yy < h) (s += tmp[yy * w + x]), n++;
            }
            out[y * w + x] = s / n;
          }
        return out;
      };
      const b = blur(blur(a));
      const body = bodyOf(rows, w);
      for (let i = 0; i < w * h; i++) {
        // (strongest where the blurred outline is half covered: the silhouette and the thin parts)
        const v = Math.min(1, Math.max(0, 4 * b[i] * (1 - b[i]) * 1.15));
        d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = Math.round(v * 255);
        d.data[i * 4 + 3] = 255;
      }
      g.putImageData(d, 0, 0);
      return { edge: cv, body };
    })
    .catch(() => null);
  made.set(key, p);
  if (made.size > 40) made.delete(made.keys().next().value as string);
  return p;
}

/** One figure alive on a panel: `tick` draws it (at LIFE_FPS at most), `drop` lets it go. */
export class FigureLife {
  private readonly cv = document.createElement('canvas');
  private gl: WebGLRenderingContext | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private body: Body | null = null;
  private dead = false;
  private last = -1;
  private readonly phase: number;
  constructor(private readonly still: HTMLImageElement, key: string, private readonly res: number) {
    this.phase = phaseOf(key);
    this.cv.setAttribute('aria-hidden', 'true');
    void edgesOf(still).then((e) => {
      if (this.dead || !e) return;
      this.setUp(e.edge);
      this.body = e.body;
    });
  }

  private setUp(edge: HTMLCanvasElement): void {
    const gl = this.cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;
    const prog = gl.createProgram();
    if (!prog) return;
    for (const [type, text] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const s = gl.createShader(type);
      if (!s) return;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const tex = (unit: number, src: TexImageSource): void => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    };
    tex(0, this.still);
    tex(1, edge);
    for (const n of ['img', 'edge', 'breath', 'sway', 'chest', 'foot', 'cx', 'bust', 'light']) this.u[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(this.u.img, 0);
    gl.uniform1i(this.u.edge, 1);
    gl.clearColor(0, 0, 0, 0);
    this.cv.addEventListener('webglcontextlost', () => this.giveUp());
    this.gl = gl;
  }

  private giveUp(): void {
    this.gl = null;
    this.cv.remove();
    this.still.style.visibility = '';
  }

  /** Drawn at time t (s of the film's clock). */
  tick(t: number): void {
    const gl = this.gl;
    const body = this.body;
    if (this.dead || !gl || !body) return;
    if (this.last >= 0 && t - this.last < 1 / LIFE_FPS - 0.002) return;
    this.last = t;
    // (the canvas sized to the painting's box on the screen, at the stage's resolution, never above the painting's own)
    const box = this.still.isConnected && this.still.style.visibility !== 'hidden' ? this.still : this.cv;
    const cw = box.clientWidth || this.still.naturalWidth;
    const w = Math.max(16, Math.min(this.still.naturalWidth, Math.round(cw * this.res * LIFE_RES)));
    const h = Math.max(16, Math.round((w * this.still.naturalHeight) / this.still.naturalWidth));
    if (this.cv.width !== w || this.cv.height !== h) {
      this.cv.width = w;
      this.cv.height = h;
      gl.viewport(0, 0, w, h);
    }
    const b = breathAt(t, this.phase);
    gl.uniform1f(this.u.breath, b);
    gl.uniform1f(this.u.sway, ((t / SWAY_S) * Math.PI * 2) + this.phase * 6.2832);
    gl.uniform1f(this.u.chest, body.chest);
    gl.uniform1f(this.u.foot, body.bust ? 1.2 : body.bottom);
    gl.uniform1f(this.u.cx, 0.5);
    gl.uniform1f(this.u.bust, body.bust ? 1 : 0);
    gl.uniform1f(this.u.light, BREATH_LIGHT * (b - 0.5));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!this.cv.isConnected) {
      // (the painting's classes and box, as the panel has set them by now)
      this.cv.className = this.still.className;
      this.cv.style.cssText = this.still.style.cssText;
      this.still.after(this.cv);
      this.still.style.visibility = 'hidden';
    }
  }

  drop(): void {
    this.dead = true;
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl = null;
    this.cv.remove();
    this.still.style.visibility = '';
  }
}
