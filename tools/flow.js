/* 처음부터 끝 등급까지: 전투를 강제로 끝내며 모든 고르기 화면, 진 화면, 방패·빨라짐·살려 주기를 눌러 본다 */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [w, h, name] = process.argv.slice(2), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: +w, height: +h } });
  pg.on('pageerror', e => console.log('ERR', e.message)); await pg.addInitScript({ path: path.resolve(__dirname, 'dev.js') }); await pg.addInitScript(l => localStorage.setItem('bk-lang', JSON.stringify(l)), process.env.EN ? 'en' : 'ko'); await pg.goto('file://' + path.resolve(__dirname, '../src/index.html')); await pg.waitForTimeout(400);
  const shot = n => pg.screenshot({ path: `shots/${name}-${n}.png` }), menu = () => pg.waitForFunction(() => __game.mode === 'menu');
  await pg.click('#hp'); for (const i of [1, 2, 0]) await pg.locator('.tab').nth(i).click(); await pg.click('.go'); await pg.click('.go');
  for (let b = 0; b < 10; b++) {
    await pg.waitForFunction(b => __game.mode === 'play' && __game.run.b === b && __game.gt > 0, b);
    if (b === 1) { await pg.evaluate(() => { const G = __game.G; G.saves = 0; G.roof(); }); await menu(); await shot('lost'); await pg.click('.go'); await pg.waitForFunction(() => __game.mode === 'play' && __game.gt > 0); await pg.evaluate(() => __game.G.roof()); await pg.waitForTimeout(300); await shot('saved'); }
    if (b === 2) { await pg.click('#bPause'); await shot('pause'); await pg.click('#tp'); await pg.click('#tp'); await pg.fill('#vM', '0.5'); await pg.click('#hp'); await pg.click('.go'); await pg.click('.go'); }
    if (b === 9) { const T0 = await pg.evaluate(() => { const G = __game.G, t = __game.T; G.armor = false; G.hurt(1400); return t; }); await pg.waitForTimeout(900); console.log('빨라짐', T0.toFixed(3), '→', await pg.evaluate(() => __game.T.toFixed(3) + ' 방패 ' + __game.G.armor)); await shot('armor'); }
    await pg.evaluate(() => { const G = __game.G; G.giant = false; for (let i = 0; i < 4 && !G.over; i++) { G.armor = false; G.hurt(99999); } }); await menu();
    for (let i = 0; i < 9 && await pg.evaluate(() => __game.mode) === 'menu' && b < 9; i++) { const n = await pg.locator('button.pick').count(), over = await pg.evaluate(() => { const o = document.getElementById('ov'), r = [...o.children].map(e => e.getBoundingClientRect()); return Math.max(0, innerHeight * -1 + Math.max(...r.map(q => q.bottom)), -Math.min(...r.map(q => q.top))) | 0; }); if (over > 1) console.log('넘침', b, i, over); if (b > 0 && b < 7) await shot('m' + b + i); n ? await pg.locator('button.pick').nth(b === 4 || b === 6 ? 0 : b % 2 ? n - 1 : 0).click() : await pg.click('.go'); }
  }
  await shot('end'); await pg.click('.go'); await shot('ally'); await pg.locator('.pick').first().click(); await pg.waitForTimeout(200);
  console.log('못 옮긴 글', await pg.evaluate(() => [...Lang.miss]), '끝까지 감, 다시 시작 카드', await pg.evaluate(() => __game.run.deck.length + ' ' + __game.mode), '스크롤', await pg.evaluate(() => document.documentElement.scrollHeight > innerHeight)); await br.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
