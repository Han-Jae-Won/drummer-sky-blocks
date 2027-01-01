/* 그림: 모든 인물이 같은 2D 뼈대(fig)를 쓴다. 단위는 1m, 발밑이 (0,0), 오른쪽을 본다. */
(function () {
  'use strict';
  const INK = '#2b1512', SKIN = '#f2b98c', STEEL = '#cfd8dc', GOLD = '#eab02f', WOOD = '#8a5430';
  let g, dt = .016;
  const mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const P = {}, sv = d => P[d] || (P[d] = new Path2D(d));
  function sh(d, fill, lw = .04, st = INK) { const p = typeof d === 'string' ? sv(d) : d; if (fill) { g.fillStyle = fill; g.fill(p); } if (lw) { g.lineWidth = lw; g.strokeStyle = st; g.stroke(p); } }
  function line(pts, w, c) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineWidth = w + .075; g.strokeStyle = INK; g.stroke(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  function dot(x, y, rx, ry, fill, lw = .04) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }

  // ---------- 끈과 천: 가벼운 물리 ----------
  function rope(st, key, n, seg, ax, ay, wind, grav = 5) {
    let r = st[key]; if (!r) r = st[key] = Array.from({ length: n }, (_, i) => ({ x: ax - i * seg * .8, y: ay + i * seg * .4, px: ax - i * seg * .8, py: ay + i * seg * .4 }));
    const h = Math.min(.033, dt); r[0].x = ax; r[0].y = ay;
    for (let i = 1; i < n; i++) { const p = r[i], vx = (p.x - p.px) * .93, vy = (p.y - p.py) * .93; p.px = p.x; p.py = p.y; p.x += vx + (wind + Math.sin(st.t * 3 + i * .9 + ax) * 1.6) * h * h * 9; p.y += vy + grav * h * h * 9; }
    for (let k = 0; k < 3; k++) for (let i = 1; i < n; i++) { const a = r[i - 1], b = r[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d; if (i === 1) { b.x -= dx * f; b.y -= dy * f; } else { a.x += dx * f / 2; a.y += dy * f / 2; b.x -= dx * f / 2; b.y -= dy * f / 2; } }
    return r;
  }
  const ribbon = (r, w, c) => line(r.map(p => [p.x, p.y]), w, c);

  // ---------- 무기: 손이 (0,0), 앞이 +x ----------
  const pole = (f, b, c = WOOD) => line([[-b, 0], [f, 0]], .05, c);
  const WEAPON = {
    spear() { pole(.85, .55); sh('M.82-.075L1.14 0L.82.075Q.86 0 .82-.075z', STEEL); dot(.8, .05, .06, .09, '#d2402f', .03); },
    shield() { pole(.75, .4); sh('M.74-.06L.98 0L.74.06z', STEEL); },
    club() { sh('M-.12-.06L.5-.14Q.74-.16.76 0Q.74.16.5.14L-.12.06z', '#7a4a2a'); [[.4, -.07], [.56, .06], [.62, -.06], [.3, .05]].forEach(p => dot(p[0], p[1], .03, .03, STEEL, .02)); },
    axe() { pole(.72, .3); sh('M.5-.06Q.44-.3.62-.38Q.86-.3.84-.02L.62.02z', STEEL); sh('M.52.05L.5.16L.68.14L.66.03z', STEEL); },
    glaive() { pole(.85, .6, '#9c2b22'); sh('M.82-.05Q1.0-.26 1.42-.2Q1.3.06.9.1Q.94.02.82.05z', STEEL); dot(.84, 0, .05, .08, GOLD, .03); },
    halberd() { pole(1.05, .6, '#5b1d1a'); sh('M1.02-.06L1.42 0L1.02.06z', STEEL); sh('M.82-.05Q.8-.34 1.1-.36Q.94-.24.98-.05z', STEEL); sh('M.82.05Q.8.3 1.06.32Q.94.22.96.05z', STEEL); dot(.8, .03, .07, .1, '#d2402f', .03); },
    oar() { pole(.7, .5); sh('M.66-.05Q.8-.15 1.16-.12Q1.24 0 1.16.12Q.8.15.66.05z', '#a9713f'); },
    trident() { pole(.75, .5, '#35626b'); sh('M.72-.17L1.08-.17L.84-.1L.84-.03L1.16 0L.84.03L.84.1L1.08.17L.72.17z', STEEL); },
    mace() { pole(.5, .3, '#4a4f54'); dot(.72, 0, .2, .2, '#5d646a'); [0, 1, 2, 3, 4, 5].forEach(i => { const a = i * 1.05; g.save(); g.translate(.72, 0); g.rotate(a); sh('M.18-.05L.3 0L.18.05z', STEEL, .03); g.restore(); }); },
    bow(p) { const q = p.draw || 0; g.lineWidth = .03; g.strokeStyle = '#fff3d6'; g.beginPath(); g.moveTo(-.1, -.42); g.lineTo(-.12 - q * .25, 0); g.lineTo(-.1, .42); g.stroke(); g.beginPath(); g.moveTo(-.1, -.44); g.quadraticCurveTo(.24, -.2, .1, 0); g.quadraticCurveTo(.24, .2, -.1, .44); g.lineWidth = .11; g.strokeStyle = INK; g.stroke(); g.lineWidth = .055; g.strokeStyle = '#b5713a'; g.stroke(); if (q > .05) { line([[-.12 - q * .25, 0], [.45, 0]], .025, '#e8d9b8'); sh('M.43-.05L.58 0L.43.05z', STEEL, .03); if (p.fire) flame(.55, 0, .16); } },
    hammer() { pole(.42, .2); sh('M.34-.2L.58-.2L.58.2L.34.2z', '#6f767c'); },
    ladle() { pole(.45, .15, '#b9c0c4'); dot(.56, .03, .13, .1, '#8f989d'); },
    flag(p) { pole(.95, .45); const t = p.t * 5, c = p.fc || '#d2402f'; g.beginPath(); g.moveTo(.94, 0); for (let i = 0; i <= 4; i++) g.lineTo(.94 - .02 * i + Math.sin(t + i) * .02, -.14 * i); for (let i = 4; i >= 0; i--) g.lineTo(.46 + Math.sin(t + i + .6) * .03, -.14 * i); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = .04; g.strokeStyle = INK; g.stroke(); },
    scroll() { sh('M-.04-.12L.3-.12L.3.12L-.04.12z', '#f6ead0'); dot(-.04, 0, .04, .15, '#c9493a', .03); dot(.3, 0, .04, .15, '#c9493a', .03); },
    snake() { pole(.8, .6, '#3a2a25'); sh('M.78-.06Q.9-.16 1 -.03Q1.1.08 1.2-.06L1.4 0L1.2.08Q1.08.2.98.08Q.9 0 .78.06z', STEEL); },
    stick() { line([[-.05, 0], [.42, 0]], .045, '#c98b52'); dot(.44, 0, .05, .05, '#f6ead0', .03); },
    none() { }
  };
  function flame(x, y, s) { const f = 1 + Math.sin(perf() * 31) * .15; g.save(); g.translate(x, y); g.scale(s * f, s * f); sh('M-.5.4Q-1-.4-.1-1.5Q0-.9.4-1.1Q1-.2.5.4Q0 .8-.5.4z', '#ff7a2e', 0); sh('M-.25.35Q-.5-.1 0-.8Q.5-.1.25.35Q0 .55-.25.35z', '#ffe07a', 0); g.restore(); }
  const perf = () => performance.now() / 1000;

  // ---------- 모자와 머리 ---------- r = 머리 반지름을 1로 본 좌표
  const HAT = {
    helm(L) { sh('M-1.08-.1Q-1.1-1.15 0-1.2Q1.1-1.15 1.1-.1Q0-.42-1.08-.1z', L.hc || '#8f9aa0', .14); sh('M-1.28-.04Q0-.5 1.34-.04Q1.3.16 1.1.06Q0-.28-1.06.06Q-1.26.14-1.28-.04z', mix(L.hc || '#8f9aa0', '#2b1512', .3), .13); sh('M-.1-1.15L-.06-1.5L.1-1.5L.12-1.15z', GOLD, .1); },
    big(L) { g.translate(0, .16); HAT.helm(L); },
    wrap(L) { sh('M-1.08 0Q-1.15-1.1 0-1.12Q1.12-1.1 1.06-.12Q0-.5-1.08 0z', L.hc, .14); sh('M-1-.1Q-1.5-.25-1.6.2Q-1.3.2-1 .15z', L.hc, .12); },
    band(L) { sh('M-1.06.1Q-1.2-1.05 0-1.1Q1.1-1.05 1.02-.3Q.4-.75-.1-.45Q-.6-.2-.8.35z', '#3a211b', .12); dot(-.15, -1.25, .3, .28, '#3a211b', .12); sh('M-1.08-.18Q0-.72 1.06-.3L1.04-.06Q0-.45-1.06.08z', L.hc, .12); },
    straw() { sh('M-1.75.06Q-.5-.6-.05-1.45Q.4-.6 1.8.06Q0 .36-1.75.06z', '#d9b165', .14); [-.9, -.4, .1, .6, 1.1].forEach(x => { g.beginPath(); g.moveTo(-.05 + x * .15, -1.1); g.lineTo(x * 1.1, .1); g.lineWidth = .07; g.strokeStyle = '#a97e3a'; g.stroke(); }); },
    horn(L) { sh('M-.8-.6Q-1.7-.9-1.5-1.8Q-1.2-1.2-.5-1z', '#f6ead0', .12); sh('M.8-.6Q1.7-.9 1.5-1.8Q1.2-1.2.5-1z', '#f6ead0', .12); HAT.helm(L); },
    crown(L) { HAT.helm({ hc: L.hc }); sh('M-.7-.75L-.8-1.55L-.35-1.15L0-1.75L.35-1.15L.8-1.55L.7-.75Q0-1-.7-.75z', GOLD, .11); dot(0, -1.08, .15, .17, '#d2402f', .08); },
    gat(L) { sh('M-1.08-.05Q-1.2-1.3-.1-1.35Q1.15-1.3 1.06-.2Q0-.55-1.08-.05z', L.hc, .14); sh('M-1-.2Q-1.7 0-1.55.9Q-1.2.6-.9.2z', L.hc, .12); sh('M-1.05-.22Q0-.75 1.06-.34L1.05-.12Q0-.5-1.05.02z', GOLD, .09); },
    pot() { sh('M-1.0-.3Q-1.2-1.35-.5-1.3Q0-1.75.5-1.3Q1.2-1.35 1.02-.3Q0-.6-1-.3z', '#fffaf0', .13); sh('M-1.05-.35Q0-.7 1.05-.35L1.04-.06Q0-.42-1.04-.06z', '#f0e3cc', .12); },
    feather(L) { sh('M-.5-1Q-1.3-1.6-1.1-2.3Q-.3-1.9-.1-1.05z', '#fffaf0', .11); HAT.wrap(L); },
    point(L) { HAT.helm(L); sh('M-.35-1.1Q0-2.1.35-1.1z', GOLD, .11); sh('M-1.05 0Q-1.35.7-.95 1Q-.75.6-.8.1z', L.hc, .12); },
    hood(L) { sh('M-1.1.5Q-1.35-1.1 0-1.22Q1.25-1.1 1.06-.1Q.3-.55-.5-.2Q-.75.2-.7.7z', L.hc, .14); }
  };
  const BEARD = {
    full: c => sh('M-.72.25Q-.85 1.2.1 1.35Q1.05 1.2.98.2Q.75.5.35.42Q-.3.55-.72.25z', c, .12),
    long: c => sh('M-.3.35Q-.4 1.6.25 2.3Q.95 1.6.95.3Q.65.55.35.45Q0 .55-.3.35z', c, .12),
    wild: c => sh('M-.95-.05L-1.15.5L-.85.5L-.95 1.1L-.5.9L-.35 1.4L.05 1.1L.35 1.45L.6 1L1.05 1.1L.95.6L1.2.4L.96.1Q.7.5.35.42Q-.4.55-.95-.05z', c, .12),
    mus: c => sh('M.3.3Q-.1.25-.35.62Q.1.62.38.45Q.7.62 1.15.56Q.9.25.5.3z', c, .09)
  };

  // ---------- 걸음 표 ---------- 한 발이 땅에 붙는 비율, 발 내딛는 폭(다리 길이 배수), 발 드는 높이. 보폭 = 2 × 폭 × 다리 길이 ÷ 비율
  const GAIT = { walk: { duty: .6, amp: .5, lift: .18 }, jog: { duty: .42, amp: .6, lift: .34 }, charge: { duty: .32, amp: .68, lift: .5 } };
  const stride = (L, k) => 2 * GAIT[k].amp * (L.lg || .34) / GAIT[k].duty;
  // c: 걸음 바퀴(0~1). 디딘 동안은 몸이 나아간 만큼 똑같이 뒤로 가서 발이 미끄러지지 않는다
  function foot(c, lg, k) { const q = GAIT[k]; c -= Math.floor(c); const A = q.amp * lg; if (c < q.duty) return [A * (1 - 2 * c / q.duty), 0, 1]; const m = (c - q.duty) / (1 - q.duty); return [-A * Math.cos(m * Math.PI), -Math.sin(m * Math.PI) * lg * q.lift, 0]; }
  // ---------- 인물 ----------
  // L: 생김새, p: {run, lean, a 가까운 팔, b 먼 팔, w 무기 각도, br 숨, blink, face, look, t, st, bounce}
  const SCALE = {}; // 비늘 갑옷 무늬는 몸집마다 한 번만 만든다
  function scales(tw, th) { const k = tw + '_' + th; if (SCALE[k]) return SCALE[k]; const d = new Path2D(), s = .1; for (let y = 0, i = 0; y < th; y += s * .8, i++) for (let x = -tw * .6 + (i % 2) * s / 2; x < tw * .6; x += s) { d.moveTo(x + s / 2, y); d.arc(x, y, s / 2, 0, 3.14); } return SCALE[k] = d; }
  // 머리도 표정, 눈 깜빡임, 눈길마다 한 번만 그린다
  const heads = new Map(); let ids = 0;
  function headPic(L, p, hd) {
    const q = g.getTransform(), z = Math.ceil(Math.hypot(q.a, q.b) * hd / 4) * 4, lk = Math.round((p.look || 0) * 5) / 5, k = [L.id || (L.id = ++ids), L.hc, p.face, p.blink ? 1 : 0, lk, z].join(), have = heads.get(k); if (have) return have; if (heads.size > 160) heads.clear();
    const old = g, cv = document.createElement('canvas'); cv.width = cv.height = Math.max(2, Math.ceil(5.2 * z)); g = cv.getContext('2d'); g.scale(cv.width / 5.2, cv.width / 5.2); g.translate(2.6, 2.6); g.lineJoin = g.lineCap = 'round'; head(L, Object.assign({}, p, { look: lk })); g = old; heads.set(k, cv); return cv;
  }
  // 몸통은 몸집, 빛, 크기마다 한 번만 그려 두고 숨 쉴 때는 늘여 쓴다
  const torsos = new Map();
  function torso(L, tw, th, p) {
    const q = g.getTransform(), z = Math.ceil(Math.hypot(q.a, q.b) / 12) * 12, k = [L.c, L.suit, tw, th, z, p.bounce, p.sun, p.sunc, L.trim].join(), have = torsos.get(k); if (have) return have; if (torsos.size > 90) torsos.clear();
    const old = g, cv = document.createElement('canvas'), m = tw * .65 + .06, top = 0, hip = th; cv.width = Math.max(2, Math.ceil(m * 2 * z)); cv.height = Math.max(2, Math.ceil((th + .36) * z)); g = cv.getContext('2d'); g.scale(cv.width / (m * 2), cv.height / (th + .36)); g.translate(m, .12); g.lineJoin = g.lineCap = 'round';
    // 몸통: 아래쪽에 바닥 빛이 비친다
    const body = () => { g.beginPath(); g.moveTo(-tw * .4, top); g.quadraticCurveTo(0, top - .06, tw * .42, top); g.quadraticCurveTo(tw * .6, (top + hip) / 2, tw * (L.belly || .52), hip + .07); g.quadraticCurveTo(0, hip + .15, -tw * .52, hip + .07); g.quadraticCurveTo(-tw * .56, (top + hip) / 2, -tw * .4, top); g.closePath(); };
    body(); let fill = L.c; if (p.bounce) { fill = g.createLinearGradient(0, top, 0, hip + .1); fill.addColorStop(0, mix(L.c, '#ffffff', .12)); fill.addColorStop(.45, L.c); fill.addColorStop(1, mix(L.c, p.bounce, .45)); } g.fillStyle = fill; g.fill(); g.save(); g.clip();
    if (p.sun) { g.fillStyle = p.sunc || '#fff3c9'; g.globalAlpha = .38; g.beginPath(); g.ellipse(p.sun * tw * .62, top + th * .2, tw * .2, th * .7, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (L.suit === 'scale') { g.lineWidth = .025; g.strokeStyle = mix(L.c, '#2b1512', .55); g.save(); g.translate(0, top + .1); g.stroke(scales(tw, th)); g.restore(); g.fillStyle = L.trim || GOLD; g.fillRect(-tw, hip - .02, tw * 2, .2); g.fillRect(-.04, top - .1, .08, th + .2); }
    else if (L.suit === 'bare') { g.fillStyle = L.skin || SKIN; g.beginPath(); g.ellipse(tw * .16, (top + hip) / 2 + .03, tw * .28, th * .62, 0, 0, 7); g.fill(); g.fillStyle = mix(L.skin || SKIN, '#2b1512', .25); dot(tw * .2, hip - .1, .018, .025, '#9b5a3a', 0); }
    else if (L.suit === 'straw') { g.lineWidth = .03; g.strokeStyle = '#8f6a2e'; g.beginPath(); for (let i = -6; i < 7; i++) { g.moveTo(i * tw * .08, top - .05); g.lineTo(i * tw * .1 + .02, hip + .15); } g.stroke(); g.fillStyle = '#7d5a26'; g.fillRect(-tw, (top + hip) / 2, tw * 2, .04); }
    else if (L.suit === 'tiger') { g.fillStyle = '#3a211b'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-tw * .6, top + i * th * .24); g.lineTo(-tw * .1, top + .05 + i * th * .24); g.lineTo(-tw * .6, top + .07 + i * th * .24); g.fill(); g.beginPath(); g.moveTo(tw * .6, top + .03 + i * th * .24); g.lineTo(tw * .16, top + .07 + i * th * .24); g.lineTo(tw * .6, top + .1 + i * th * .24); g.fill(); } }
    else { g.lineWidth = .07; g.strokeStyle = L.trim || '#fff3d6'; g.beginPath(); g.moveTo(-tw * .2, top - .04); g.lineTo(tw * .12, top + th * .45); g.lineTo(tw * .3, top - .04); g.stroke(); }
    g.restore(); body(); g.lineWidth = .045; g.strokeStyle = INK; g.stroke();
    g = old; torsos.set(k, cv); return cv;
  }
  function fig(ctx, L, p) {
    g = ctx; g.lineJoin = g.lineCap = 'round'; const st = p.st || { t: p.t || 0 }; st.t = p.t || 0;
    const hd = L.hd || .3, tw = L.tw || .46, th = L.th || .42, lg = L.lg || .34, br = (p.br || 0) * .02, sq = p.sq || 0;
    g.save(); g.scale(1 + sq, 1 - sq);
    const bob = p.run == null ? 0 : -Math.abs(Math.sin(p.run)) * lg * .12, hip = -lg + bob, tilt = s => { g.translate(0, hip); g.rotate(s * (p.lean || 0)); g.translate(0, -hip); }; tilt(1); // 몸은 허리에서 기울고 발은 땅에 남는다
    const top = hip - th - br, hx = tw * .08, hy = top - hd * .78 - br, r = p.run, run = r !== undefined && r !== null;
    // 뒤: 망토와 머리끈
    if (L.cape) { const c = rope(st, 'cape', 6, (th + lg) * .2, -tw * .3, top + .06, -3 - (p.v || 0) * 5, 4); g.beginPath(); g.moveTo(tw * .2, top + .03); c.forEach(q => g.lineTo(q.x, q.y)); const e = c[5]; g.lineTo(e.x + tw * .75, e.y + .03); g.lineTo(tw * .25, hip); g.closePath(); g.fillStyle = L.cape; g.fill(); g.lineWidth = .045; g.strokeStyle = INK; g.stroke(); }
    if (L.tails) { const c = L.tails; ribbon(rope(st, 't1', 5, hd * .32, hx - hd * .95, hy - .06, -4 - (p.v || 0) * 4, 3), .06, c); ribbon(rope(st, 't2', 4, hd * .32, hx - hd * .95, hy - .02, -3 - (p.v || 0) * 4, 4), .05, c); }
    if (L.plume) [0, 1].forEach(i => { const q = rope(st, 'p' + i, 7, hd * .62, hx - hd * .1 + i * hd * .35, hy - hd * 1.5, -5 - i, -3.2 + i * .9); line(q.map(z => [z.x, z.y]), .05, L.plume); [2, 4].forEach(j => dot(q[j].x, q[j].y, .035, .035, '#ffe9b0', 0)); });
    // 먼 팔
    const arm = (sx, sy, a, len, c, w) => { const ex = sx + Math.cos(a) * len * .5 - .03, ey = sy + Math.sin(a) * len * .5 + .05, x = sx + Math.cos(a) * len, y = sy + Math.sin(a) * len; line([[sx, sy], [ex, ey], [x, y]], w, c); dot(x, y, w * .58, w * .58, L.skin || SKIN); return [x, y]; };
    const aw = L.aw || .12, al = L.al || .34, sleeve = L.sleeve || L.c;
    const fh = arm(tw * .3, top + .1, p.b === undefined ? .7 : p.b, al, mix(sleeve, '#2b1512', .2), aw); if (L.off) { g.save(); g.translate(fh[0], fh[1]); g.rotate(p.w2 === undefined ? -1 : p.w2); WEAPON[L.off](p); g.restore(); }
    // 다리: 발은 디딜 때 바닥에 붙는다
    const gait = p.gait || 'charge', leg = (x0, k) => { const bt = .055, [dx, dy] = run ? foot(r / 6.2832 + k, lg, gait) : [0, 0], fx = run ? x0 * .3 + dx : x0, ank = dy - .09, hx0 = x0 * .8, hy0 = hip + .02; // 밑창이 바닥(0)에 닿도록 발목을 정하고 무릎을 거꾸로 푼다
      const ex = fx - hx0, ey = ank - hy0, d = Math.hypot(ex, ey), l = Math.max(d * .505, lg * .5), hgt = Math.sqrt(Math.max(0, l * l - d * d / 4)), kx = hx0 + ex / 2 + hgt * ey / d, ky = hy0 + ey / 2 - hgt * ex / d; line([[hx0, hy0], [kx, ky], [fx, ank]], L.lw || .14, k ? L.pants || '#5a4636' : mix(L.pants || '#5a4636', '#2b1512', .25));
      g.beginPath(); g.ellipse(fx + .05, dy - bt - .018, (L.lw || .14) * .95, bt, 0, 0, 7); g.fillStyle = L.boot || '#3d2a22'; g.fill(); g.lineWidth = .035; g.strokeStyle = INK; g.stroke(); };
    tilt(-1);
    leg(tw * .26, 0); leg(-tw * .24, .5); tilt(1);
    { const t = torso(L, tw, th, p), m = tw * .65 + .06; g.drawImage(t, -m, top - .12, m * 2, (th + .36) * (hip - top) / th); }
    line([[-tw * .5, hip - .01], [tw * .5, hip - .01]], .06, L.belt || '#7c2d24');
    if (L.pad) { dot(tw * .4, top + .07, .12 * L.pad, .1 * L.pad, mix(L.padc || L.c, '#2b1512', .15)); }
    // 머리: 몸보다 살짝 늦게 따라온다
    g.save(); g.translate(hx, hy); g.rotate((p.head || 0)); g.drawImage(headPic(L, p, hd), -2.6 * hd, -2.6 * hd, 5.2 * hd, 5.2 * hd); g.restore();
    // 가까운 팔과 무기
    const nh = [0, 0], a = p.a === undefined ? .9 : p.a, sx = -tw * .26, sy = top + .12, x = sx + Math.cos(a) * al, y = sy + Math.sin(a) * al; nh[0] = x; nh[1] = y;
    g.save(); g.translate(x, y); g.rotate(p.w === undefined ? -1.1 : p.w); WEAPON[L.wp || 'none'](p); g.restore(); arm(sx, sy, a, al, sleeve, aw);
    if (L.pad) dot(sx - .02, sy - .03, .15 * L.pad, .12 * L.pad, L.padc || L.c);
    if (L.wp === 'shield') { dot(fh[0] + .06, fh[1], .2, .25, L.sc || '#b5713a', .045); dot(fh[0] + .06, fh[1], .07, .08, GOLD, .03); }
    g.restore();
  }
  function head(L, p) {
    const s = L.skin || SKIN, f = p.face || 'ok', lk = (p.look || 0) * .1;
    dot(-.75, .15, .2, .25, mix(s, '#a8512f', .25), .12); g.beginPath(); g.ellipse(0, 0, 1, .96, 0, 0, 7); g.fillStyle = s; g.fill(); g.lineWidth = .14; g.strokeStyle = INK; g.stroke();
    if (L.blush) { g.fillStyle = 'rgba(226,92,70,.4)'; g.beginPath(); g.ellipse(-.22, .4, .2, .13, 0, 0, 7); g.ellipse(.78, .36, .15, .12, 0, 0, 7); g.fill(); }
    if (L.mask) sh('M-.85.18Q.3.05.98.15Q.95.9.3 1Q-.6.95-.85.18z', L.mask, .11); else {
      g.lineWidth = .1; g.strokeStyle = INK; g.beginPath();
      if (f === 'yell' || f === 'joy') { g.ellipse(.36, .52, .2, f === 'joy' ? .17 : .26, 0, 0, 7); g.fillStyle = '#8c2018'; g.fill(); g.stroke(); } else if (f === 'hurt') { g.moveTo(.1, .6); g.quadraticCurveTo(.25, .42, .4, .58); g.quadraticCurveTo(.52, .7, .64, .52); g.stroke(); } else { g.moveTo(.16, .48); g.quadraticCurveTo(.38, L.bad ? .4 : .62, .6, .46); g.stroke(); }
    }
    if (L.beard) BEARD[L.beard](L.bc || '#3a211b');
    const ew = L.eye || .13, eh = ew * 1.35 * (p.blink ? .12 : 1); g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = .11;
    if (f === 'hurt') { g.beginPath(); g.moveTo(-.12, -.1); g.lineTo(.1, .04); g.lineTo(-.12, .16); g.moveTo(.82, -.1); g.lineTo(.6, .04); g.lineTo(.82, .16); g.stroke(); }
    else if (f === 'joy') { g.beginPath(); g.arc(.02, .1, .15, 3.4, 6.1); g.stroke(); g.beginPath(); g.arc(.66, .08, .14, 3.4, 6.1); g.stroke(); }
    else { [[.02, .03], [.66, .01]].forEach(([x, y]) => { if (L.white) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, ew * 1.5, eh * 1.25, 0, 0, 7); g.fill(); g.lineWidth = .05; g.stroke(); } g.fillStyle = INK; g.beginPath(); g.ellipse(x + lk, y, L.white ? ew * .7 : ew, L.white ? eh * .7 : eh, 0, 0, 7); g.fill(); if (!p.blink) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + lk + .04, y - .07, .045, 0, 7); g.fill(); } }); }
    if (f !== 'joy') { g.lineWidth = L.brow || .09; g.beginPath(); const m = L.bad ? .13 : f === 'yell' ? .08 : -.04; g.moveTo(-.2, -.25 - m); g.lineTo(.18, -.25 + m); g.moveTo(.52, -.25 + m); g.lineTo(.86, -.27 - m); g.stroke(); }
    g.save(); HAT[L.hat](L); g.restore();
  }

  // ---------- 생김새 ----------
  const RED = '#d2402f', BLUE = '#2f6fc0', YEL = '#e8ab2c', GREY = '#a58b6b';
  const big = o => Object.assign({ hd: .25, tw: .74, th: .6, lg: .36, aw: .17, al: .42, lw: .2, bad: 1, white: 1, eye: .12, brow: .17, pad: 1 }, o);
  const LOOK = {
    drum: { c: '#2f6fc0', sleeve: '#fff3d6', trim: '#fff3d6', hat: 'band', hc: RED, tails: RED, blush: 1, eye: .17, hd: .33, wp: 'stick', off: 'stick', pants: '#fff3d6', belt: RED, al: .3 },
    spear: { c: GREY, hat: 'big', wp: 'spear', blush: 1 }, horse: { lg: .42, tw: .42, c: '#8b5a3a', hat: 'feather', hc: '#8b3a2a', wp: 'spear', blush: 1 },
    shield: { tw: .58, lg: .3, hd: .29, c: '#6f8a5a', hat: 'big', hc: '#7e8f76', wp: 'shield', blush: 1 }, bow: { th: .48, tw: .4, hd: .28, c: '#4f8f86', hat: 'wrap', hc: '#2f665f', wp: 'bow', blush: 1 },
    flag: { lg: .3, th: .38, c: '#c65b48', hat: 'wrap', hc: '#f0e3cc', wp: 'flag', blush: 1 }, cook: { c: '#fff3e0', sleeve: '#fff3e0', trim: RED, hat: 'pot', wp: 'ladle', belt: RED, tw: .54, blush: 1 },
    runner: { lg: .44, tw: .38, hd: .28, c: '#e0a33a', hat: 'feather', hc: '#3a6f9c', wp: 'scroll', blush: 1 }, wood: { c: '#9a6a3c', hat: 'wrap', hc: '#e6d3ae', wp: 'hammer', tw: .5, beard: 'mus', blush: 1 },
    zhang: big({ c: '#5b6675', suit: 'scale', hat: 'wrap', hc: '#3f4a58', beard: 'wild', bc: '#1d1412', skin: '#c98a62', wp: 'snake', cape: '#7c2d24' }),
    guan: big({ c: '#2f7a4f', hat: 'gat', hc: '#2f7a4f', beard: 'long', bc: '#1d1412', skin: '#d5664a', wp: 'glaive', suit: 'scale', padc: '#3c9464', cape: '#1f5638' }),
    zhao: big({ c: '#e9eef0', suit: 'scale', trim: '#7fb0c8', hat: 'point', hc: '#dfe6ea', wp: 'spear', cape: '#4d8fb5', bad: 0, tw: .62 }),
    huang: big({ c: '#b5713a', suit: 'scale', hat: 'helm', hc: GOLD, beard: 'full', bc: '#f4efe6', wp: 'bow', cape: '#8c3a24', bad: 0 }),
    e0: big({ c: '#7a5636', suit: 'bare', hat: 'wrap', hc: '#4f7a4a', wp: 'club', beard: 'mus', pants: '#57503f', skin: '#dd9f70', belly: .62 }),
    e1: big({ c: '#e39a3c', suit: 'tiger', hat: 'wrap', hc: '#8c2f24', wp: 'axe', beard: 'wild', bc: '#55301f', skin: '#d99468', tw: .84, belly: .6 }),
    e2: big({ c: '#4d7f6c', suit: 'scale', hat: 'point', hc: '#6f8a8c', wp: 'halberd', beard: 'mus', cape: '#2c4f45' }),
    e3: big({ c: '#c79c4f', sleeve: '#3f7686', suit: 'straw', hat: 'straw', wp: 'oar', beard: 'full', bc: '#5a5148', pants: '#3f5a63', skin: '#c98a62' }),
    e4: big({ c: '#3a8a94', suit: 'bare', hat: 'wrap', hc: '#e3c05a', wp: 'trident', pants: '#2c5560', tw: .6, th: .48, skin: '#dd9f70' }),
    e5: big({ c: '#59636e', suit: 'scale', trim: '#8d99a3', hat: 'horn', hc: '#525c66', wp: 'mace', tw: .96, th: .66, aw: .22, beard: 'full', bc: '#2b2320', pad: 1.3 }),
    e6: big({ c: '#a33b2e', suit: 'scale', hat: 'horn', hc: '#8c2f24', wp: 'spear', mask: '#3b2a26', tw: .68 }),
    e7: big({ c: '#6b3a58', hat: 'hood', hc: '#4c2a42', wp: 'bow', mask: '#d2402f', tails: '#d2402f', tw: .64, suit: 'scale', trim: '#d98a3a' }),
    e8: big({ c: '#8a6cb0', suit: 'scale', hat: 'crown', hc: '#6a4f91', wp: 'spear', off: 'spear', cape: '#54307a', beard: 'mus', plume: '#f0e3cc' }),
    e9: big({ c: '#7c1f22', suit: 'scale', trim: GOLD, padc: GOLD, hat: 'crown', hc: '#3a1a1c', wp: 'halberd', cape: '#c22b26', plume: '#d2402f', tw: .86, th: .66, lg: .42, pad: 1.25, beard: 'mus', aw: .19, sleeve: '#3a1a1c', pants: '#3a1a1c' })
  };

  // ---------- 블록 ----------
  const COL = [null, '#d8432f', '#2f74cc', '#efb22c', '#8b857b', '#c9822b', '#3b3440'], tiles = {};
  function tile(c, s) { // 옻칠 나무패: 색 + 새긴 무늬
    s = Math.max(6, Math.round(s)); const k = c + '_' + s; if (tiles[k]) return tiles[k]; const q = 2, cv = document.createElement('canvas'); cv.width = cv.height = s * q; const x = cv.getContext('2d'); x.scale(s * q / 32, s * q / 32);
    const rr = (a, b, w, h, r, f) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = f; x.fill(); }, b = COL[c];
    rr(.5, .5, 31, 31, 5, mix(b, '#1a0a08', .6)); const gr = x.createLinearGradient(0, 2, 0, 29); gr.addColorStop(0, mix(b, '#ffffff', .3)); gr.addColorStop(.3, b); gr.addColorStop(1, mix(b, '#3a0f14', .28)); rr(2, 1.6, 28, 26.6, 4, gr); rr(4, 2.8, 24, 3, 1.5, 'rgba(255,255,255,.38)');
    x.lineWidth = 2.6; x.lineJoin = x.lineCap = 'round'; const draw = (col, dy) => { x.save(); x.translate(16, 16 + dy); x.strokeStyle = x.fillStyle = col; x.beginPath(); if (c === 1) { x.moveTo(0, -7); x.lineTo(7.5, 6); x.lineTo(-7.5, 6); x.closePath(); x.stroke(); } else if (c === 2) { x.arc(0, 0, 7, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 1.8, 0, 7); x.fill(); } else if (c === 3) { x.rect(-6.3, -6.3, 12.6, 12.6); x.stroke(); x.fillRect(-1.8, -1.8, 3.6, 3.6); } else { x.lineWidth = 1.8; x.moveTo(-9, -6); x.lineTo(-2, -1); x.lineTo(-5, 7); x.moveTo(-2, -1); x.lineTo(7, -3); x.lineTo(10, 4); x.stroke(); } x.restore(); };
    if (c === 5) { rr(4, 9, 24, 17, 2.5, '#7a3f16'); rr(4, 6, 24, 9, 4, '#a85f22'); rr(4, 13, 24, 2.6, 0, '#ffd15c'); rr(8, 6, 3, 20, 0, '#ffd15c'); rr(21, 6, 3, 20, 0, '#ffd15c'); rr(13, 11.5, 6, 7, 1.5, '#ffe9a8'); rr(15, 14, 2, 3, .8, '#7a3f16'); return tiles[k] = cv; } // 보물 상자
    if (c === 6) { rr(5, 6, 22, 22, 8, '#ffb04a'); rr(6.5, 7.5, 19, 19, 7, '#5a4a66'); rr(6, 11, 20, 2.5, 0, '#d8432f'); rr(6, 20, 20, 2.5, 0, '#d8432f'); rr(10, 9, 3, 15, 1.5, 'rgba(255,255,255,.22)'); x.strokeStyle = '#e6c88a'; x.lineWidth = 2; x.beginPath(); x.moveTo(16, 7); x.quadraticCurveTo(16, 2.5, 22, 3.5); x.stroke(); x.fillStyle = '#ff8a3d'; x.beginPath(); x.arc(23, 4, 3, 0, 7); x.fill(); x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(23, 4, 1.4, 0, 7); x.fill(); return tiles[k] = cv; } // 화약통
    draw('rgba(40,10,5,.5)', 1); draw(c === 4 ? 'rgba(50,42,36,.7)' : '#fff4d8', -.4); return tiles[k] = cv;
  }

  // ---------- 배경: 전투마다 시간과 날씨 ----------
  const SCN = [
    { z: 0, sky: ['#7cc4c9', '#ffe2b0'], sun: [.68, .5, '#fff3c9'], far: '#7fb3a6', near: '#4f8f6a', gr: '#5f9a4c', path: '#d9b070', ray: 1 },
    { z: 0, sky: ['#3f9fd0', '#c9ecdf'], sun: [.5, .12, '#ffffff'], far: '#74b0b8', near: '#3f8f5d', gr: '#57a048', path: '#e0bb78' },
    { z: 0, sky: ['#c2523f', '#ffc266'], sun: [.62, .62, '#ffe08a'], far: '#a8584e', near: '#6d4740', gr: '#7c7a3a', path: '#c98d58', w: 'leaf' },
    { z: 1, sky: ['#8fb7ba', '#e6ece0'], sun: [.6, .4, '#ffffff'], far: '#9fc0bf', near: '#5f908f', gr: '#4f7a62', path: '#b79a6c', water: '#5fa3a8', ray: 1 },
    { z: 1, sky: ['#3f5f73', '#8fa9ac'], far: '#5f7f8c', near: '#385a66', gr: '#3b5f55', path: '#8b7a5e', water: '#3f7486', w: 'rain' },
    { z: 1, sky: ['#14284f', '#4a6d94'], sun: [.56, .3, '#f4efcf'], far: '#2f4a75', near: '#1d3357', gr: '#27493f', path: '#6f6a5a', water: '#29568a', w: 'fly', night: 1 },
    { z: 2, sky: ['#6b5b8f', '#f2b8a0'], sun: [.64, .6, '#fff0cf'], far: '#8a7396', near: '#6a5670', gr: '#7a6a62', path: '#b09a86' },
    { z: 2, sky: ['#d9803c', '#f8d79a'], sun: [.5, .14, '#fff8dc'], far: '#c2855a', near: '#96614a', gr: '#8a6a52', path: '#c9a57c', w: 'ember' },
    { z: 2, sky: ['#7c2338', '#f0804a'], sun: [.6, .58, '#ffd27a'], far: '#8f3a44', near: '#5f2a38', gr: '#5f4344', path: '#9c7264', w: 'ember' },
    { z: 2, sky: ['#2a0f1f', '#b8332c'], sun: [.58, .42, '#ff9a5a'], far: '#5f1d2a', near: '#3a1220', gr: '#3f2a2e', path: '#7c5450', w: 'ember', night: 1 }
  ];
  const WATER = { depth: 1, mirror: 1, caustic: 1, foam: 1 };
  const noise = seed => x => { let v = 0, a = 1; for (let o = 0; o < 4; o++) { const i = Math.floor(x), f = x - i, h = n => { const s = Math.sin((n + seed * 17.3 + o * 7.1) * 127.1) * 43758.5; return s - Math.floor(s); }, e = f * f * (3 - 2 * f); v += (h(i) * (1 - e) + h(i + 1) * e) * a; x *= 2; a *= .5; } return v / 1.875; };
  function scene(b, w, h, gy, u, dpr) {
    const S = SCN[b], cv = document.createElement('canvas'); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); const x = g = cv.getContext('2d'); x.scale(dpr, dpr); x.lineJoin = x.lineCap = 'round';
    let gr = x.createLinearGradient(0, 0, 0, gy); gr.addColorStop(0, S.sky[0]); gr.addColorStop(1, S.sky[1]); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    if (S.night) { x.fillStyle = '#fff6d8'; for (let i = 0; i < 40; i++) { const a = Math.sin(i * 91.7) * .5 + .5, c = Math.sin(i * 37.3) * .5 + .5; x.globalAlpha = .3 + a * .5; x.fillRect(a * w, c * gy * .6, 1.6, 1.6); } x.globalAlpha = 1; }
    if (S.sun) { const [sx, sy, c] = S.sun, X = sx * w, Y = sy * gy, R = u * .85; gr = x.createRadialGradient(X, Y, R * .5, X, Y, R * 4); gr.addColorStop(0, c + 'cc'); gr.addColorStop(1, c + '00'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = c; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); }
    const cloud = (X, Y, s, a) => { x.globalAlpha = a; x.fillStyle = mix(S.sky[1], '#ffffff', S.night ? .1 : .55); x.beginPath(); [[0, 0, 1], [.9, -.35, .8], [1.8, 0, .9], [-.8, .12, .6], [2.6, .15, .5]].forEach(q => { x.moveTo((X + q[0] * s) + q[2] * s * .7, Y + q[1] * s); x.arc(X + q[0] * s, Y + q[1] * s, q[2] * s * .7, 0, 7); }); x.roundRect(X - s * 1.4, Y + s * .05, s * 4.5, s * .5, s * .25); x.fill(); x.globalAlpha = 1; }; cloud(w * .18, gy * .34, u * .42, .7); cloud(w * .74, gy * .26, u * .32, .55); cloud(w * .45, gy * .5, u * .26, .5);
    [[.62, S.far, .5, 1.7, 3], [.46, mix(S.far, S.near, .5), .7, 1.3, 9], [.28, S.near, 1, .9, 5]].forEach(([y0, c, , amp, sd]) => { const n = noise(sd + b * 3); x.beginPath(); x.moveTo(0, gy); for (let X = 0; X <= w; X += 3) { const v = n(X / u * .32 + sd); x.lineTo(X, gy - u * (y0 * 1.2 + amp * Math.pow(v, 1.6) * (S.z === 0 ? 1.1 : 1.5))); } x.lineTo(w, gy); gr = x.createLinearGradient(0, gy - u * 2.6, 0, gy); gr.addColorStop(0, c); gr.addColorStop(1, mix(c, S.sky[1], .55)); x.fillStyle = gr; x.fill(); }); // 멀수록 흐리게
    const pine = (X, s, c) => { x.fillStyle = mix(c, '#2b1512', .45); x.fillRect(X - s * .05, gy - s * .7, s * .1, s * .7); x.fillStyle = c; [[0, -1.25, .3], [-.28, -1, .34], [.28, -.98, .34], [0, -.85, .42]].forEach(q => { x.beginPath(); x.ellipse(X + q[0] * s, gy + q[1] * s, q[2] * s, q[2] * s * .55, 0, 0, 7); x.fill(); }); }, banner = (X, s, c) => { x.fillStyle = '#4a2a1c'; x.fillRect(X, gy - s * 1.7, s * .05, s * 1.7); x.fillStyle = c; x.beginPath(); x.moveTo(X + s * .05, gy - s * 1.65); x.lineTo(X + s * .5, gy - s * 1.6); x.lineTo(X + s * .46, gy - s * 1.1); x.lineTo(X + s * .36, gy - s * .82); x.lineTo(X + s * .26, gy - s * 1); x.lineTo(X + s * .05, gy - s * .9); x.fill(); };
    if (S.z === 0) { const c = mix(S.near, S.gr, .5); pine(w * .36, u * 1.1, c); pine(w * .44, u * .85, mix(c, S.sky[1], .25)); pine(w * .06, u * 1.3, c); banner(w * .53, u * .85, '#a8503c'); x.strokeStyle = '#5a3a26'; x.lineWidth = u * .07; x.beginPath(); x.arc(w * .47, gy - u * .2, u * .27, 0, 7); for (let i = 0; i < 4; i++) { const a = i * .785 + .2; x.moveTo(w * .47 - Math.cos(a) * u * .27, gy - u * .2 - Math.sin(a) * u * .27); x.lineTo(w * .47 + Math.cos(a) * u * .27, gy - u * .2 + Math.sin(a) * u * .27); } x.stroke(); }
    if (S.z === 1) { const wy = gy - u * .95; if (WATER.depth) { gr = x.createLinearGradient(0, wy, 0, gy); gr.addColorStop(0, mix(S.water, S.sky[1], .55)); gr.addColorStop(.45, S.water); gr.addColorStop(1, mix(S.water, '#0c2430', .5)); x.fillStyle = gr; } else x.fillStyle = S.water; x.fillRect(0, wy, w, u);
      if (WATER.mirror) { const src = document.createElement('canvas'); src.width = cv.width; src.height = Math.ceil(u * 2 * dpr); const q = src.getContext('2d'); q.translate(0, src.height); q.scale(1, -1); q.drawImage(cv, 0, (wy - u * 2) * dpr, cv.width, src.height, 0, 0, cv.width, src.height); for (let r = 0; r < 18; r++) { const d = r / 18; x.globalAlpha = .62 * Math.pow(1 - d, 1.8); x.drawImage(src, 0, d * src.height * .9, cv.width, src.height / 20, Math.sin(r * 2.1) * u * .05 * (d + .2), wy + d * u * .95, w, u * .95 / 18 + .6); } x.globalAlpha = 1; } // 비스듬히 볼수록(먼 물일수록) 더 비친다
      x.fillStyle = '#4a3628'; for (let i = 0; i < 5; i++) { const X = w * .34 + i * u * .62; x.fillRect(X, gy - u * (1.15 - i * .06), u * .1, u * .95); } x.fillRect(w * .34 - u * .15, gy - u * .98, u * 2.1, u * .09); x.beginPath(); x.ellipse(w * .6, gy - u * .2, u * .6, u * .2, -.08, 3.14, 6.28); x.fillStyle = '#5f4430'; x.fill(); x.lineWidth = u * .03; x.strokeStyle = '#3a2619'; x.stroke(); [-.35, -.1, .15, .4].forEach(k => { x.beginPath(); x.moveTo(w * .6 + k * u, gy - u * .2); x.quadraticCurveTo(w * .6 + k * u * .9, gy - u * .34, w * .6 + k * u * .75, gy - u * (.38 - Math.abs(k) * .2)); x.stroke(); }); // 뒤집힌 배와 널
      x.strokeStyle = '#b99a63'; x.lineWidth = u * .035; x.beginPath(); x.moveTo(w * .34 + u * 2, gy - u * 1.02); x.quadraticCurveTo(w * .34 + u * 2.35, gy - u * .95, w * .34 + u * 2.3, gy - u * .5); x.stroke(); }
    if (S.z === 2) { const c = S.gr, t = gy - u * 1.05; x.fillStyle = mix(c, '#2b1512', .12); x.fillRect(0, t, w, u * 1.1); for (let i = 0; i < w / u / 1.05 + 1; i++) if (i % 5 !== 3) x.fillRect(i * u * 1.05, t - u * .42, u * .68, u * .45); x.strokeStyle = mix(c, '#2b1512', .4); x.lineWidth = 1.5; for (let r = 0; r < 4; r++) for (let i = -1; i < w / u * 1.4; i++) { const X = (i + (r % 2) * .5) * u * .72; x.strokeRect(X, t + r * u * .28, u * .72, u * .28); } banner(w * .46, u * 1.25, '#b0302a'); // 망루
      if (b === 9) { const X = w * .46, W2 = u * 1.9, c2 = '#1c0b12'; gr = x.createRadialGradient(X, gy - u, u * .2, X, gy - u * 1.2, u * 3.6); gr.addColorStop(0, 'rgba(255,170,70,.95)'); gr.addColorStop(.4, 'rgba(255,100,40,.45)'); gr.addColorStop(1, 'rgba(255,80,30,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, gy); x.fillStyle = '#4a1c22'; x.beginPath(); x.moveTo(X - W2, gy); x.lineTo(X - W2 * .86, gy - u * 2); x.lineTo(X + W2 * .86, gy - u * 2); x.lineTo(X + W2, gy); x.fill(); x.fillStyle = '#ffb24a'; x.beginPath(); x.moveTo(X - u * .6, gy); x.lineTo(X - u * .6, gy - u * .9); x.arc(X, gy - u * .9, u * .6, 3.1416, 0); x.lineTo(X + u * .6, gy); x.fill(); x.fillStyle = c2; [-.42, -.14, .14, .42].forEach(k => x.fillRect(X + k * u - u * .035, gy - u * 1.45, u * .07, u * 1.45)); [[2, 1.55, 1], [2.75, 1.15, .8]].forEach(([y, hw, h2]) => { x.fillRect(X - hw * u * .7, gy - u * (y + .5), hw * u * 1.4, u * .55); x.beginPath(); x.moveTo(X - hw * u * 1.25, gy - u * (y + .42)); x.quadraticCurveTo(X - hw * u * .7, gy - u * (y + .5), X - hw * u * .5, gy - u * (y + .5 + h2 * .45)); x.lineTo(X + hw * u * .5, gy - u * (y + .5 + h2 * .45)); x.quadraticCurveTo(X + hw * u * .7, gy - u * (y + .5), X + hw * u * 1.25, gy - u * (y + .42)); x.fill(); }); } else {
      const X = w * .3, c2 = mix(S.near, '#2b1512', .25); x.fillStyle = c2; x.fillRect(X - u * .5, t - u * 1.25, u, u * 1.3); [0, .62].forEach(d => { x.beginPath(); x.moveTo(X - u * (1 - d * .4), t - u * (1.15 + d)); x.quadraticCurveTo(X - u * .4, t - u * (1.25 + d), X, t - u * (1.75 + d)); x.quadraticCurveTo(X + u * .4, t - u * (1.25 + d), X + u * (1 - d * .4), t - u * (1.15 + d)); x.fill(); }); } }
    if (S.z === 2) { const t = gy - u * 1.05; for (let i = 0; i < 26; i++) { const X = (Math.sin(i * 43.7) * .5 + .5) * w * .28, Y = gy - u * (.02 + .5 * Math.pow(Math.sin(i * 12.9) * .5 + .5, 2)); x.globalAlpha = .75; x.fillStyle = i % 2 ? '#5f7a3e' : '#4b6636'; x.beginPath(); x.ellipse(X, Y, u * .1, u * .05, 0, 0, 7); x.fill(); } x.globalAlpha = 1; // 그늘진 왼쪽 벽 밑 이끼
      x.strokeStyle = mix(S.gr, '#1a0c0a', .6); x.lineWidth = 1.6; [[.5, .1], [.7, .3], [.88, .05]].forEach(([a, b]) => { const X = a * w, Y = t + b * u; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + u * .12, Y + u * .2); x.lineTo(X + u * .02, Y + u * .34); x.lineTo(X + u * .16, Y + u * .58); x.stroke(); });
      [[.4, -.5], [.57, .35], [.79, -.2]].forEach(([a, r]) => { x.save(); x.translate(a * w, gy - u * .02); x.rotate(r); x.strokeStyle = '#7a5230'; x.lineWidth = u * .035; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -u * .55); x.stroke(); x.fillStyle = '#f0e3cc'; x.beginPath(); x.moveTo(-u * .06, -u * .62); x.lineTo(0, -u * .42); x.lineTo(u * .06, -u * .62); x.fill(); x.restore(); }); }
    gr = x.createLinearGradient(0, gy, 0, h); gr.addColorStop(0, S.path); gr.addColorStop(1, mix(S.path, '#2b1512', .45)); x.fillStyle = gr; x.fillRect(0, gy - u * .03, w, h); x.fillStyle = S.gr; // 길은 비우고 가장자리만 풀
    for (let i = 0; i < w / 5; i++) { const X = i * 5 + Math.sin(i * 9) * 4, t = u * (.06 + .1 * Math.abs(Math.sin(i * 3.7))); x.beginPath(); x.moveTo(X - 3, gy); x.quadraticCurveTo(X, gy - t, X + Math.sin(i) * 4, gy - t * 1.5); x.quadraticCurveTo(X + 2, gy - t * .5, X + 3, gy); x.fill(); }
    if (S.z === 1) { x.strokeStyle = mix(S.gr, '#2b1512', .15); for (let i = 0; i < 16; i++) { const X = (i < 9 ? .3 + i * .012 : .66 + i * .008) * w; x.lineWidth = 2.5; x.beginPath(); x.moveTo(X, gy); x.quadraticCurveTo(X + 2, gy - u * .6, X + u * .1 * Math.sin(i * 2), gy - u * (.8 + .4 * Math.sin(i * 5))); x.stroke(); } }
    x.fillStyle = mix(S.path, '#2b1512', .5); for (let i = 0; i < 22; i++) { x.globalAlpha = .4; x.beginPath(); x.ellipse((Math.sin(i * 51) * .5 + .5) * w, gy + u * (.1 + .2 * (Math.sin(i * 7) * .5 + .5)), 3, 1.4, 0, 0, 7); x.fill(); } x.globalAlpha = 1;
    // 사람이 남긴 흔적: 달리는 길 뒤쪽 가장자리에만
    x.lineJoin = x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = u * .03; const P0 = (X, f) => { x.save(); x.translate(X * w, gy); x.scale(u, u); x.lineWidth = .03; f(); x.restore(); };
    if (S.z === 0) { P0(.25, () => { [[-.16, .5], [.16, -.5], [0, 1.57]].forEach(([a, r]) => { x.save(); x.translate(a * .4, -.05); x.rotate(r + 1.2); x.fillStyle = '#5a3a26'; x.beginPath(); x.roundRect(-.2, -.045, .4, .09, .04); x.fill(); x.stroke(); x.restore(); }); [-.24, -.1, .06, .22].forEach(a => { x.fillStyle = '#9a9488'; x.beginPath(); x.ellipse(a, .01, .08, .06, 0, 0, 7); x.fill(); x.stroke(); }); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = .05; x.beginPath(); x.moveTo(0, -.15); x.bezierCurveTo(.15, -.4, -.15, -.6, .05, -.95); x.stroke(); }); P0(.315, () => { x.fillStyle = '#e9dcc0'; x.beginPath(); x.arc(0, -.09, .1, 0, 3.15); x.closePath(); x.fill(); x.stroke(); }); }
    if (S.z === 2) P0(.34, () => [[-.18, -.11, 1, .1], [.06, -.1, 2, -.12], [-.05, -.3, 3, .3]].forEach(([X, Y, c, r]) => { x.save(); x.translate(X, Y); x.rotate(r); x.drawImage(tile(c, 24), -.11, -.11, .22, .22); x.restore(); }));
    return cv;
  }
  function river(ctx, b, x, gy, w, t, u, dir) { // 움직이는 물: 물결빛과 물가 거품
    const S = SCN[b]; if (S.z !== 1) return; g = ctx; g.lineCap = 'round';
    if (WATER.caustic) { g.lineWidth = Math.max(1.5, u * .035); g.strokeStyle = S.night ? '#cfe0ff' : '#ffffff'; for (let i = 0; i < 22; i++) { const d = ((i * .618) % 1), yy = gy - u * (.9 - d * .78), ln = u * (.12 + d * .4), q = ((i * 1.73 * u + t * u * (.15 + d * .45) * dir) % (w + u) + w + u) % (w + u) - u * .5; g.globalAlpha = (.18 + .3 * d) * (.55 + .45 * Math.sin(t * 2.2 + i * 1.7)); g.beginPath(); g.moveTo(x + q, yy); g.quadraticCurveTo(x + q + ln * .5, yy - u * .05, x + q + ln, yy); g.stroke(); } }
    if (WATER.foam) { g.fillStyle = '#ffffff'; g.globalAlpha = .6; for (let X = 0, i = 0; X < w; X += u * .2, i++) { const r = u * (.045 + .03 * Math.sin(i * 2.3 + t * 1.8)); g.beginPath(); g.ellipse(x + X, gy - u * .05 + Math.sin(t * 1.3 + i) * u * .015, r * 1.9, r * .7, 0, 0, 7); g.fill(); } g.globalAlpha = .75; g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.2, u * .03); for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x + w * .34 + i * u * .62 + u * .05, gy - u * .22, u * (.13 + .02 * Math.sin(t * 3 + i)), u * .035, 0, 0, 7); g.stroke(); } }
    g.globalAlpha = 1;
  }
  function weather(ctx, b, x, y, w, h, t, u) {
    const S = SCN[b]; g = ctx; if (S.ray) { g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 4; i++) { const X = x + w * (.35 + i * .13), a = .1 + .05 * Math.sin(t * .6 + i * 2), q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(255,240,190,${a * 1.6})`); q.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(X, y); g.lineTo(X + u * .5, y); g.lineTo(X - u * (1.1 - i * .2), y + h); g.lineTo(X - u * (2.1 - i * .2), y + h); g.fill(); } g.restore(); }
    if (b === 9) { const X = x + w * .46, gy = y + h - u * .35; [[-1.3, 2.05, .3], [-.7, 2.55, .22], [1.2, 2.1, .32], [.5, 3.3, .24], [-.2, .2, .2]].forEach(([a, c, s], i) => flame(X + a * u, gy - c * u, s * u * (1 + .12 * Math.sin(t * 9 + i * 2)))); }
    const n = S.w === 'rain' ? 46 : 16; if (!S.w) return;
    for (let i = 0; i < n; i++) { const a = Math.sin(i * 127.1) * .5 + .5, c = Math.sin(i * 311.7) * .5 + .5;
      if (S.w === 'rain') { const Y = ((c + t * (1.5 + a * .5)) % 1) * h, X = ((a * 1.3 - Y / h * .12 + 1) % 1) * w; g.strokeStyle = 'rgba(220,238,245,.5)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x + X, y + Y); g.lineTo(x + X - 3, y + Y + 13); g.stroke(); }
      else if (S.w === 'ember') { const Y = h - ((c + t * (.08 + a * .1)) % 1) * h, X = (a + Math.sin(t + i) * .02) * w; g.globalAlpha = Y / h; g.fillStyle = i % 2 ? '#ffb347' : '#ff6b35'; g.fillRect(x + X, y + Y, 2.5, 2.5); g.globalAlpha = 1; }
      else if (S.w === 'fly') { g.globalAlpha = .5 + .5 * Math.sin(t * 2 + i * 2); g.fillStyle = '#e9f58a'; g.beginPath(); g.arc(x + (a + Math.sin(t * .4 + i) * .03) * w, y + h * (.55 + c * .35 + Math.sin(t * .7 + i) * .02), 2, 0, 7); g.fill(); g.globalAlpha = 1; }
      else { const Y = ((c + t * .07) % 1) * h, X = ((a - t * .05 * (1 + c) + 10) % 1) * w; g.save(); g.translate(x + X, y + Y); g.rotate(t + i); g.fillStyle = i % 2 ? '#ffb34a' : '#e2663a'; g.beginPath(); g.ellipse(0, 0, 4, 2, 0, 0, 7); g.fill(); g.restore(); } }
  }
  // 도움말과 카드에 쓰는 작은 초상
  const pics = {};
  function portrait(id, o = {}) {
    const k = id + JSON.stringify(o), hero = !/^e\d/.test(id) && LOOK[id].tw > .58; if (pics[k]) return pics[k]; const cv = document.createElement('canvas'); cv.width = o.w || 200; cv.height = o.h || 200; const x = cv.getContext('2d'), L = LOOK[id], bigger = L.tw > .58, s = (o.s || (hero ? 122 : bigger ? 106 : 124)) * cv.height / 200; x.translate(cv.width * (o.x || .44), cv.height * .97); x.scale(o.flip ? -s : s, s); dt = .03;
    const st = { t: 0 }, sc = document.createElement('canvas').getContext('2d'); const pose = Object.assign({ t: 1, st, a: bigger ? .5 : .5, w: -.9, b: .5, draw: 1, br: 0 }, L.wp === 'bow' ? { w: -.15, a: .1 } : {}, o.p); for (let i = 0; i < 40; i++) { pose.t = i * .03; fig(sc, L, pose); } fig(x, L, pose); return pics[k] = cv.toDataURL();
  }
  window.Art = { fig, GAIT, stride, foot, WATER, river, LOOK, tile, COL, scene, weather, SCN, portrait, mix, flame: (c, x, y, s) => { g = c; flame(x, y, s); }, INK, set dt(v) { dt = v; }, clear() { for (const k in tiles) delete tiles[k]; } };
})();
