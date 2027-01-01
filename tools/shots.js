/* 실제 화면을 봇이 눌러 보며 찍는다: node tools/shots.js 너비 높이 이름 [전투] [초 목록] */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [w, h, name, b = '-', times = '0,3,7'] = process.argv.slice(2);
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, ignoreHTTPSErrors: false });
  pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
  await pg.addInitScript({ path: path.resolve(__dirname, 'dev.js') }); await pg.addInitScript(l => localStorage.setItem('bk-lang', JSON.stringify(l)), process.env.EN ? 'en' : 'ko'); await pg.goto('file://' + path.resolve(__dirname, '../src/index.html')); await pg.waitForTimeout(900);
  if (b[0] === 'h') { await pg.click('#hp'); await pg.click(`.tab >> nth=${b[1]}`); await pg.waitForTimeout(250); await pg.screenshot({ path: `shots/${name}.png` }); console.log(name, await pg.evaluate(() => { const o = document.getElementById('ov'); return o.scrollHeight - o.clientHeight + ' ' + Math.round(o.firstElementChild.getBoundingClientRect().top); })); return br.close(); }
  if (b === '-') { await pg.screenshot({ path: `shots/${name}.png` }); return br.close(); }
  await pg.evaluate(b => {
    if (b === 0) document.querySelector('.go').click(); else __game.begin(b, { deck: Core.startDeck().concat([{ id: 'horse', lv: 1 }, { id: 'zhang', lv: 1 }, { id: 'bow', lv: 2 }, { id: 'wood', lv: 1 }]) });
    let lastK = 0, n = -1, goal; const hit = (i, d) => { const c = document.getElementById('hand').children[i].querySelector(i ? '.tap' : d < 0 ? '.l' : '.r'); c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); };
    (function tick() { const g = __game, G = g.G; requestAnimationFrame(tick); if (g.mode !== 'play' || !G || G.over) return; const k = Math.round(g.gt / g.T); if (k < 1 || k === lastK || g.gt < k * g.T - .03) return; lastK = k;
      if (G.show) { const w = G.show; if (w.i >= 0) hit(w.k === 'solo' ? w.i % 3 : w.seq[w.i], 1); return; }
      if (G.count !== n) { n = G.count; goal = G.plan(); } const a = G.advise(goal); if (a) hit(a.slot, a.dir); else if (G.hand[2].id !== 'zhang' && G.ghost().y - G.p.y > 1) hit(2, 0); else document.getElementById('bDrop').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); })();
  }, +b);
  const ev = process.argv[7]; if (ev) { await pg.waitForFunction(() => __game.gt > __game.T * 3); await pg.evaluate(e => { const G = __game.G; G.giant = false; e.split(',').forEach(k => k === 'relics' ? __game.run.relics.push('stick', 'pot', 'bell') : G.open(k)); }, ev); }
  let prev = 0; for (const t of times.split(',').map(Number)) { await pg.waitForTimeout((t - prev) * 1000); prev = t; await pg.screenshot({ path: `shots/${name}-${t}.png` }); }
  console.log(name, await pg.evaluate(() => { const f = __game.fps, w = f.map(x => x[1]).sort((a, b) => a - b); return { mode: __game.mode, over: __game.G.over, lines: __game.G.stat, ehp: __game.G.ehp, fps: (f.length / f.reduce((a, x) => a + x[0], 0)).toFixed(0), draw95: w[w.length * .95 | 0].toFixed(2), scroll: document.documentElement.scrollHeight > innerHeight }; }));
  await br.close();
})();
