/* 걸음 측정: 디딘 발이 땅에서 미끄러지는 거리와 밑창이 바닥을 뚫는 프레임. node tools/gait.js */
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.goto('file://' + path.resolve(__dirname, '../src/index.html')); await p.waitForTimeout(300);
  console.log(await p.evaluate(() => { const out = [], S = 1.22, lg = .34;
    for (const [k, v] of [['walk', 1.4], ['jog', 3], ['charge', 9]]) { const st = Art.stride({}, k) * S; let slip = 0, n = 0, bad = 0, last = null;
      for (let f = 0; f < 600; f++) { const x = v * f / 60, c = Math.floor(x / st * 16) / 16, [fx, fy, on] = Art.foot(c, lg, k), w = x + fx * S, sole = fy - .018; if (sole > .0005) bad++; if (on && last && last[1] === Math.floor(x / st)) { slip = Math.max(slip, Math.abs(w - last[0])); n++; } last = on ? [last && last[1] === Math.floor(x / st) ? last[0] : w, Math.floor(x / st)] : null; }
      out.push(`${k}: 보폭 ${(st / 2).toFixed(2)}m, 빠르기 ${v}m/s, 분당 ${(v / st * 2 * 60).toFixed(0)}걸음, 디딘 발 최대 밀림 ${(slip * 100).toFixed(1)}cm, 밑창이 바닥 뚫음 ${bad}/600프레임`); } return out.join('\n'); })); await b.close(); })();
