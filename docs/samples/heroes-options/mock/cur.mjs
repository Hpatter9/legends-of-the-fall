import { serve, openGame, toField, playwright, chromiumPath, midSave, heroKinds } from '/home/user/legends-of-the-fall/tools/hero-field/lib.mjs';
const S='/tmp/claude-0/s/730637371981/scratchpad/hs/'; const kinds=heroKinds(); console.log(kinds.length, kinds.join(' '));
const server=serve(), port=server.address().port; const b=await playwright.chromium.launch({executablePath:chromiumPath(),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for (const n of [6,45]) { const s=midSave(); const o=[...new Set([...s.unlocked,...kinds])].slice(0,n); s.unlocked=o; s.xp=Object.fromEntries(o.map((k,i)=>[k,30*(n-i)*(n+1-i)])); s.party=o.slice(0,5);
 const {page,errors}=await openGame(b,port,{width:393,height:852,scale:2,save:s}); await toField(page); await page.waitForTimeout(2500); await page.screenshot({path:S+`cur-${n}.png`});
 if(n===6) console.log(await page.evaluate(()=>{const f=window.__game.home.tavern;return JSON.stringify({keys:Object.keys(f),proto:Object.getOwnPropertyNames(Object.getPrototypeOf(f)),root:f.root.className,html:f.root.outerHTML.slice(0,1500),parent:f.root.parentElement.id, fonts:getComputedStyle(document.querySelector('.hfHead h2')).fontFamily})})); console.log(errors); }
await b.close(); server.close();
