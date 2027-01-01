/* 움직임 효과: 파편, 불꽃, 고리, 휘두른 자국, 잔상. 좌표는 모두 화면 px. 많아지면 오래된 것부터 지운다 */
(function () {
  'use strict';
  const MAX = 340, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, R = (a, b) => a + Math.random() * (b - a), TAU = 6.283;
  let P = [], q = 1;
  const put = o => { o.a = 0; P.push(o); if (P.length > MAX) P.shift(); }, many = n => calm ? 0 : Math.max(1, Math.round(n * q));
  const F = {
    get n() { return P.length; }, set quality(v) { q = v; }, clear() { P = []; },
    // 네모 파편: 튀었다가 무게로 떨어진다
    shards(x, y, n, c, o = {}) { for (let i = many(n); i--;) { const a = R(o.a0 ?? 0, o.a1 ?? TAU), v = R(.35, 1) * (o.v || 260); put({ k: 0, x: x + R(-1, 1) * (o.sx || 0), y: y + R(-1, 1) * (o.sy || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), r: R(0, 6), vr: R(-12, 12), s: R(.5, 1) * (o.s || 9), c: Array.isArray(c) ? c[i % c.length] : c, d: R(.6, 1) * (o.d || .7), g: o.g ?? 900, f: o.f || 0 }); } },
    // 불꽃 줄기: 빠르게 뻗고 짧게 사라진다
    sparks(x, y, n, c, o = {}) { for (let i = many(n); i--;) { const a = R(o.a0 ?? 0, o.a1 ?? TAU), v = R(.3, 1) * (o.v || 420); put({ k: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, w: o.w || 3, d: R(.5, 1) * (o.d || .35), g: o.g || 200, l: o.l || .05 }); } },
    ring(x, y, r0, r1, c, d = .4, w = 6, flat = 1, wait = 0) { put({ k: 2, x, y, r0, r1, c, d, w, flat, a: 0, wait }); P[P.length - 1].a = -wait; },
    slash(x, y, r, a0, a1, c, d = .28, w = .34, flip = 1) { put({ k: 3, x, y, r, a0, a1, c, d, w, flip }); },
    // 블록이 지나간 자리: 칸 목록을 잔상으로 남긴다
    trail(cells, s, c, d = .26, dx = 0, dy = 0) { if (!calm) put({ k: 4, cells, s, c, d, dx, dy }); },
    // 한 점으로 모이는 기운
    gather(x, y, r, n, c, d = .4) { for (let i = many(n); i--;) { const a = R(0, TAU), q = r * R(.7, 1.2); put({ k: 5, x, y, a0: a, r: q, c, d: d * R(.7, 1), w: R(2, 4) }); } },
    // 카드에서 날아가는 그림
    fly(im, x0, y0, x1, y1, s, c, d, end) { put({ k: 6, im, x0, y0, x1, y1, s, c, d: calm ? .01 : d, end }); },
    beam(x, y0, y1, w, c, d = .22) { put({ k: 7, x, y0, y1, w, c, d }); },
    crack(x, y, r, c, d = 1.4) { const L = []; for (let i = 0; i < 7; i++) { const a = -.15 + i * .55 + R(-.1, .1), p = [[0, 0]]; for (let j = 1; j < 4; j++) p.push([Math.cos(a) * r * j / 3 * R(.8, 1.1) + R(-3, 3), Math.sin(a) * r * .22 * j / 3 + R(-1, 1)]); L.push(p); } put({ k: 8, x, y, L, c, d }); },
    step(dt) { let e = []; for (const p of P) { p.a += dt; if (p.a < 0) continue; if (p.k < 2) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; if (p.k === 0) { p.r += p.vr * dt; if (p.f) { p.vx *= 1 - 1.6 * dt; p.vy = Math.min(p.vy, p.f); p.x += Math.sin(p.a * 5 + p.s) * p.f * .6 * dt; } } } if (p.a >= p.d && p.end) e.push(p.end); } P = P.filter(p => p.a < p.d); e.forEach(f => f()); },
    draw(g) {
      if (!P.length) return; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      for (const p of P) {
        if (p.a < 0) continue; const a = Math.min(1, p.a / p.d), o = 1 - (1 - a) ** 3;
        if (p.k === 0) { const c = Math.cos(p.r) * p.s * .6, s = Math.sin(p.r) * p.s * .6, w = p.f ? Math.cos(p.r * 1.7) : 1; g.globalAlpha = Math.min(1, 2.4 - a * 2.4); g.fillStyle = p.c; g.beginPath(); g.moveTo(p.x + c, p.y + s); g.lineTo(p.x - s * w, p.y + c * w); g.lineTo(p.x - c, p.y - s); g.lineTo(p.x + s * w, p.y - c * w); g.fill(); }
        else if (p.k === 1) { g.globalAlpha = 1 - a * a; g.strokeStyle = p.c; g.lineWidth = p.w * (1 - a * .7); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * p.l, p.y - p.vy * p.l); g.stroke(); }
        else if (p.k === 2) { g.globalAlpha = (1 - a) * .95; g.strokeStyle = p.c; g.lineWidth = Math.max(.5, p.w * (1 - a)); const r = p.r0 + (p.r1 - p.r0) * o; g.beginPath(); g.ellipse(p.x, p.y, r, r * p.flat, 0, 0, 7); g.stroke(); }
        else if (p.k === 3) { const t = Math.min(1, a * 2.6), h = p.a0 + (p.a1 - p.a0) * t, b = p.a0 + (p.a1 - p.a0) * Math.max(0, a * 1.5 - .5); g.save(); g.translate(p.x, p.y); g.scale(p.flip, 1); g.globalAlpha = 1 - a * a; for (const [c, k] of [[p.c, 1], ['#ffffff', .45]]) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, p.r, b, h, h < b); const n = 10; for (let i = 0; i <= n; i++) { const u = h + (b - h) * i / n, th = p.r * (1 - p.w * k * Math.sin(Math.PI * i / n)); g.lineTo(Math.cos(u) * th, Math.sin(u) * th); } g.fill(); } g.restore(); }
        else if (p.k === 4) { g.globalAlpha = (1 - a) * .5; g.fillStyle = p.c; for (const [x, y] of p.cells) { const s = p.s * (1 - a * .25); g.beginPath(); g.roundRect(x + (p.s - s) / 2 + p.dx * o, y + (p.s - s) / 2 + p.dy * o, s, s, 4); g.fill(); } }
        else if (p.k === 5) { const r = p.r * (1 - a * a), r2 = Math.min(p.r, r + p.r * .22); g.globalAlpha = Math.min(1, a * 3); g.strokeStyle = p.c; g.lineWidth = p.w; g.beginPath(); g.moveTo(p.x + Math.cos(p.a0) * r, p.y + Math.sin(p.a0) * r); g.lineTo(p.x + Math.cos(p.a0) * r2, p.y + Math.sin(p.a0) * r2); g.stroke(); }
        else if (p.k === 6) { const u = a * a * (3 - 2 * a), at = v => [p.x0 + (p.x1 - p.x0) * v, p.y0 + (p.y1 - p.y0) * v - Math.sin(v * Math.PI) * 46]; g.strokeStyle = p.c; for (let i = 1; i < 6; i++) { const [x, y] = at(Math.max(0, u - i * .05)), [X, Y] = at(Math.max(0, u - i * .05 + .05)); g.globalAlpha = .55 - i * .09; g.lineWidth = p.s * (.42 - i * .06); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); } const [x, y] = at(u), s = p.s * (1.15 - .35 * u); g.globalAlpha = 1; if (p.im.complete !== false && (p.im.naturalWidth || p.im.width)) g.drawImage(p.im, x - s / 2, y - s / 2, s, s); }
        else if (p.k === 7) { g.globalAlpha = (1 - a) * .75; const w = p.w * (1 - a * .7), G = g.createLinearGradient(0, p.y0, 0, p.y1); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(1, p.c); g.fillStyle = G; g.fillRect(p.x - w / 2, p.y0, w, p.y1 - p.y0); }
        else if (p.k === 8) { g.globalAlpha = Math.min(1, 2 - a * 2) * .8; g.strokeStyle = p.c; const t = Math.min(1, p.a / .09); for (const l of p.L) { g.beginPath(); l.forEach(([x, y], i) => { g.lineWidth = 4 - i; i ? g.lineTo(p.x + x * t, p.y + y * t) : g.moveTo(p.x, p.y); }); g.lineWidth = 2.5; g.stroke(); } }
      }
      g.restore();
    }
  };
  window.Fx = F;
})();
