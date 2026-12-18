// SCENES-ALIVE (docs/notes/scenes-alive.md): a painted panel's loops played over its stills. A land's loop is a muted looping video laid
// over its painting; a figure's is the colour stacked over its coverage, drawn by a small WebGL canvas that turns the lower half back
// into clear and laid over the figure's painting in the same place. The still stays underneath until the loop's first frame is drawn, so
// a loop that is slow, missing or will not play leaves the still as it was. Each file is fetched whole and played from memory (a blob), so
// it plays offline from the service worker's copy, which answers whole files and not the ranges a video asks for.

/** The files fetched, as blob URLs (a film shows the same few again and again; the oldest given up past a dozen). */
const blobs = new Map<string, Promise<string | null>>();
const KEEP = 12;
function blobOf(url: string): Promise<string | null> {
  let p = blobs.get(url);
  if (p) return p;
  p = fetch(url)
    .then((r) => (r.ok ? r.blob() : null))
    .then((b) => (b ? URL.createObjectURL(b) : null))
    .catch(() => null);
  blobs.set(url, p);
  while (blobs.size > KEEP) {
    const [k, old] = blobs.entries().next().value as [string, Promise<string | null>];
    blobs.delete(k);
    void old.then((u) => u && setTimeout(() => URL.revokeObjectURL(u), 30000));
  }
  return p;
}

/** Fetched ahead (a film warms every painting it will show). */
export const warmLoop = (url: string): void => void blobOf(url);

function video(): HTMLVideoElement {
  const v = document.createElement('video');
  v.muted = true;
  v.defaultMuted = true;
  v.loop = true;
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.setAttribute('muted', '');
  v.preload = 'auto';
  v.setAttribute('aria-hidden', 'true');
  return v;
}

/** One loop on a panel; `drop` stops it and lets it go. */
export interface Loop {
  drop(): void;
}

/** A land's loop over its painting (`still`, the panel's land image): shown once it plays. */
export function landLoop(url: string, still: HTMLElement): Loop {
  const v = video();
  v.className = 'pcBackImg pcLoop';
  let dead = false;
  void blobOf(url).then((src) => {
    if (dead || !src) return;
    v.addEventListener('playing', () => v.classList.add('on'), { once: true });
    v.src = src;
    still.after(v);
    void v.play().catch(() => v.remove());
  });
  return {
    drop() {
      dead = true;
      v.pause();
      v.removeAttribute('src');
      v.load();
      v.remove();
    },
  };
}

const VERT = 'attribute vec2 p;varying vec2 t;void main(){t=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG =
  'precision mediump float;varying vec2 t;uniform sampler2D s;void main(){vec2 u=vec2(t.x,t.y*.5);vec3 c=texture2D(s,u).rgb;' +
  'float a=texture2D(s,u+vec2(0.,.5)).g;gl_FragColor=vec4(c*a,a);}';

/** A figure's loop over its painting (`still`, the figure's image): a canvas in its place, the still hidden once a frame is drawn. */
export function figLoop(url: string, still: HTMLElement): Loop {
  const v = video();
  v.className = 'pcLoopSrc';
  const cv = document.createElement('canvas');
  cv.className = still.className;
  cv.style.cssText = still.style.cssText;
  cv.setAttribute('aria-hidden', 'true');
  let dead = false;
  let raf = 0;
  let gl: WebGLRenderingContext | null = null;
  const draw = (): void => {
    if (dead || !gl || v.readyState < 2) return;
    const w = v.videoWidth;
    const h = v.videoHeight >> 1;
    if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
      gl.viewport(0, 0, w, h);
    }
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    } catch {
      return;
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!cv.isConnected) {
      still.after(cv);
      still.style.visibility = 'hidden';
    }
  };
  const vfc = (v as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }).requestVideoFrameCallback?.bind(v);
  const next = (): void => {
    if (dead) return;
    draw();
    if (vfc) vfc(next);
    else raf = requestAnimationFrame(next);
  };
  void blobOf(url).then((src) => {
    if (dead || !src) return;
    gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: false });
    if (!gl) return;
    const prog = gl.createProgram();
    const sh = (type: number, text: string): void => {
      const s = gl!.createShader(type);
      if (!s || !prog) return;
      gl!.shaderSource(s, text);
      gl!.compileShader(s);
      gl!.attachShader(prog, s);
    };
    sh(gl.VERTEX_SHADER, VERT);
    sh(gl.FRAGMENT_SHADER, FRAG);
    if (!prog) return;
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.clearColor(0, 0, 0, 0);
    v.src = src;
    // (kept on the page, unseen: some browsers will not decode a video that is not)
    still.parentElement?.append(v);
    v.addEventListener('playing', next, { once: true });
    void v.play().catch(() => v.remove());
  });
  return {
    drop() {
      dead = true;
      cancelAnimationFrame(raf);
      v.pause();
      v.removeAttribute('src');
      v.load();
      v.remove();
      cv.remove();
      still.style.visibility = '';
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      gl = null;
    },
  };
}
