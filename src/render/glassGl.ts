// HERO-WINDOWS (docs/notes/hero-windows.md): draws a hero's window as leaded glass, on a small WebGL canvas of its own. The hero is its painting as
// the game ships it, lit from behind in broad pieces of colour; its leading is a picture made beforehand along the painting's own edges
// (tools/hero-windows/leads.py), with the face one whole pane; the glass round it is panes of its class's colour. A window is drawn ONCE,
// copied to the page's canvas and kept there: nothing here runs at rest.

export interface GlassJob {
  /** The painting and its lead picture. */
  art: ImageBitmap | HTMLImageElement;
  lead: ImageBitmap | HTMLImageElement;
  /** The part of the painting the window shows, in shares of the painting's width and height (it may reach outside it). */
  crop: readonly [x: number, y: number, w: number, h: number];
  /** The glass round the hero: the heart of the light, the middle panes, the rim. */
  glass: readonly (readonly [number, number, number])[];
  /** The panes round the hero: their middles, in shares of the window's WIDTH, the first the heart of the light. */
  panes: readonly (readonly [number, number])[];
  /** The painting's own light (its mean brightness), and whether it fills its frame. */
  lum: number;
  whole: boolean;
  /** How the lines are drawn: the lead's half width, in shares of the window's width, and its metal. */
  line: number;
  metal: readonly [number, number, number];
  /** How much light comes through (1 the least). */
  light: number;
  /** A hero still to answer: night in the panes. `shape`: whether the figure's own leading shows (a secret's does not). */
  dark: boolean;
  shape: boolean;
}

/** The most panes round a hero (the shader's list). */
export const MOST_PANES = 56;

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D art, lead; uniform vec4 crop; uniform vec2 size, artPx; uniform vec2 pts[${MOST_PANES}]; uniform int n;
uniform vec3 c0, c1, c2, metal; uniform float lum, whole, line, light, dark, shape;
float h1(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
vec3 toHsv(vec3 c) { vec4 K = vec4(0., -1. / 3., 2. / 3., -1.); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6. * d + 1e-6)), d / (q.x + 1e-6), q.x); }
vec3 toRgb(vec3 c) { vec3 p = abs(fract(c.xxx + vec3(1., 2. / 3., 1. / 3.)) * 6. - 3.); return c.z * mix(vec3(1.), clamp(p - 1., 0., 1.), c.y); }
vec4 at(vec2 u) { return (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) ? vec4(0.) : texture(art, u); }
void main() {
  float asp = size.y / size.x; vec2 q = vec2(v.x, v.y * asp);          // (window widths, y down)
  vec2 u = crop.xy + v * crop.zw; float px = 1. / size.x;
  // the glass round the hero: the nearest pane, and how far the lead between it and the next lies
  float d1 = 1e9; int at1 = 0; for (int i = 0; i < n; i++) { float d = distance(q, pts[i]); if (d < d1) { d1 = d; at1 = i; } }
  float gap = 1e9; for (int i = 0; i < n; i++) if (i != at1) { float d = distance(q, pts[i]), e = distance(pts[at1], pts[i]); gap = min(gap, (d * d - d1 * d1) / (2. * e + 1e-4)); }
  float r = float(at1), j = h1(vec2(r + 1.7, r * 3.1 + 9.2)), j2 = h1(vec2(r * 5.3 + 2., r + 4.4));
  float t = clamp(distance(pts[at1], pts[0]) / (asp * .66) + (j - .5) * .26, 0., 1.);
  vec3 bg = t < .5 ? mix(c0, c1, t * 2.) : mix(c1, c2, t * 2. - 1.); bg *= .76 + .46 * j2;
  if (h1(vec2(r + .3, r * 2.)) < .13) bg = mix(bg, (j > .5 ? c0 : c2 * 1.5), .5);
  float tex = .80 + .26 * ns(q * 9. + r) + .16 * ns(q * 34. + r * 3.) + .06 * ns(q * 110.);
  bg *= tex;
  // the hero: its painting smoothed to broad pieces of colour, the brightest of it the clearest glass
  vec4 mid = at(u); float a = mid.a; vec3 m = mid.rgb / max(a, .02), sum = m, ws = vec3(1.); float w0 = 1.;
  vec2 st = max(1.35 / artPx, crop.zw / size * .8);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { if (x == 0 && y == 0) continue; vec4 s = at(u + vec2(x, y) * st); vec3 c = s.rgb / max(s.a, .02); vec3 e = c - m; float w = s.a * exp(-dot(e, e) * 42. - float(x * x + y * y) * .11); sum += c * w; w0 += w; }
  vec3 h = toHsv(clamp(sum / w0, 0., 1.)); h.y = min(1., h.y * 1.14);
  float g = clamp((h.z - .07) / .80, 0., 1.), k = g * 5., q2 = (floor(k) + clamp((fract(k) - .5) * 3. + .5, 0., 1.)) / 5.;
  h.z = pow(clamp(.55 * q2 + .45 * g, 0., 1.), .80) * clamp(.80 / (lum + .12), .92, 1.35) * 1.06; h.z = h.z / (1. + max(0., h.z - .8) * .55);
  vec3 fig = toRgb(vec3(h.x, h.y, min(1., h.z)));
  bool inArt = u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.;
  vec2 lu = vec2(clamp(u.x, .003, .997) * .5, clamp(u.y, .002, .998));
  float ld = inArt ? texture(lead, lu).r * 14. / (crop.z * artPx.x) : 9.; float sh = inArt ? texture(lead, lu + vec2(.5, 0.)).r : .5;
  fig *= .82 + .36 * sh; fig *= .93 + .12 * ns(q * 26. + sh * 40.);
  a = smoothstep(.25, .75, a); if (whole > .5) a = inArt ? 1. : 0.;
  if (shape < .5) { a = 0.; ld = 9.; }
  // the leads: round the panes behind, and along the hero's own edges
  float wBg = line, wFig = line * .74;
  float L1 = clamp((wBg - gap) / px + .5, 0., 1.) * (1. - a), L2 = clamp((wFig - ld) / px + .5, 0., 1.);
  float L = max(L1, L2), ridge = max((1. - smoothstep(0., wBg * .75, gap)) * (1. - a), 1. - smoothstep(0., wFig * .8, ld));
  vec2 c = pts[0]; vec3 col;
  if (dark > .5) {
    vec3 night = vec3(.075, .115, .17); float grey = .55 + .55 * j2 * tex; float mo = 1.35 - .75 * v.y;
    col = night * grey * mo; col = mix(col, vec3(.030, .042, .070) * (.75 + .5 * sh) * mo, a * .86);
    vec3 le = vec3(.17, .20, .26) * mo; float hi = ridge * (.55 + .45 * ns(q * 7.));
    col = mix(col, le * .55, L) + L * hi * vec3(.20, .245, .32) * mo * (shape < .5 ? .7 : 1.);
  } else {
    col = mix(bg, fig, a);
    float gl = clamp(1.38 - length((q - c) * vec2(1.15, .95)) * .92, .46, 1.26);
    col *= mix(gl, max(gl, .80), a) * light;
    // (light spilling round the thin leads, as it does from bright glass)
    col = mix(col, metal * (.10 + .62 * ridge * ridge) * (.55 + .6 * gl), L * .96);
  }
  o = vec4(clamp(col, 0., 1.), 1.);
}`;

/** The glass's own canvas and its program: one for the page, let go when the page is left. */
export class GlassGl {
  /** (Drawn on the page, or in `glassWorker.ts`, where there is no document.) */
  readonly canvas = (typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas')) as HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private tex = new Map<object, WebGLTexture>();
  lost = false;

  constructor() {
    this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    const gl = this.gl;
    if (!gl) {
      this.lost = true;
      return;
    }
    this.canvas.addEventListener('webglcontextlost', () => (this.lost = true));
    const make = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn('The windows cannot be drawn as glass here:', gl.getProgramInfoLog(p), gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join(' '));
      this.lost = true;
      return;
    }
    gl.useProgram(p);
    for (const n of ['art', 'lead', 'crop', 'size', 'artPx', 'pts', 'n', 'c0', 'c1', 'c2', 'metal', 'lum', 'whole', 'line', 'light', 'dark', 'shape']) this.at[n] = gl.getUniformLocation(p, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(this.at.art, 0);
    gl.uniform1i(this.at.lead, 1);
  }

  private bind(unit: number, im: ImageBitmap | HTMLImageElement, mips: boolean): void {
    const gl = this.gl!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    const kept = this.tex.get(im);
    if (kept) return void gl.bindTexture(gl.TEXTURE_2D, kept);
    const t = gl.createTexture()!;
    this.tex.set(im, t);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  }

  /** Draw one window's glass at `w` x `h` px on `canvas` (to be copied at once). False if the graphics card has let the canvas go. */
  draw(job: GlassJob, w: number, h: number): boolean {
    const gl = this.gl;
    if (!gl || this.lost || gl.isContextLost()) return false;
    if (this.canvas.width !== w || this.canvas.height !== h) [this.canvas.width, this.canvas.height] = [w, h];
    gl.viewport(0, 0, w, h);
    this.bind(0, job.art, true);
    this.bind(1, job.lead, false);
    const u = this.at;
    gl.uniform4f(u.crop, ...(job.crop as [number, number, number, number]));
    gl.uniform2f(u.size, w, h);
    gl.uniform2f(u.artPx, job.art.width, job.art.height);
    const pts = new Float32Array(MOST_PANES * 2);
    const n = Math.min(MOST_PANES, job.panes.length);
    for (let i = 0; i < n; i++) pts.set(job.panes[i], i * 2);
    gl.uniform2fv(u.pts, pts);
    gl.uniform1i(u.n, n);
    (['c0', 'c1', 'c2'] as const).forEach((c, i) => gl.uniform3f(u[c], ...(job.glass[i] as [number, number, number])));
    gl.uniform3f(u.metal, ...(job.metal as [number, number, number]));
    gl.uniform1f(u.lum, job.lum);
    gl.uniform1f(u.whole, job.whole ? 1 : 0);
    gl.uniform1f(u.line, job.line);
    gl.uniform1f(u.light, job.light);
    gl.uniform1f(u.dark, job.dark ? 1 : 0);
    gl.uniform1f(u.shape, job.shape ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  /** Let a painting's copy on the graphics card go. */
  forget(im: object): void {
    const t = this.tex.get(im);
    if (t) this.gl?.deleteTexture(t);
    this.tex.delete(im);
  }

  /** Let the canvas go: its memory on the graphics card is given back at once. */
  end(): void {
    this.tex.clear();
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl = null;
    this.lost = true;
    this.canvas.width = this.canvas.height = 1;
  }
}
