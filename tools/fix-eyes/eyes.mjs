// FIX-EYES (docs/notes/fix-eyes.md): what FIX-UI's walks measure at each picture when asked (`EYES=1`), beside the layout:
// - contrast: every line of words on the page against the ground really behind it (the page is pictured a second time with its words made
//   clear, their outlines kept, and the ground under each line averaged), by WCAG's sum; words drawn on a canvas are not seen by it;
// - names: every control a screen reader would come to that has no name it could say, or one with no letter or number in it;
// - motion (with `REDUCED=1`, the phone's "Remove animations"): what is still moving, by its animation's name.
//
//   EYES=1 FIXUI_OUT=out/fix-eyes node tools/fix-ui/walk-battle.mjs party deploy --w 360     then     node tools/fix-eyes/report.mjs
import { appendFileSync } from 'node:fs';

const CLEAR = '*, *::before, *::after { -webkit-text-fill-color: transparent !important; transition: none !important; } input::placeholder { color: transparent !important; }';

/** The lines of words on show: where each is, its colour as laid (alpha and every opacity over it), its size and what it says. */
const words = () => {
  const out = [];
  const label = (e) => {
    const one = (x) => (x.id ? '#' + x.id : typeof x.className === 'string' && x.className ? '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.') : x.tagName.toLowerCase());
    const p = e.parentElement;
    return (p && p !== document.body ? one(p) + ' > ' : '') + one(e);
  };
  const rgba = (s) => { const m = s.match(/[\d.]+/g)?.map(Number); return !m ? null : s.startsWith('color(') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]; };
  for (const e of document.querySelectorAll('body *')) {
    const own = [...e.childNodes].filter((n) => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent));
    if (!own.length || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const cs = getComputedStyle(e);
    const c = rgba(cs.webkitTextFillColor || cs.color);
    let alpha = c?.[3] ?? 0;
    for (let p = e; p; p = p.parentElement) alpha *= +getComputedStyle(p).opacity;
    if (!c || alpha < 0.05) continue; // (letters cut from a gradient have no colour of their own)
    const off = !!e.closest(':disabled, [aria-disabled="true"]');
    for (const n of own) {
      const r = document.createRange();
      r.selectNodeContents(n);
      const b = [...r.getClientRects()].find((b) => b.width > 3 && b.height > 3);
      if (!b || b.left < 0 || b.top < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1) continue;
      // (only what is on top: words under a card are not the player's to read)
      const hit = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2)[0];
      if (hit && !e.contains(hit) && !hit.contains(e)) continue;
      out.push({ at: label(e), say: n.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), c: c.slice(0, 3), alpha, px: parseFloat(cs.fontSize), bold: +cs.fontWeight >= 700, off, box: [b.left, b.top, b.width, b.height] });
      break;
    }
  }
  return out;
};

const ratios = async ([png, list]) => {
  const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const cv = new OffscreenCanvas(bmp.width, bmp.height), g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0);
  const k = bmp.width / innerWidth;
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  return list.map((w) => {
    const [x, y, wd, h] = w.box.map((v) => Math.round(v * k));
    const d = g.getImageData(x, y, Math.max(1, wd), Math.max(1, h)).data;
    const s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += d[i + j];
    const bg = s.map((v) => v / (d.length / 4));
    const fg = w.c.map((v, i) => v * w.alpha + bg[i] * (1 - w.alpha));
    const a = lum(fg), b = lum(bg);
    return { ...w, bg: bg.map(Math.round), fg: fg.map(Math.round), ratio: +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2) };
  });
};

const names = () => [...document.querySelectorAll('button, a[href], input, select, [role=button], [role=switch], [role=tab], [role=slider]')].filter((e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !e.closest('[aria-hidden="true"], [inert]')).map((e) => {
  const by = e.getAttribute('aria-labelledby')?.split(/\s+/).map((i) => document.getElementById(i)?.textContent ?? '').join(' ');
  const said = (n) => (n.nodeType === 3 ? n.textContent : n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true' ? '' : n.getAttribute('aria-label') ?? (n.tagName === 'IMG' ? n.alt : [...n.childNodes].map(said).join(' ')));
  const name = (by || e.getAttribute('aria-label') || (e.labels?.length ? [...e.labels].map(said).join(' ') : '') || said(e) || e.title || e.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ');
  return { at: (e.parentElement?.id ? '#' + e.parentElement.id + ' > ' : '') + (e.id ? '#' + e.id : `${e.tagName.toLowerCase()}.${String(e.className).trim().split(/\s+/).slice(0, 3).join('.')}`), name };
});

/** What a finger can tap that a screen reader never comes to: a thing drawn with a pointer's hand that is no control and holds or is held by
 *  none. */
const unheard = () => {
  const ctl = 'button, a[href], input, select, label, summary, [role=button], [role=switch], [role=tab], [role=slider], [role=option], [tabindex="0"]';
  return [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).cursor === 'pointer' && getComputedStyle(e.parentElement).cursor !== 'pointer' && !e.closest(ctl) && !e.querySelector(ctl) && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })).map((e) => `${e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\s+/).slice(0, 2).join('.')} "${(e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`);
};

const moving = () => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.checkVisibility?.({ checkOpacity: true })).map((a) => {
  const t = a.effect.target, tm = a.effect.getComputedTiming();
  return { at: t.id ? '#' + t.id : `${t.tagName.toLowerCase()}.${String(t.className).split(/\s+/).slice(0, 2).join('.')}`, name: a.animationName ?? a.transitionProperty ?? 'script', ms: Math.round(+tm.duration), loop: tm.iterations === Infinity, props: [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)))].filter((k) => !/offset|easing|composite/i.test(k)).join() };
});

export async function eyes(page, name, file) {
  const said = await page.evaluate(names);
  const rec = { shot: name, names: said.filter((n) => !/[\p{L}\p{N}]/u.test(n.name)), said, unheard: await page.evaluate(unheard) };
  if (process.env.REDUCED) rec.moving = await page.evaluate(moving);
  // (everything made to answer a touch while the words are found, so a layer that lets taps through still counts as what is on top)
  const touch = await page.addStyleTag({ content: '*, *::before, *::after { pointer-events: auto !important; }' });
  const list = await page.evaluate(words);
  await touch.evaluate((e) => e.remove());
  const tag = await page.addStyleTag({ content: CLEAR });
  const png = (await page.screenshot()).toString('base64');
  await tag.evaluate((e) => e.remove());
  rec.words = await page.evaluate(ratios, [png, list]);
  appendFileSync(file, JSON.stringify(rec) + '\n');
}
