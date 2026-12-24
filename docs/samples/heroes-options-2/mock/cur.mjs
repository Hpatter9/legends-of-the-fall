// The page as it stands (0.815.0's own build), for its top bar and tabs, and one hero's own page to match its words.
import { serve, openGame, toField, playwright, chromiumPath, midSave } from '../../../../tools/hero-field/lib.mjs';
const S = process.env.WORK + '/';
const server = serve('/home/user/lotf-look/out/web'), port = server.address().port;
const b = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const s = midSave(); s.unlocked = s.unlocked.slice(0, 14); s.xp = Object.fromEntries(Object.entries(s.xp).filter(([k]) => s.unlocked.includes(k)));
const { page, errors } = await openGame(b, port, { width: 393, height: 852, scale: 2, save: s }); await toField(page); await page.waitForTimeout(3000);
await page.screenshot({ path: S + 'cur.png' });
await page.mouse.click(196, 560); await page.waitForTimeout(2500); await page.screenshot({ path: S + 'cur2.png' });
console.log(errors); await b.close(); server.close();
