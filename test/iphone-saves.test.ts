// IPHONE-SAVES (docs/notes/iphone-saves.md): where the game is played and what the player is told of it (an app's own browser on an iPhone,
// storage that will not hold a write, Safari not on the home screen), and the save code: a keep copied out and loaded back in whole, and a
// bad code refused without a word written.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browsingOf, canHold, inAppName, isIOS, keepElsewhereLines, noticeFor, PROBE_KEY, STORAGE_WORDS } from '../src/storageRules';
import { applySave, CODE_HEAD, CODE_WORDS, decodeSave, encodeSave, packSave, packSummary, type SavePack } from '../src/saveCode';
import { SAVE_KEYS } from '../src/settings';

// (real user agents, as each browser sends them)
const UA = {
  safari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  instagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 334.0.4.32.98 (iPhone15,2; iOS 17_5; en_GB; en; scale=3.00; 1179x2556; 612381154)',
  facebook: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/468.0.0.43.105;FBBV/607396040;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/17.5;FBSS/3;FBID/phone;FBLC/en_GB;FBOP/5;FBRV/0]',
  messenger: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 LightSpeed [FBAN/MessengerForiOS;FBAV/459.0.0.30.110;FBBV/600000000;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/17.5;FBSS/3;FBCR/;FBID/phone;FBLC/en_GB;FBOP/5]',
  snapchat: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Snapchat/13.4.0.36 (like Safari/8618.2.12.10.4, panda)',
  tiktok: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_35.1.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/en Region/GB BytedanceWebview/d8a21c6',
  discord: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Discord/236.0',
  webView: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
  chromeIOS: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.54 Mobile/15E148 Safari/604.1',
  iPadAsMac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.71 Mobile Safari/537.36',
  androidInstagram: 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240605.024; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.6478.71 Mobile Safari/537.36 Instagram 334.0.0.42.95 Android',
};

test('an iPhone or iPad is known, an iPad that calls itself a Mac by its touch screen; a Mac and Android are not', () => {
  assert.ok(isIOS({ ua: UA.safari }));
  assert.ok(isIOS({ ua: UA.iPadAsMac, touchPoints: 5 }));
  assert.ok(!isIOS({ ua: UA.iPadAsMac, touchPoints: 0 }), 'a real Mac');
  assert.ok(!isIOS({ ua: UA.android }));
});

test('an app’s own browser on an iPhone is named by its user agent, a bare web view as "an app"; Safari and Chrome are no app', () => {
  assert.equal(inAppName({ ua: UA.instagram }), 'Instagram');
  assert.equal(inAppName({ ua: UA.facebook }), 'Facebook');
  assert.equal(inAppName({ ua: UA.messenger }), 'Messenger', 'Messenger before Facebook, whose tokens it shares');
  assert.equal(inAppName({ ua: UA.snapchat }), 'Snapchat');
  assert.equal(inAppName({ ua: UA.tiktok }), 'TikTok');
  assert.equal(inAppName({ ua: UA.discord }), 'Discord');
  assert.equal(inAppName({ ua: UA.webView }), 'an app');
  assert.equal(inAppName({ ua: UA.safari }), null);
  assert.equal(inAppName({ ua: UA.chromeIOS }), null);
});

test('where the game is played: installed first, then an iPhone app’s browser, other iPhone browsers, Safari, anywhere else', () => {
  const b = (ua: string, standalone = false, touchPoints = 5) => browsingOf({ ua, standalone, touchPoints });
  assert.equal(b(UA.safari), 'iosSafari');
  assert.equal(b(UA.iPadAsMac), 'iosSafari');
  for (const k of ['instagram', 'facebook', 'messenger', 'snapchat', 'tiktok', 'discord', 'webView'] as const) assert.equal(b(UA[k]), 'iosInApp', k);
  assert.equal(b(UA.chromeIOS), 'iosOther');
  // (a home-screen web app on an iPhone has no "Safari/" in its user agent, like a web view: opened from the home screen it is installed)
  assert.equal(b(UA.webView, true), 'installed');
  assert.equal(b(UA.safari, true), 'installed');
  assert.equal(b(UA.android), 'other');
  assert.equal(b(UA.androidInstagram), 'other', 'the card is for iPhone in-app browsers');
  assert.equal(b(UA.iPadAsMac, false, 0), 'other', 'a Mac');
});

test('what the player is told: the card in an iPhone app’s browser or when storage will not hold; the tip in Safari, once; else nothing', () => {
  assert.equal(noticeFor('iosInApp', true, false), 'keepElsewhere');
  assert.equal(noticeFor('iosInApp', true, true), 'keepElsewhere', 'every load: the danger is there each time');
  for (const b of ['iosSafari', 'iosOther', 'installed', 'other'] as const) assert.equal(noticeFor(b, false, true), 'keepElsewhere', `${b}, no storage`);
  assert.equal(noticeFor('iosSafari', true, false), 'homeScreen');
  assert.equal(noticeFor('iosSafari', true, true), null, 'the tip once');
  for (const b of ['iosOther', 'installed', 'other'] as const) assert.equal(noticeFor(b, true, false), null, b);
});

test('the card’s words: the owner’s line on an iPhone, the app named, how to leave it; storage that will not hold said so', () => {
  const ig = keepElsewhereLines({ ua: UA.instagram, standalone: false }, true);
  assert.equal(ig[0], 'Your progress may not be kept here. Open this page in Safari and tap Share → Add to Home Screen to keep your keep.');
  assert.match(ig.join(' '), /inside Instagram’s own browser/);
  assert.ok(ig.includes(STORAGE_WORDS.keepElsewhere.howTo));
  const priv = keepElsewhereLines({ ua: UA.safari, standalone: false }, false);
  assert.deepEqual(priv, [STORAGE_WORDS.keepElsewhere.ios, STORAGE_WORDS.keepElsewhere.noStore]);
  const android = keepElsewhereLines({ ua: UA.android, standalone: false }, false);
  assert.equal(android[0], STORAGE_WORDS.keepElsewhere.other);
});

/** A storage in memory, which can be told to refuse writes or to lose them. */
function memStore(mode: 'ok' | 'throw' | 'forget' = 'ok') {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => {
      if (mode === 'throw') throw Object.assign(new Error('refused'), { name: 'SecurityError' });
      if (mode !== 'forget') m.set(k, v);
    },
    removeItem: (k: string) => void m.delete(k),
  };
}

test('a storage that holds a write is told from one that throws or forgets it, and the test write is taken away', () => {
  const ok = memStore();
  assert.ok(canHold(ok, 'x'));
  assert.ok(!ok.m.has(PROBE_KEY));
  assert.ok(!canHold(memStore('throw')));
  assert.ok(!canHold(memStore('forget')));
});

const META = JSON.stringify({ seed: 77, crowns: 4321, unlocked: ['knight', 'cleric', 'archer'], bestStage: 14, note: 'é “quoted” ☆' });
const filled = () => {
  const s = memStore();
  s.setItem('legends.meta', META);
  s.setItem('legends.run', JSON.stringify({ stage: 9, roster: [1, 2, 3] }));
  s.setItem('legends.tips', '["a","b"]');
  s.setItem('legends.settings', '{"music":0.2}');
  return s;
};

test('the save code carries the whole keep there and back, deflated and plain, and the ruler with it', async () => {
  for (const plain of [false, true]) {
    const from = filled();
    const code = await encodeSave(packSave(from, SAVE_KEYS, 'frost_witch'), plain);
    assert.ok(code.startsWith(CODE_HEAD + (plain ? '0' : '1')), code.slice(0, 6));
    assert.match(code, /^[A-Za-z0-9+/=]+$/, 'one line of base64 (with its head), safe to paste anywhere');
    // (a code pasted from a message, wrapped and spaced, reads the same)
    const wrapped = code.replace(/(.{40})/g, '$1\n ');
    const r = await decodeSave(wrapped);
    assert.ok('pack' in r, JSON.stringify(r));
    const pack = (r as { pack: SavePack }).pack;
    assert.equal(pack.ruler, 'frost_witch');
    assert.ok(!('legends.settings' in pack.keys), 'the device’s own settings stay on the device');
    // (loaded into another browser that has a keep of its own and an old run: the keep is the code's, the old keys not in the code gone)
    const to = memStore();
    to.setItem('legends.meta', JSON.stringify({ seed: 1, crowns: 5, unlocked: [] }));
    to.setItem('legends.calamity', '{"wave":3}');
    to.setItem('legends.settings', '{"music":1}');
    assert.ok(applySave(to, SAVE_KEYS, pack));
    for (const k of SAVE_KEYS) assert.equal(to.getItem(k), from.getItem(k), k);
    assert.equal(to.getItem('legends.calamity'), null);
    assert.equal(to.getItem('legends.settings'), '{"music":1}', 'settings untouched');
  }
});

test('the deflated code is much shorter than the save it holds', async () => {
  const s = memStore();
  s.setItem('legends.meta', JSON.stringify({ seed: 1, crowns: 1, unlocked: Array.from({ length: 60 }, (_, i) => `hero${i}`), xp: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`hero${i}`, i * 1000])) }));
  const plain = await encodeSave(packSave(s, SAVE_KEYS), true);
  const packed = await encodeSave(packSave(s, SAVE_KEYS), false);
  assert.ok(packed.length < plain.length / 2, `${packed.length} against ${plain.length}`);
});

test('a bad code is refused with its reason, and nothing of the save here is touched', async () => {
  const good = await encodeSave(packSave(filled(), SAVE_KEYS));
  const noKeep = await encodeSave({ v: 1, keys: { 'legends.tips': '[]' } }, false);
  const notMeta = await encodeSave({ v: 1, keys: { 'legends.meta': '{"crowns":"lots"}' } }, true);
  const cases: [string, string][] = [
    ['', 'empty'],
    ['   \n ', 'empty'],
    ['hello there', 'notCode'],
    ['LOTK9abcd', 'notCode'],
    ['LOTK1!!!not base64!!!', 'broken'],
    [good.slice(0, Math.floor(good.length * 0.6)), 'broken'],
    [good.slice(0, -8) + 'AAAAAAAA', 'broken'],
    [`LOTK0${Buffer.from('{"v":2,"keys":{}}').toString('base64')}`, 'broken'],
    [`LOTK0${Buffer.from('not json').toString('base64')}`, 'broken'],
    [noKeep, 'noSave'],
    [notMeta, 'noSave'],
  ];
  for (const [code, why] of cases) {
    const here = filled();
    const before = new Map(here.m);
    // (the page's way: the code read and checked in full; only a code that reads goes on to the confirmation and the write)
    const r = await decodeSave(code);
    assert.deepEqual(r, { trouble: why }, JSON.stringify(code.slice(0, 30)));
    const read = r as Awaited<ReturnType<typeof decodeSave>>;
    if ('pack' in read) applySave(here, SAVE_KEYS, read.pack);
    assert.deepEqual(here.m, before, 'the save here is as it was');
    assert.ok(CODE_WORDS.trouble[why as keyof typeof CODE_WORDS.trouble]);
  }
});

test('a storage that refuses the write mid-load is put back as it was, and the load says it failed', () => {
  const here = filled();
  const before = new Map(here.m);
  let writes = 0;
  const flaky = {
    getItem: here.getItem,
    removeItem: here.removeItem,
    setItem: (k: string, v: string) => {
      if (++writes === 2) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
      here.setItem(k, v);
    },
  };
  const pack: SavePack = { v: 1, keys: { 'legends.meta': META.replace('4321', '9'), 'legends.tips': '[]', 'legends.muster': '{}' } };
  assert.ok(!applySave(flaky, SAVE_KEYS, pack));
  assert.deepEqual(here.m, before);
});

test('the confirmation says what the code holds', () => {
  assert.equal(packSummary({ v: 1, keys: { 'legends.meta': META } }), '3 heroes, 4,321 crowns, furthest wave 14');
  assert.match(CODE_WORDS.confirm('3 heroes'), /replaces everything saved here/);
});
