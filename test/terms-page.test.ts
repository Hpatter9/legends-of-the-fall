// TERMS-PAGE (docs/notes/terms-page.md): the terms of service the Play listing points to are built into the site beside the privacy
// policy, link to it, say what the owner asked, and are linked from Settings, About.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PRIVACY_URL, TERMS_URL } from '../src/storeLinks';

const page = readFileSync('docs/store/terms.html', 'utf8');
const text = page.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the terms are copied into the site as terms.html, at the address the game and the notes give', () => {
  assert.ok(existsSync('docs/store/terms.html'));
  assert.equal(TERMS_URL, 'https://hpatter9.github.io/legends-of-the-fall/terms.html');
  assert.equal(new URL('terms.html', PRIVACY_URL).href, TERMS_URL, 'beside the privacy policy');
  assert.match(readFileSync('build.mjs', 'utf8'), /copyFileSync\('docs\/store\/terms\.html', `\$\{out\}\/terms\.html`\)/);
  assert.ok(readFileSync('docs/notes/store-readiness.md', 'utf8').includes(TERMS_URL));
});

test('the terms link the privacy policy, are dated, and keep the privacy policy\u2019s contact', () => {
  assert.match(page, /<a href="privacy\.html">/);
  assert.match(text, /last updated \d{1,2} [A-Z][a-z]+ \d{4}/);
  const mail = /mailto:([^"]+)"/.exec(readFileSync('docs/store/privacy-policy.html', 'utf8'))?.[1];
  assert.ok(mail && page.includes(`mailto:${mail}`));
  assert.match(page, /<meta name="viewport"/);
});

test('the terms say what the owner asked: free to play, purchases a licence with no cash value, refunds by the store and the law', () => {
  for (const words of [/free to play/i, /licence/, /no cash value/, /cannot be traded, sold/, /refund policy and your statutory rights/, /saved on your device/, /restored/, /cheating tools/, /as far as the law allows/i, /new date/])
    assert.match(text, words);
  // (no governing country or court named, and nothing that waives a consumer's rights)
  assert.doesNotMatch(text, /governed by|jurisdiction|courts of|waive/i);
});

test('Settings, About links the terms beside the privacy policy', () => {
  const s = readFileSync('src/settings.ts', 'utf8');
  assert.match(s, /Terms of Service/);
  assert.match(s, /TERMS_URL/);
});
