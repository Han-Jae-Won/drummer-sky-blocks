/* 이긴 뒤 카드 고르기 → 합치기 → 길 고르기 → 다음 전투 → 지기 → 다시 → 끝 등급까지 눌러 본다 */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [w, h, name] = process.argv.slice(2), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: +w, height: +h }, hasTouch: true });
  pg.on('pageerror', e => console.log('ERR', e.message)); await pg.goto('file://' + path.resolve(__dirname, '../src/index.html')); await pg.waitForTimeout(500);
  const shot = n => pg.screenshot({ path: `shots/${name}-${n}.png` }), menu = () => pg.waitForFunction(() => __game.mode === 'menu'), kill = () => pg.evaluate(() => { __game.G.giant = false; __game.G.hurt(9999); });
  await pg.tap('.go'); await pg.waitForTimeout(4700); await pg.tap('.card .r'); console.log('탭 결과', await pg.evaluate(() => JSON.stringify(__game.G.stat)));
  await pg.click('#bPause'); await shot('pause'); await pg.click('#dv'); await shot('dev'); await pg.click('#cx'); await pg.click('.go'); await pg.waitForTimeout(300);
  await kill(); await menu(); await shot('pick'); await pg.click('.pick >> nth=0'); await shot('merge'); await pg.click('.pick >> nth=0'); await shot('road'); await pg.click('.pick >> nth=1'); await pg.waitForTimeout(400);
  console.log('2전투', await pg.evaluate(() => [__game.run.b, __game.run.hard, __game.run.deck.length, __game.mode].join()));
  await pg.evaluate(() => { __game.G.lose('top'); }); await pg.evaluate(() => 0); await pg.waitForTimeout(6000); await shot('lost'); console.log(await pg.evaluate(() => __game.mode));
  await pg.click('.go'); await kill(); await menu(); await pg.click('.pick >> nth=0'); await pg.click('.pick >> nth=0'); 
  for (let i = 0; i < 3 && await pg.evaluate(() => __game.mode) === 'menu'; i++) await pg.click('.pick >> nth=0');
  await kill(); await menu(); await shot('end'); await br.close();
})();
