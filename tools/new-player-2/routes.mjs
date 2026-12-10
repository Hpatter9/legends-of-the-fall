// NEW-PLAYER-REVIEW 2: the routes walked, each from the camp by taps.
const tab = (name) => `.hmTab:has-text("${name}")`;
export const ROUTES = {
  async home({ shot }) { await shot('00-camp'); },
  async camp({ tap, tapAt, shot, gotIt, page }) {
    await tap('#hmQuest', { wait: 1800 }); await shot('c-quest'); await gotIt(); await shot('c-quest2'); await page.goBack().catch(() => {});
  },
  async camp2({ tap, tapAt, shot, gotIt }) {
    await tap('.cpPlate', { wait: 1800 }); await shot('c-plate'); await gotIt();
  },
  async camp3({ tap, tapAt, shot, gotIt }) {
    await tap('#hmDaily', { wait: 1800 }); await shot('c-daily'); await gotIt(); await shot('c-daily2');
  },
  async camp4({ tap, shot, gotIt }) {
    await tap('#hmTrial', { wait: 1800 }); await shot('c-trial'); await gotIt(); await shot('c-trial2');
  },
  async camp5({ tap, tapAt, shot, gotIt }) {
    await tapAt(195, 500, 1800); await shot('c-hero'); await gotIt();
    await tap('#hmTrophy', { wait: 1800 }); await shot('c-trophy');
  },
  async camp6({ tap, tapAt, shot, gotIt }) {
    await tapAt(40, 470, 1800); await shot('c-stash'); await gotIt();
  },
  async war({ tap, tapAt, shot, gotIt }) {
    await tap('#hmBattle', { wait: 2500 }); await gotIt(); await tapAt(170, 330, 2000); await shot('w-army'); await gotIt(); await shot('w-army2');
  },

  async tiers({ tap, tapAt, shot, gotIt, tapText }) {
    await tap('#hmBattle', { wait: 2500 }); await gotIt(); await tapAt(170, 330, 2000); await gotIt();
    await tapText('Tiers & rewards', { wait: 1200 }); await shot('w-tiers');
    await tapText('Prepare Battle', { wait: 2500 }); await shot('w-prepare'); await gotIt(); await shot('w-prepare2');
  },
  async trophy({ tap, shot, gotIt }) { await tap('#hmTrophy', { wait: 1800 }); await shot('c-achieve'); await gotIt(); await shot('c-achieve2'); },
  async king({ tap, shot, gotIt }) { await tap('#hmKing', { wait: 1800 }); await shot('c-king'); await gotIt(); },
  async castle({ tap, tapText, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 2500 }); await gotIt();
    await tapText('Shop', { exact: true, wait: 1800 }); await shot('k-shop'); await gotIt(); await shot('k-shop2');
  },
  async codex({ tap, tapText, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 2500 }); await gotIt();
    await tapText('Codex', { exact: true, wait: 1800 }); await shot('k-codex'); await gotIt(); await shot('k-codex2');
  },
  async ktrophies({ tap, tapText, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 2500 }); await gotIt();
    await tapText('Trophies', { exact: true, wait: 1800 }); await shot('k-trophies'); await gotIt();
  },
  async hall({ tap, tapText, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 2500 }); await gotIt();
    await tapText('Hall of Heroes', { wait: 2200 }); await shot('k-hall'); await gotIt(); await shot('k-hall2');
  },
  async plot({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 2500 }); await gotIt();
    await tapAt(80, 427, 1800); await shot('k-plot'); await gotIt();
  },
  async recruit({ tap, tapText, shot, gotIt }) {
    await tap(tab('Recruit'), { wait: 1800 }); await gotIt();
    await tap('.hlOddsBtn', { wait: 1500 }); await shot('r-odds');
  },
  async recruit2({ tap, shot, gotIt }) {
    await tap(tab('Recruit'), { wait: 1800 }); await gotIt();
    await tap('.hlGallery', { wait: 1500 }); await shot('r-pacts'); await gotIt();
  },
  async recruit3({ tap, shot, gotIt }) {
    await tap(tab('Recruit'), { wait: 1800 }); await gotIt();
    await tap('.hlChain', { wait: 2500 }); await shot('r-summoner'); await gotIt();
  },
  async recruit4({ tap, shot, gotIt }) {
    await tap(tab('Recruit'), { wait: 1800 }); await gotIt();
    await tap('.hlShop', { wait: 1800 }); await shot('r-shop'); await gotIt();
  },
  async recruit5({ tap, tapText, shot, gotIt }) {
    await tap(tab('Recruit'), { wait: 1800 }); await gotIt();
    await tapText('View heroes', { wait: 1800 }); await shot('r-collection'); await gotIt();
  },
  async recruit6({ tap, tapText, shot, gotIt }) {
    await tap(tab('Recruit'), { wait: 1800 }); await gotIt();
    await tapText('Use 1 stone', { wait: 6000 }); await shot('r-pull'); await gotIt();
  },

  async settings({ tap, page, shot, gotIt }) {
    await tap('#hmGear', { wait: 1500 }); await shot('s-top');
    const ids = await page.$$eval('#settingsBody .setMenu', (b) => b.map((x) => x.dataset.page));
    for (const id of ids) {
      await tap(`#settingsBody .setMenu[data-page="${id}"]`, { wait: 1500 }); await gotIt(); await shot(`s-${id}`);
      if (id === 'updates' || id === 'credits' || id === 'tutorials' || id === 'about') { await page.mouse.wheel(0, 0); }
      const back = page.locator('#settingsBody .setBack, .omBack, #settingsClose').filter({ visible: true }).first();
      if (await back.count()) { const b = await back.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(900); }
      if (!(await page.locator('#settings').isVisible())) await tap('#hmGear', { wait: 1200 });
    }
  },

  async bld0({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(197, 362, 2200); await shot('k-bld0'); await gotIt(); await shot('k-bld0b');
  },
  async bld1({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(197, 428, 2200); await shot('k-bld1'); await gotIt(); await shot('k-bld1b');
  },
  async bld2({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(128, 470, 2200); await shot('k-bld2'); await gotIt(); await shot('k-bld2b');
  },
  async bld3({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(264, 470, 2200); await shot('k-bld3'); await gotIt(); await shot('k-bld3b');
  },
  async bld4({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(285, 505, 2200); await shot('k-bld4'); await gotIt(); await shot('k-bld4b');
  },
  async bld5({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(128, 555, 2200); await shot('k-bld5'); await gotIt(); await shot('k-bld5b');
  },
  async bld6({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(264, 555, 2200); await shot('k-bld6'); await gotIt(); await shot('k-bld6b');
  },
  async bld7({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(310, 590, 2200); await shot('k-bld7'); await gotIt(); await shot('k-bld7b');
  },
  async bld8({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(197, 330, 2200); await shot('k-bld8'); await gotIt(); await shot('k-bld8b');
  },
  async prepare({ tap, tapAt, shot, gotIt, tapText }) {
    await tap('#hmBattle', { wait: 2500 }); await gotIt(); await tapAt(170, 330, 2000); await gotIt();
    await tapText('Prepare Battle', { wait: 3000 }); await shot('w-prepare'); await gotIt(); await shot('w-prepare2');
  },
  async bonds({ tap, shot, gotIt }) {
    await tap('.cpPlate', { wait: 2000 }); await gotIt(); await tap('#ptBonds', { wait: 1500 }); await shot('p-bonds'); await gotIt();
  },
  async hero({ tap, tapAt, shot, gotIt, tapText, page }) {
    await tap(tab('Heroes'), { wait: 3000 }); await gotIt(); await shot('h-field');
    await tapAt(44, 545, 2200); await shot('h-sheet'); await gotIt();
    await tapText('Progression', { exact: true, wait: 1500 }); await shot('h-prog'); await gotIt();
    await page.mouse.move(196, 500); await page.mouse.wheel(0, 600); await page.waitForTimeout(800); await shot('h-prog2');
    await tapText('Skills', { exact: true, wait: 1500 }); await shot('h-skills'); await gotIt();
    await tapText('Overview', { exact: true, wait: 1500 }); await page.mouse.wheel(0, 700); await page.waitForTimeout(800); await shot('h-over2');
  },
  async talents({ tap, tapAt, shot, gotIt, page }) {
    await tap(tab('Heroes'), { wait: 3000 }); await gotIt();
    await tapAt(68, 518, 2200); await shot('h-chevron'); await gotIt(); await shot('h-chevron2');
  },
  async statue({ tap, tapAt, shot, gotIt }) {
    await tap(tab('Heroes'), { wait: 3000 }); await gotIt(); await tapAt(196, 380, 2000); await shot('h-statue'); await gotIt();
  },
  async ledger({ tap, shot, gotIt, page, tapText }) {
    await tap('#hmQuest', { wait: 1800 }); await gotIt();
    const back = page.locator('.omBack').filter({ visible: true }).first(); const b = await back.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(1500);
    await shot('q-board'); await gotIt(); await shot('q-board2');
    await tapText('Ledger', { wait: 1500 }); await shot('q-ledger');
  },
  async warquest({ tap, tapAt, shot, gotIt }) {
    await tap('#hmBattle', { wait: 2500 }); await gotIt(); await shot('w-table');
  },

  async dealer({ tap, tapText, shot, gotIt, page }) {
    await tap(tab('Castle'), { wait: 2500 }); await gotIt(); await shot('k-shopmark');
    await tapText('Shop', { exact: true, wait: 1800 }); await gotIt(); await shot('d-stall');
    await page.mouse.move(196, 600); await page.mouse.wheel(0, 900); await page.waitForTimeout(800); await shot('d-stall2');
    await tap('.hsTab:has-text("Relics")', { wait: 1500 }); await shot('d-relics');
    await tap('.hsTab:has-text("Tomes")', { wait: 1500 }); await shot('d-tomes');
  },
  async codextabs({ tap, tapText, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 2500 }); await gotIt(); await tapText('Codex', { exact: true, wait: 1800 }); await gotIt();
    for (const t of ['Heroes', 'Last Oaths', 'Scenes', 'Terrain', 'Legends']) { await tap(`.cxTab:has-text("${t}")`, { wait: 1200 }); await shot(`x-${t.replace(' ', '')}`); }
  },
  async credits({ tap, shot, gotIt, page }) {
    await tap('#hmGear', { wait: 1500 }); await page.mouse.move(196, 600); await page.mouse.wheel(0, 900); await page.waitForTimeout(600); await shot('s-top2');
    await tap('#settingsBody .setMenu[data-page="credits"]', { wait: 1800 }); await shot('s-credits'); 
    await tap('#settingsBody .setMenu[data-page="tutorials"]', { wait: 1800 }).catch(() => {});
  },
  async reliquary({ tap, tapAt, shot, gotIt, tapText }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(128, 555, 2200); await gotIt();
    await tapText('Open the Reliquary', { wait: 2000 }); await shot('k-reliquary'); await gotIt(); await shot('k-reliquary2');
  },
  async altar({ tap, tapText, shot, gotIt }) {
    await tap(tab('Recruit'), { wait: 1800 }); await gotIt(); await tapText('View heroes', { wait: 1800 }); await gotIt();
    await tap('#relicAltarBtn', { wait: 1800 }); await shot('r-altar'); await gotIt(); await shot('r-altar2');
  },
  async rankup({ tap, tapAt, shot, gotIt, tapText }) {
    await tap(tab('Heroes'), { wait: 3000 }); await gotIt(); await tapAt(44, 545, 2200); await gotIt();
    await tapText('Next upgrade', { wait: 2000 }); await shot('h-next'); await gotIt();
  },
  async kingpan({ tap, shot, gotIt, page }) {
    await tap(tab('Spells'), { wait: 1800 }); await gotIt();
    await page.touchscreen.tap(300, 380); await page.waitForTimeout(1200); await shot('sp-node'); await gotIt();
    const b = await page.locator('.kgTree, .kgNodes, .kgBoard').first().boundingBox().catch(() => null);
    await page.mouse.move(250, 430); await page.mouse.down(); await page.mouse.move(60, 430, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(800); await shot('sp-pan');
  },
  async dailyfight({ tap, tapText, shot, gotIt, page }) {
    await tap('#hmDaily', { wait: 1800 }); await gotIt();
    await tap('button.primary:has-text("Fight!")', { wait: 4000 }); await gotIt(); await shot('c-dailydeploy'); await gotIt();
  },
  async warpan({ tap, shot, gotIt, page }) {
    await tap('#hmBattle', { wait: 2500 }); await gotIt();
    await page.touchscreen.tap(200, 600); await page.waitForTimeout(2000); await shot('w-keep'); await gotIt();
  },
  async warpan2({ tap, shot, gotIt, page }) {
    await tap('#hmBattle', { wait: 2500 }); await gotIt();
    for (let i = 0; i < 2; i++) { await page.mouse.move(200, 650); await page.mouse.down(); await page.mouse.move(200, 250, { steps: 10 }); await page.mouse.up(); await page.waitForTimeout(500); }
    await shot('w-tablepan');
  },

  async gloaming({ tap, tapText, shot, gotIt }) {
    await tap(tab('Castle'), { wait: 2500 }); await gotIt(); await tapText('Shop', { exact: true, wait: 1800 }); await gotIt();
    await tap('.hsTab:has-text("Gloaming")', { wait: 1500 }); await shot('d-gloaming'); await gotIt();
  },
  async hallmore({ tap, tapAt, shot, gotIt, page }) {
    await tap(tab('Castle'), { wait: 3000 }); await gotIt(); await tapAt(285, 505, 2200); await gotIt();
    await page.mouse.move(196, 600); await page.mouse.wheel(0, 900); await page.waitForTimeout(800); await shot('k-hall3');
  },
};
