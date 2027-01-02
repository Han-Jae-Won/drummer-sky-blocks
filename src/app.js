/* 북잡이와 하늘블록 — 화면과 조작. 규칙은 core.js, 소리는 sound.js */
(function () {
  'use strict';
  const { ROWS, JUNK, MAXHP, RULE, CARDS, BATTLES, RELICS, CAMPS, Game, relicOffer, rng, offer, pairs, merge, startDeck, judge } = Core;
  const tr = Lang.tr;
  const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d'), hand = $('hand'), ov = $('ov');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

  // ---------- 조절판 숫자 ----------
  const BASE = { speed: 1, win: 1, shake: 1, stop: 3, lag: 0, bounce: 1 };
  const tune = Object.assign({}, BASE, window.__dev && store.get('bk-tune'));

  const HOT = '#ff8a3d', LOOK = Art.LOOK, UI = [['#1f5a4c', '#123a33'], ['#1d4a63', '#112c40'], ['#5a1f2b', '#33101a']];
  LOOK.e4b = Object.assign({}, LOOK.e4, { id: 0, c: '#d98a3a', hc: '#3a8a94' });
  const ATK = { hit: ['때리기', '방패병으로 막아'], toss: ['던지기', '방패 1개가 블록 1개를 막아'], row: ['방해 줄', '빈칸 하나만 메우면 사라져'], fire: ['불화살', '깃발병으로 다시 칠해'], pillar: ['기둥', '옆 칸을 채워 낮게 만들어'], big: ['큰 공격', '방패병을 이어서 쳐'] };

  // ---------- 카드 그림 ----------
  const P = (d, c = 'currentColor', w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const PIC = {
    spear: P('M22 12 10 24l12 12M10 24h28'), horse: P('M18 12 6 24l12 12M34 12 22 24l12 12M22 24h22'),
    shield: P('M36 16A15 15 0 1 0 39 27M37 6v11H26') + '<path d="M17 17h14v9c0 5-7 8-7 8s-7-3-7-8z" fill="currentColor"/>',
    bow: P('M36 16A15 15 0 1 0 39 27M37 6v11H26') + P('M17 30 30 18M30 18h-7M30 18v7', 'currentColor', 3.5),
    flag: P('M12 6v36') + '<path d="M12 8h26l-7 9 7 9H12z" fill="FLAG" stroke="currentColor" stroke-width="3"/>',
    cook: '<path d="M6 22h36c0 12-7 19-18 19S6 34 6 22z" fill="currentColor"/>' + P('M17 15c-3-4 3-5 0-9M27 15c-3-4 3-5 0-9', 'currentColor', 4),
    runner: '<rect x="7" y="14" width="18" height="25" rx="3" fill="none" stroke="currentColor" stroke-width="4"/><rect x="18" y="8" width="20" height="28" rx="3" fill="currentColor"/>' + P('M28 15v14M21 22h14', '#f4f4f1', 4),
    wood: '<g transform="rotate(-35 24 16)"><path d="M12 5h22v10H12z" fill="currentColor"/><path d="M20 15h6v16h-6z" fill="currentColor"/></g><path d="M4 34h12v11H4zM32 34h12v11H32z" fill="currentColor" opacity=".45"/><path d="M18 34h12v11H18z" fill="#ee6a2c" stroke="currentColor" stroke-width="2"/>',
    guan: '<path d="M4 8h40v6H4zM4 18h40v6H4z" fill="currentColor" opacity=".45"/>' + P('M10 46 34 14', 'currentColor', 5) + '<path d="M30 4c12 2 14 12 8 20-1-6-5-10-12-11z" fill="#ee6a2c"/>',
    zhao: '<path d="M4 6h40v6H4zM4 16h40v6H4z" fill="currentColor" opacity=".45"/>' + P('M8 44 40 10M30 10h10v10', '#ee6a2c', 5),
    huang: P('M14 6c20 6 20 30 0 36', 'currentColor', 5) + P('M14 6v36', 'currentColor', 2.5) + P('M6 24h36M34 16l8 8-8 8', '#ee6a2c', 5),
    zhang: '<path d="M4 26h40v6H4zM4 36h40v6H4z" fill="currentColor" opacity=".45"/>' + P('M38 4 14 46', '#ee6a2c', 7)
  };
  const RP = { // 보물 그림
    stick: P('M8 40 30 18', '#8a5a34', 6) + '<circle cx="34" cy="14" r="8" fill="#ffd15c" stroke="#2b1512" stroke-width="3"/>', pot: '<path d="M8 20h32l-4 18q-12 6-24 0z" fill="#4a4450" stroke="#2b1512" stroke-width="3"/>' + P('M5 20h38M18 12q-3-4 0-8M28 12q-3-4 0-8', '#2b1512', 4),
    mail: '<path d="M14 6 6 14l5 6v22h26V20l5-6-8-8-6 5h-8z" fill="#8fa3b0" stroke="#2b1512" stroke-width="3"/>' + P('M15 24h18M15 31h18', '#2b1512', 2.5), bell: '<path d="M24 6q13 2 13 20l4 8H7l4-8Q11 8 24 6z" fill="#efb22c" stroke="#2b1512" stroke-width="3"/><circle cx="24" cy="39" r="4.5" fill="#2b1512"/>',
    tea: '<path d="M12 18h22q4 20-11 21T12 18z" fill="#2f8f80" stroke="#2b1512" stroke-width="3"/>' + P('M34 22q9-1 7 7-2 5-9 5M12 24 4 17M17 12h12', '#2b1512', 3.5), hammer: P('M24 20v24', '#8a5a34', 7) + '<path d="M8 6h30l4 7-4 8H8z" fill="#8fa3b0" stroke="#2b1512" stroke-width="3"/>',
    seal: '<path d="M12 26h24v15H12z" fill="#d8432f" stroke="#2b1512" stroke-width="3"/><path d="M18 26q-5-20 6-20t6 20z" fill="#efb22c" stroke="#2b1512" stroke-width="3"/>', powder: '<path d="M6 18h36v24H6z" fill="#8a5a34" stroke="#2b1512" stroke-width="3"/>' + P('M6 30h36M24 18q0-10 10-11', '#2b1512', 3) + '<circle cx="36" cy="7" r="5" fill="#ff8a3d"/>',
    spy: '<path d="m6 10 12-4 12 4 12-4v32l-12 4-12-4-12 4z" fill="#fbe9c6" stroke="#2b1512" stroke-width="3"/>' + P('M14 30q6-10 10-4t9-8', '#2b1512', 2.5) + '<circle cx="34" cy="17" r="4.5" fill="#d8432f"/>' };
  const relicSvg = (k, s = 48) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true">${RP[k]}</svg>`, relicIm = {}; const relicImg = k => { if (!relicIm[k]) { relicIm[k] = new Image(); relicIm[k].src = 'data:image/svg+xml,' + encodeURIComponent(relicSvg(k, 96).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); } return relicIm[k]; };
  const art = (id, flip) => `<svg viewBox="0 0 48 48" aria-hidden="true"${flip ? ' style="transform:scaleX(-1)"' : ''}>${PIC[id].replace('FLAG', G ? Art.COL[G.weakColor] : '#d8432f')}</svg>`;
  const stars = n => n > 1 ? '★'.repeat(n - 1) : '';
  const tipOf = c => { const k = CARDS[c.id]; return k.tip; };

  // ---------- 상태 ----------
  const TURN = $('bTurn'); TURN.classList.add('dr'); // 돌리기는 오른쪽, 내리기는 맨 아래 가운데
  const setLang = v => { if (Voice.on) Voice.stop(); Lang.en = v; store.set('bk-lang', v ? 'en' : 'ko'); handKey = ''; TURN.lastChild.nodeValue = tr('돌리기'); document.title = tr('북잡이와 하늘블록'); };
  let G = null, run = null, mode = 'menu', gt = 0, T = 1, W = 1, kNext = 0, kEnd = 1, kSound = -2, last = 0, L = {}, dpr = 1;
  let titleOn = true, fx = [], vis = {}, freeze = 0, shakeA = 0, hint = '', hintT = 0, goal = null, goalN = -1, endAt = 0, fps = [], err = null;
  const now = () => performance.now() / 1000;
  const rand = (a, b) => a + Math.random() * (b - a), ease = t => 1 - (1 - t) * (1 - t), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // ---------- 배치 ----------
  function layout() {
    const w = innerWidth, h = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const bw = G ? G.W : 6, port = w < h * 1.05; let dw = 0, c, f, b, H, side;
    if (port) {
      const fh = Math.round(cl(h * .27, 140, 280)), hh = Math.round(cl(h * .17, 92, 150)), hintH = 30;
      c = Math.floor(Math.min((h - fh - hh - hintH - 26) / ROWS, (w - 116) / bw)); f = { x: 0, y: 0, w, h: fh };
      b = { x: Math.round((w - c * bw) / 2), y: fh + hintH + Math.max(0, (h - fh - hh - hintH - 26 - c * ROWS) / 2 | 0) };
      const hw = Math.min(w - 20, 560); H = { x: (w - hw) / 2, y: h - hh - 12, w: hw, h: hh }; side = (w - c * bw) / 2;
    } else {
      c = Math.floor(Math.min((h - 24) / ROWS, w * .36 / bw)); side = cl(w * .085, 64, 110); b = { x: Math.round(side), y: Math.round((h - c * ROWS) / 2) };
      const rx = Math.round(side * 2 + c * bw), rw = w - rx, hh = Math.round(cl(h * .31, 112, 220)); f = { x: rx, y: 0, w: rw, h: h - hh - 62 };
      dw = Math.round(cl(rw * .15, 58, 110)); const hw = Math.min(rw - 32 - dw, 640); H = { x: rx + (rw - hw - dw - 12) / 2, y: h - hh - 14, w: hw, h: hh };
    }
    L = { w, h, port, c, f, b, H, side, bw: c * bw, hx: port ? w / 2 : f.x + f.w / 2, hy: port ? f.h + 15 : f.h + 24, u: Math.min((f.h - 40) / 4.7, f.w / 10.5) }; sprites = {}; Art.clear();
    Object.assign(hand.style, { left: H.x + 'px', top: H.y + 'px', width: H.w + 'px', height: H.h + 'px' });
    // 오른쪽 돌리기 버튼 위에 도움 카드를 얹는다. 쉬기는 체력 막대 사이
    const bs = Math.min(84, side - 8), place = (el, x, y, w, hh) => Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' }), bot = b.y + c * ROWS, dh = port ? 76 : 84;
    place($('bPause'), f.x + f.w / 2 - 21, f.w < 560 ? 54 : 8, 42, 42);
    if (port) { const rx = b.x + L.bw + side / 2 - bs / 2 + 1; place(TURN, rx, bot - dh, bs, dh); L.sideRect = [rx, bot - dh - 126, bs, 118]; }
    else { const rx = H.x + H.w + 12, sh = Math.round(H.h * .56); L.sideRect = [rx, H.y, dw, sh]; place(TURN, rx, H.y + sh + 8, dw, H.h - sh - 8); }
    placeSide();
  }
  function placeSide() { const el = hand.children[2]; if (el && L.sideRect) Object.assign(el.style, { left: L.sideRect[0] + 'px', top: L.sideRect[1] + 'px', width: L.sideRect[2] + 'px', height: L.sideRect[3] + 'px' }); }

  // ---------- 손패 ----------
  let handKey = '';
  function drawHand() {
    const key = G.hand.map(c => c.id + c.lv).join() + G.weakColor; if (key === handKey) return; const old = handKey.split(','); handKey = key;
    // 맨 아래는 왼쪽 이동 / 내리기 / 오른쪽 이동, 돌리기 카드는 오른쪽 버튼, 도움 카드는 그 위에
    const paint = (el, c, i, dir, label, pic) => {
      const k = CARDS[c.id];
      el.className = 'card s' + i + (i === 2 ? ' side' : '') + (k.weak ? '' : ' strong') + (c.lv > 1 ? ' star' : ''); el.dataset.i = i; el.dataset.dir = dir;
      el.innerHTML = `<div class="top j">${label}${stars(c.lv)}<em>${k.weak ? '+' + (c.lv + (c.id === 'runner' ? 1 : 0)) : c.id === 'zhao' ? '' : '0'}</em></div><div class="pic">${pic}</div><div class="tip">${label === k.name ? (k.weak ? tipOf(c) : tipOf(c) + (easy ? '' : ' <span class="sub">위험!</span>')) : k.name + ' · ' + tipOf(c)}</div>` +
        `<button class="tap" data-d="${dir}" aria-label="${label}: ${k.name} ${k.tip}"></button>`; Lang.dom(el);
    };
    G.hand.forEach((c, i) => {
      let el = hand.children[i]; const same = (old[i] || '').replace(/\d$/, '') === c.id && old[i] && i < 2;
      if (!el) { el = document.createElement('div'); hand.append(el); el.addEventListener('pointerdown', tapCard); }
      const man = `<img src="${Art.portrait(c.id)}" alt="">`;
      if (i === 0) paint(el, c, 0, -1, '◀ 왼쪽 이동', art(c.id) + man);
      else if (i === 1) { el.className = 'card s1 dropcard'; el.dataset.i = 'drop'; el.dataset.dir = 0; el.innerHTML = `<div class="top j">↓ 내리기</div><div class="pic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3h4v9h5l-7 7-7-7h5zM4 20h16v2H4z" fill="#d96c1e"/></svg></div><div class="tip">자리가 맞으면 바로 놓기</div><button class="tap" data-d="0" aria-label="내리기: 자리가 맞으면 바로 놓기"></button>`; Lang.dom(el); }
      else paint(el, c, 2, 0, CARDS[c.id].name, man + art(c.id));
      if (!same) el.classList.add('pop');
    });
    { const c1 = G.hand[1], k1 = CARDS[c1.id]; TURN.className = 'btn dr' + (k1.weak ? '' : ' strong'); TURN.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.8 3.8v4.4h-4.4" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>${tr('돌리기')}<small>${tr(k1.name)} · ${tr(tipOf(c1))}</small>`; TURN.setAttribute('aria-label', tr('돌리기') + ': ' + tr(k1.name) + ' ' + tr(tipOf(c1))); }
    let rel = hand.children[3]; const c0 = G.hand[0], same0 = (old[0] || '').replace(/\d$/, '') === c0.id && old[0];
    if (!rel) { rel = document.createElement('div'); hand.append(rel); rel.addEventListener('pointerdown', tapCard); }
    paint(rel, c0, 0, 1, '오른쪽 이동 ▶', `<img src="${Art.portrait(c0.id)}" alt="">` + art(c0.id, 1));
    if (!same0) rel.classList.add('pop');
    placeSide();
  }
  function tapCard(e) { const b = e.target.closest('.tap'); if (!b) return; e.preventDefault(); if (e.currentTarget.dataset.i === 'drop') { Sound.start(); drop(); return; } useCard(+e.currentTarget.dataset.i, +b.dataset.d, e.timeStamp, 0, e.currentTarget); }
  let easy = store.get('bk-easy') !== 0, queue = null; // 쉬운 조작: 처음부터 켜져 있다
  function useCard(i, dir, ts, wait, elArg) {
    if (mode !== 'play' || G.over) return; Sound.start();
    if (easy && G.acted && !wait) { queue = [i, dir]; return; } // 너무 빨리 눌렀으면 다음 북에 나간다
    let grade; const t = gt + Math.max(-.05, Math.min(.05, (ts - last) / 1000)) - tune.lag, off = t - Math.round(t / T) * T; grade = wait ? 'good' : judge(Math.abs(off), W);
    if (!wait && Math.round(t / T) < Math.max(1, kNext - 1)) return; if (easy && grade === 'miss') grade = 'soft'; if (G.show) return showTap(i, dir, grade, off, elArg);   // 예비 박에는 치지 않는다
    const el = elArg || (i === 1 ? TURN : hand.children[i]);
    const id0 = G.hand[i].id, p0 = snap(); if (!G.play(i, dir, grade)) return; cardFx(el, i, id0, grade, p0);
    vis.drum = now(); if (!CARDS[id0].weak) vis.heroId = id0; vis.grade = { s: grade === 'perfect' ? '딱!' : grade === 'good' ? '좋아!' : grade === 'soft' ? '괜찮아' : off < 0 ? '빨라!' : '늦어!', ok: grade !== 'miss' && grade !== 'soft', t: now() };
    handle(); drawHand(); el.classList.remove('pop', 'bad'); void el.offsetWidth; el.classList.add(grade === 'miss' ? 'bad' : 'pop');
  }
  // ---------- 카드마다 다른 움직임 ----------
  const snap = () => ({ n: G.count, cs: G.cells(G.p).map(q => [L.b.x + q[0] * L.c, L.b.y + q[1] * L.c]), c: G.p.c, x: G.p.x, y: G.p.y });
  const mid = cs => [cs.reduce((a, q) => a + q[0], 0) / cs.length + L.c / 2, cs.reduce((a, q) => a + q[1], 0) / cs.length + L.c / 2];
  const FACES = {}; const faceOf = id => { if (!FACES[id]) { FACES[id] = new Image(); FACES[id].src = Art.portrait(id); } return FACES[id]; };
  function cardFx(el, i, id, grade, p0) {
    const r = el.getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height * .42, c = L.c, weak = CARDS[id].weak;
    if (grade === 'miss') { Fx.shards(X, Y, 8, ['#8a7f86', '#5e5560'], { v: 200, up: 120, s: 8, d: .5 }); return; }
    const top = grade === 'perfect', gold = top ? '#ffd15c' : '#fff3dc', [mx, my] = mid(p0.cs), COL = Art.COL[p0.c];
    Fx.ring(X, Y, r.width * .2, r.width * (top ? .95 : .7), gold, .38, top ? 9 : 6); Fx.sparks(X, Y, top ? 16 : 8, gold, { v: 420, d: .4 }); if (top) Fx.ring(X, Y, r.width * .1, r.width * .6, HOT, .3, 5, 1, .07);
    if (!weak) { fx.push({ k: 'cutin', id, t: now(), d: .62 }); Fx.sparks(X, Y, 20, HOT, { v: 620, d: .5, w: 4 }); return; }
    const n = Math.min(7, G.streak - 1); Fx.fly(faceOf(id), X, Y, fieldX(qx(Math.max(0, n))), ground() - L.u * .8, Math.max(34, L.u * 1.1), gold, .3, () => { const gx = fieldX(qx(Math.max(0, n))); for (let j = 0; j < 5; j++) fx.push({ k: 'dust', t: now(), d: rand(.25, .5), x: qx(Math.max(0, n)), y: .1, vx: rand(-1.5, 1.5), vy: rand(1, 2.5), s: rand(.07, .15) }); Fx.ring(gx, ground(), 4, L.u * .7, gold, .3, 4, .28); });
    if (p0.n === G.count && (id === 'spear' || id === 'horse')) { const dx = (G.p.x - p0.x) * c, d = Math.sign(dx); if (dx) { const m = Math.abs(G.p.x - p0.x); for (let j = 0; j < m; j++) Fx.trail(p0.cs.map(q => [q[0] + d * j * c, q[1]]), c, j ? COL : '#fff3dc', .18 + j * .05, d * c * .5); p0.cs.forEach(q => { for (let j = 0; j < 2; j++) Fx.sparks(q[0] + c / 2, q[1] + c * rand(.2, .8), 1, '#fff3dc', { v: 300 + m * 60, a0: d > 0 ? 3.0 : -.14, a1: d > 0 ? 3.28 : .14, d: .25, g: 0, l: .1 }); }); if (m > 1) { const e = d > 0 ? Math.max(...p0.cs.map(q => q[0])) + dx + c : Math.min(...p0.cs.map(q => q[0])) + dx; Fx.shards(e, my, 8, ['#fff3dc', COL], { a0: d > 0 ? 2 : -1.1, a1: d > 0 ? 4.2 : 1.1, v: 240, s: 8, d: .4 }); shakeA = Math.max(shakeA, .3); } } }
    else if (id === 'shield' || id === 'bow') { Fx.slash(mx, my, c * 1.9, -2.6, 1.2, gold, .3, .3); Fx.slash(mx, my, c * 1.9, .55, 4.3, COL, .3, .3); Fx.trail(p0.cs, c, COL, .2); }
    else if (id === 'flag') { const w = Art.COL[G.weakColor]; Fx.ring(mx, my, c * .4, c * 2.8, w, .45, 10); Fx.sparks(mx, my, 18, w, { v: 380, d: .5, g: 60 }); for (let j = 0; j < 3; j++) Fx.ring(mx, my, 2, c * (1.4 + j * .5), '#fff3dc', .35, 3, 1, j * .06); }
    else if (id === 'cook') { const bx = fieldX(.8), by = ground() - L.u; for (let j = 0; j < 7; j++) Fx.shards(X + rand(-20, 20), Y, 1, ['#ffffff', '#fff3dc'], { a0: -2, a1: -1.2, v: 150, s: 13, g: -60, d: .8 }); Fx.gather(bx, by, L.u * 1.5, 14, '#8ff0a0', .55); Fx.ring(bx, by, L.u * .2, L.u * 1.3, '#8ff0a0', .6, 6, 1, .3); }
    else if (id === 'runner') [...hand.children].forEach(el2 => { const q = el2.getBoundingClientRect(); Fx.shards(q.left + q.width / 2, q.top + q.height / 2, 5, ['#fff3dc', '#e9d3a4', '#ffffff'], { v: 260, up: 160, s: 16, f: 70, g: 420, d: 1 }); });
    else if (id === 'wood') { Fx.shards(mx, my, 14, ['#c98a4a', '#e6b878', '#7c4a22'], { v: 300, up: 100, s: 10, sx: c, d: .6 }); Fx.sparks(mx, my + c, 10, '#ffd15c', { v: 360, a0: 3.3, a1: 6.1 }); }
  }
  // ---------- 중간 사건: 북 놀이와 일기토 ----------
  function showTap(i, dir, grade, off, elArg) {
    const w = G.show; if (!G.play(i, dir, grade)) return; const el = elArg || (i === 1 ? TURN : hand.children[i]), r = el.getBoundingClientRect(), last = w.got[w.i], ok = last > 0, x = L.b.x + L.bw / 2, y = L.b.y + L.c * 5.4; vis.drum = now(); vis.grade = { s: ok ? grade === 'perfect' ? '딱!' : '좋아!' : '아차!', ok, t: now() };
    if (ok) { Fx.sparks(r.left + r.width / 2, r.top + r.height * .4, 10, '#ffd15c', { v: 420 }); Fx.ring(x, y, L.c, L.c * (grade === 'perfect' ? 4 : 2.8), grade === 'perfect' ? '#ffd15c' : '#fff3dc', .4, 10); Fx.sparks(x, y, grade === 'perfect' ? 22 : 12, HOT, { v: 620, d: .45, w: 4 }); if (w.k === 'duel') { const X = fieldX(enemyX() - .6), Y = ground() - L.u * 1.1; Fx.slash(X, Y, L.u * 1.5, [-2.3, 2.4, -.4][i], [.9, -.7, 2.6][i], i === 1 ? '#9fe0ff' : '#ffd15c', .3, .4, i === 2 ? 1 : -1); vis.duel = now(); } }
    handle(); el.classList.remove('pop', 'bad'); void el.offsetWidth; el.classList.add(ok ? 'pop' : 'bad');
  }
  // 보드를 손가락으로: 좌우로 쓸면 밀기, 톡 치면 돌리기, 아래로 쓸면 내리기
  let touch = null; cv.addEventListener('pointerdown', e => { if (mode !== 'play') return; const { b, c } = L; if (e.clientX < b.x - 24 || e.clientX > b.x + L.bw + 24 || e.clientY < b.y - 10 || e.clientY > b.y + c * ROWS + 10) return; e.preventDefault(); touch = { x: e.clientX, y: e.clientY, ts: e.timeStamp, n: 0, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (_) { } if (G.show) { useCard(Math.max(0, Math.min(2, (e.clientX - b.x) / L.bw * 3 | 0)), 1, e.timeStamp); touch = null; } });
  cv.addEventListener('pointermove', e => { if (!touch || e.pointerId !== touch.id) return; const dx = e.clientX - touch.x, dy = e.clientY - touch.y, s = Math.max(22, L.c * .8); if (Math.abs(dx) > s && Math.abs(dx) > Math.abs(dy)) { useCard(0, Math.sign(dx), e.timeStamp); touch.x = e.clientX; touch.y = e.clientY; touch.n++; } else if (dy > s * 2 && !touch.n) { drop(); touch = null; } });
  cv.addEventListener('pointerup', e => { if (touch && !touch.n && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) < 16) useCard(1, 0, touch.ts); touch = null; }); cv.addEventListener('pointercancel', () => touch = null);
  let dropAt = 0;
  function drop() { if (G && G.show) return; if (mode !== 'play' || G.over || gt < .5 * T || now() - dropAt < .18) return; dropAt = now(); const p0 = snap(), gy = (G.ghost().y - G.p.y) * L.c, xs = [...new Set(p0.cs.map(q => q[0]))]; xs.forEach(x => { const ys = p0.cs.filter(q => q[0] === x).map(q => q[1]); Fx.beam(x + L.c / 2, Math.min(...ys), Math.max(...ys) + gy + L.c, L.c * .86, Art.COL[p0.c]); Fx.shards(x + L.c / 2, Math.max(...ys) + gy + L.c, 4, ['#fff3dc', Art.COL[p0.c], '#b9a58c'], { a0: 3.5, a1: 5.9, v: 260, s: 7, d: .45 }); }); vis.kick = now(); G.drop(); handle(); drawHand(); }
  TURN.addEventListener('pointerdown', e => { e.preventDefault(); useCard(1, 0, e.timeStamp, 0, TURN); });
  $('bPause').addEventListener('click', pause);
  // ---------- 음성 조작 ----------
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2" width="7" height="12" rx="3.5" fill="#2b1512"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" stroke="#2b1512" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>';
  const micBtn = word => `<button class="alt mic${Voice.on ? ' on' : ''}" id="mic" aria-label="음성 조작" aria-pressed="${Voice.on}">${word ? (Voice.on ? '음성 끄기' : '음성 켜기') : MIC}</button>`, HEARD = { left: '왼쪽', right: '오른쪽', turn: '돌려', drop: '내려', card: '카드', one: '하나', two: '둘', three: '셋', hit: '둥!' };
  const MICSAY = { on: '듣고 있어! 왼쪽, 오른쪽, 돌려, 내려, 카드라고 말해 봐.', off: '음성 조작을 껐어.', none: '이 화면은 말을 알아듣지 못해. 크롬 브라우저로 열어 줘.', no: '여기서는 마이크를 쓸 수 없어. 크롬 브라우저로 열고 마이크를 허락해 줘.', nomic: '마이크를 찾지 못했어.', net: '말 알아듣기에 연결하지 못했어. 인터넷을 확인해 줘.' };
  let spoken = [], micOld = null;
  const micState = k => { const m = ov.querySelector('#snd'), b = $('mic'); if (m) m.textContent = tr(MICSAY[k]); if (b) { const live = k === 'on'; b.classList.toggle('on', live); b.setAttribute('aria-pressed', live); if (!b.querySelector('svg')) b.textContent = tr(live ? '음성 끄기' : '음성 켜기'); } if (k === 'on') { if (micOld === null) { micOld = Sound.music; Sound.music = Math.min(Sound.music, .3); } } else if (micOld !== null) { Sound.music = micOld; micOld = null; } const v = $('vM'); if (v) v.value = Sound.music; if (G && mode === 'pause') retime(); };
  const micOn = () => on('#mic', () => { Sound.start(); Voice.on ? Voice.stop() : Voice.start(hear, micState); });
  function hear(k) { // 알아들은 말 하나
    if (mode === 'play' && !G.over) {
      if (k === 'pause') return pause(); if (HEARD[k] && !G.show) say(HEARD[k], .7);
      if (G.show) { const i = { left: 0, one: 0, two: 1, turn: 1, right: 2, three: 2, card: 2, hit: 1 }[k]; if (i !== undefined) spoken = [[i, 0]]; return; }
      const a = { left: [0, -1], right: [0, 1], turn: [1, 0], card: [2, 0], drop: 'drop' }[k]; if (a && spoken.length < 6) spoken.push(a); return;
    }
    if (mode === 'play') return; const p = [...ov.querySelectorAll('button.pick')], i = { one: 0, left: 0, two: 1, three: 2, right: p.length - 1 }[k]; if (p.length && p[i === 1 && p.length === 1 ? 0 : i]) return p[i].click(); if (k === 'go') { const b = ov.querySelector('.go'); if (b) b.click(); }
  }
  function speakBeat(ms) { // 말은 늦게 알아들으니, 다음 북에 하나씩 좋은 박자로 친다
    if (!spoken.length || G.over) return; if (spoken[0] === 'drop') { spoken.shift(); drop(); return; } if (G.acted) return; const q = spoken.shift(); handle(); useCard(q[0], q[1], ms, 1);
  }
  const retime = () => { const o = T; setTempo(); gt *= T / o; };
  addEventListener('keydown', e => {
    const k = e.code; if (k === 'Escape' || k === 'KeyP') { mode === 'play' ? pause() : mode === 'pause' && resume(); return; }
    if (mode !== 'play' || e.repeat) return;
    const m = { ArrowLeft: [0, -1], KeyA: [0, -1], ArrowRight: [0, 1], KeyD: [0, 1], ArrowUp: [1, 0], KeyW: [1, 0], Space: [2, 0], KeyX: [2, 0] }[k];
    if (m) { e.preventDefault(); useCard(m[0], m[1], e.timeStamp); } else if (k === 'ArrowDown' || k === 'KeyS') { e.preventDefault(); drop(); }
  });
  document.addEventListener('visibilitychange', () => document.hidden && mode === 'play' && pause());
  addEventListener('resize', layout);

  // ---------- 전장 좌표: 1칸(u) = 1m ----------
  const ground = () => L.f.y + L.f.h - L.u * .35;
  const fieldX = m => L.f.x + m * L.u, fieldW = () => L.f.w / L.u;
  const qx = i => 2.75 + (i % 4) * .62 + (i >= 4 ? .3 : 0);
  const enemyX = () => fieldW() - 1.7 + (1 - vis.hp / G.ehpMax) * .5 + vis.kx;
  const enemySize = () => vis.giant ? 4.1 : G.cfg.size || 2.5;
  const cellXY = (x, y) => [L.b.x + (x + .5) * L.c, L.b.y + (y + .5) * L.c];

  // ---------- 규칙에서 온 일을 화면과 소리로 ----------
  function say(s, sec = 2.4) { hint = s; hintT = now() + sec; }
  function nextHit() { let t = Math.ceil(gt / T) * T - gt; if (t < .42) t += T; return now() + t; }
  function handle() {
    for (const e of G.take()) switch (e.t) {
      case 'card':
        if (e.ok) { Sound.play('good', 0, G.streak); Sound.play('card', .02, e.id); if (e.weak) { vis.join = now(); vis.types.push(e.id); if (vis.types.length > 12) vis.types.shift(); if (e.up) { Sound.play('up', .05); vis.up = now(); Fx.ring(fieldX(1.2), ground(), L.u * .3, L.u * (2 + G.level), '#ffd15c', .6, 10, .25); Fx.sparks(fieldX(1.2), ground() - L.u * .5, 14 + G.level * 8, '#ffd15c', { v: 520, a0: 3.9, a1: 5.5, d: .6, g: 500 }); say(`병사가 모였다! 공격 ${G.mult}배`); } } }
        else { Sound.play('miss'); if (!e.weak) say('장수를 헛디뎠다! 방해 줄이 생겼어'); }
        run.taps++; if (e.ok) run.ok++; break;
      case 'show': fx.push({ k: 'intro', id: e.k === 'duel' ? 'e' + G.b : 'drum', name: e.k === 'duel' ? '일기토!' : '북 놀이!', sub: e.k === 'duel' ? '불 켜진 카드를 쳐!' : '아무 카드나 박자에!', t: now(), d: Math.max(1.3, 2.2 * T) }); Sound.play('roar', 0); say(e.k === 'duel' ? '적 장수가 덤볐다! 불 켜진 카드를 쳐' : '블록이 멈췄다! 신나게 북을 쳐', 3.5); break;
      case 'showHit': if (e.ok) { Sound.play('good', 0, e.i + 1); if (e.k === 'duel') Sound.play('block', .01); else Sound.play('slam', .01); if (e.up) Sound.play('up', .05); run.ok++; } else Sound.play('miss'); run.taps++; break;
      case 'showEnd': say(e.hit === e.n ? `모두 맞혔다! 덤으로 ${e.d}` : `${e.n}번 가운데 ${e.hit}번 맞혔다!`, 2.6); if (e.hit > e.n / 2) { Sound.play('line', 0, 1); Sound.play('shout', .1, 1); vis.party = now(); } break;
      case 'gift': { const [X, Y] = cellXY(e.x, e.y); Fx.beam(X, 0, Y, L.c, '#ffd15c', .6); Fx.ring(X, Y, 4, L.c * 2.5, '#ffd15c', .6, 9); Fx.sparks(X, Y, 20, '#ffe9a8', { v: 380, d: .6 }); Sound.play('up'); say('보물 상자다! 그 줄을 채우면 열려', 3.5); break; }
      case 'bomb': Sound.play('arrow'); say('다음 블록은 화약통! 쌓인 곳에 떨어뜨려', 3.5); break;
      case 'boom': { const [X, Y] = cellXY(e.x, e.y); Fx.ring(X, Y, L.c * .4, L.c * 4, '#ffd15c', .5, 16); Fx.ring(X, Y, L.c * .2, L.c * 2.6, '#ffffff', .3, 12); Fx.sparks(X, Y, 40, HOT, { v: 800, d: .6, w: 5 }); Fx.shards(X, Y, 16, ['#3b3440', '#6b5560', '#d8432f'], { v: 420, up: 150, s: 14, d: .9 }); e.cells.forEach(c => Fx.shards(...cellXY(c.x, c.y), 4, Art.COL[c.c], { v: 380, up: 120, s: L.c * .35 })); shakeA = 1.2; vis.kick = now(); Sound.play('hit', 0, 1.1); Sound.play('crack', .03); if (e.d) say(`펑! 화약통이 ${e.d}만큼 날렸다`); break; }
      case 'loot': { const [X, Y] = cellXY(e.x, e.y); Fx.shards(X, Y, 22, ['#ffd15c', '#efb22c', '#fff3dc'], { v: 420, up: 260, s: 11, d: 1 }); Fx.sparks(X, Y, 20, '#ffe9a8', { v: 500 }); Sound.play('heal', .05); Sound.play('up', .1); say({ hp: '상자에 밥이 가득! 체력 +5', guard: '상자에 방패가! 방패 +3', streak: '상자에서 북소리가! 연속 5' }[e.k], 3); break; }
      case 'spawn': queue = null; spoken = []; vis.py = G.p.y - .9; vis.px = G.p.x; break;
      case 'lock': if (now() - (vis.slam || 0) > .05) Sound.play('lock'); e.cells.forEach(([x, y]) => fx.push({ k: 'pop', x, y, t: now(), d: .18 })); break;
      case 'slam': vis.slam = now(); Sound.play('slam'); break;
      case 'charge': charge(e); break;
      case 'giantOut': vis.giantGo = vis.lastHit; break;
      case 'arrow': fx.push({ k: 'arrow', t: now(), d: .28 }); Sound.play('arrow'); break;
      case 'poke': { const d = e.d, hp = e.hp; if (!d) { num('막혔다', enemyX() - .8, 2.6, .7); break; } fx.push({ k: 'later', t: now(), d: .28, end() { vis.hp = hp; vis.kv += 1.2; num('-' + d, enemyX(), enemySize(), .7); } }); break; }
      case 'heal': if (e.n) { for (let i = 0; i < 8; i++) Fx.shards(fieldX(rand(.3, 1.6)), ground() - rand(0, .8) * L.u, 1, ['#8ff0a0', '#d8ffd8'], { a0: -1.8, a1: -1.3, v: 110, g: -40, s: 9, d: .9 }); num('+' + e.n, 1.1, 2.3, .8, '#a8f0b0'); Sound.play('heal'); } break;
      case 'windup': vis.wind = e.cd; Fx.gather(fieldX(enemyX() - .5), ground() - enemySize() * L.u * .75, L.u * 1.8, 16, e.cd === 1 ? '#ff5a30' : '#ffb04a', T * .8); if (e.cd === 3) Sound.play('warn'); break;
      case 'struck': struck(e); break;
      case 'junk': shakeA = .6; for (let i = 0; i < G.W; i++) Fx.shards(...cellXY(i, ROWS - 1), 2, ['#8a7f86', '#5e5560'], { a0: 3.6, a1: 5.8, v: 260, s: 9 }); vis.hurt = now(); break;
      case 'toss': Sound.play('toss'); e.ys.forEach((y, i) => fx.push({ k: 'throw', x: e.x, y, t: now(), d: .34 + i * .06, end() { fx.push({ k: 'pop', x: e.x, y, t: now(), d: .2 }); Sound.play('lock'); } })); break;
      case 'burn': e.cells.forEach(([x, y]) => { fx.push({ k: 'burn', x, y, t: now(), d: .6 }); const [X, Y] = cellXY(x, y); Fx.sparks(X, Y, 6, '#ffb04a', { v: 200, a0: 3.9, a1: 5.5, g: -200, d: .7 }); Fx.beam(X, 0, Y, L.c * .4, '#ff7a2a', .2); }); Sound.play('fire'); if (e.cells.length) say('불화살! 약점 색이 타 버렸다'); break;
      case 'flow': vis.flow = now(); Sound.play('splash'); break;
      case 'saved': shakeA = .9; for (let i = 0; i < 5; i++) Fx.ring(L.b.x + L.bw / 2, L.b.y + L.c * 3, L.c, L.bw * .8, '#fff3dc', .5, 8, .3, i * .07); say('병사들이 천장을 받쳤다! 체력 -2', 3); Sound.play('block'); for (let y = 6; y < ROWS; y++) fx.push({ k: 'flash', y, t: now(), d: .4 }); break;
      case 'tired': if (e.n < .5) say('적이 지쳤다! 더 크게 밀린다', 3); vis.tired = 1; break;
      case 'crack': vis.crack = now(); shakeA = 1.1; Fx.shards(fieldX(enemyX() - 1.6), ground() - L.u * 1.4, 30, ['#f7d774', '#e0982a', '#8f5416', '#7c1f22'], { v: 460, up: 200, s: 18, sy: L.u, d: 1.1 }); Fx.sparks(fieldX(enemyX() - 1.6), ground() - L.u * 1.4, 26, '#ffe9a8', { v: 700, d: .5 }); Fx.ring(fieldX(enemyX() - 1.6), ground() - L.u * 1.4, L.u * .3, L.u * 2.6, '#ffd15c', .5, 12); Sound.play('crack'); say('방패가 깨졌다! 지금 돌격', 3); for (let i = 0; i < 14; i++) fx.push({ k: 'dust', t: now(), d: rand(.4, .8), x: enemyX() - 1.3, y: rand(.5, 3), vx: rand(-4, 2), vy: rand(1, 6), s: rand(.08, .2), c: i % 2 ? '#f7d774' : '#e0982a' }); break;
      case 'tempo': { fx.push({ k: 'cutin', id: 'e' + G.b, foe: 1, t: now() + .25, d: 1 }); const o = T; setTempo(); gt *= T / o; say('장수가 화났다! 북이 빨라진다', 3); Sound.play('roar', .3); break; }
      case 'win': vis.party = Math.max(now(), vis.lastHit || 0) + .1; endAt = Math.max(now(), vis.lastHit || 0) + .05; break;
      case 'lose': endAt = now() + .5; Sound.play('lose'); break;
    }
  }
  function charge(e) { // 채운 줄의 칸이 날아가 병사가 되고, 다음 북소리에 적을 들이받는다
    const t0 = now(), th = nextHit(), n = e.cells.length, q = Math.min(8, vis.q | 0); vis.lastHit = th; vis.q = e.hero ? vis.q : 0;
    e.rows.forEach((y, i) => { fx.push({ k: 'flash', y, t: t0, d: .3 }); const cy = L.b.y + (y + .5) * L.c, mx = L.b.x + L.bw / 2; Fx.sparks(mx, cy, 10 + e.mult, '#fff3dc', { v: 900, a0: -.12, a1: .12, d: .35, g: 0, l: .08, w: 4 }); Fx.sparks(mx, cy, 10 + e.mult, '#fff3dc', { v: 900, a0: 3.02, a1: 3.26, d: .35, g: 0, l: .08, w: 4 }); });
    e.cells.forEach(c => { const [X, Y] = cellXY(c.x, c.y); Fx.shards(X, Y, 3 + (e.mult > 3 ? 2 : 0), [Art.COL[c.c] || '#8a7f86', Art.mix(Art.COL[c.c] || '#8a7f86', '#ffffff', .45)], { v: 300, up: 180, s: L.c * .34, d: .8 }); }); if (e.cells.length) { const [X, Y] = cellXY(G.W / 2 - .5, e.rows[0] ?? 8); Fx.ring(X, Y, L.c, L.bw * (.7 + e.mult * .05), e.mult > 3 ? '#ffd15c' : '#fff3dc', .45, 8 + e.mult, .5); } vis.kick = t0; shakeA = Math.max(shakeA, .35 + e.mult * .03);
    const units = e.cells.map((c, i) => ({ c: c.c, id: ['', 'r', 'b', 'y', 'spear', 'shield', 'spear'][c.c], from: cellXY(c.x, c.y), x: 2.8 + (i % 7) * .36 + (i / 7 | 0) * .17, j: Math.random() }));
    for (let i = 0; i < q; i++) units.push({ c: 0, id: vis.types[vis.types.length - q + i] || 'spear', x: qx(i), j: Math.random() }); if (!e.hero) vis.types = [];
    fx.push({ k: 'squad', t: t0, th, d: th - t0 + .55, units, mult: e.mult, hero: e.hero && vis.heroId }); Sound.play('line', 0, e.rows.length); Sound.play('shout', (th - t0) * .35, cl(e.mult / 6));
    for (let i = 1; i < 5; i++) Sound.play('step', (th - t0) * (.45 + i * .11)); // 발소리는 달린 거리에 맞춘다
    fx.push({ k: 'later', t: t0, d: th - t0, end() {
      const big = cl(.5 + e.mult * .1 + n * .02, .5, 1.3); freeze = now() + tune.stop * (1 + cl(e.mult / 4, 0, 1.6)) / 60; shakeA = Math.min(1.5, big * 1.15); vis.kv += 5 + big * 4; if (!e.giant && e.d) vis.kyv = 2.2 + e.mult * .55; vis.white = vis.punch = now(); vis.punchN = e.mult; impact(e.mult, big);
      Sound.play('hit', 0, big); if (!e.giant && !e.d) { num('방패에 막혔다', enemyX() - .8, 3, .9); say('약한 카드 5연속이면 방패가 깨져!', 3); } else if (!e.giant) { vis.hp = e.hp; fx.push({ k: 'num', s: (e.mult > 1 ? e.mult + '배! ' : '') + e.d, x: enemyX() - 1.1, y: Math.max(1.6, enemySize() * .62), size: 1.15 + e.mult * .13 + big * .25, c: e.mult > 3 ? '#ffd15c' : '#fff3dc', t: now(), d: 1.7 }); if (e.mult > 1) fx.push({ k: 'rays', x: enemyX() - .6, y: 1.3, n: e.mult, t: now(), d: .22 + e.mult * .03 }); }
      fx.push({ k: 'burst', x: enemyX() - .7, y: 1.1, s: .8 + big * .7, t: now(), d: .28 });
      for (let i = 0; i < 12; i++) fx.push({ k: 'dust', t: now(), d: rand(.3, .6), x: enemyX() - .6, y: rand(.2, 1.6), vx: rand(-3, 2), vy: rand(1, 5), s: rand(.1, .24) });
      if (e.giant) say('최강 장수가 밀려났다! 진짜 싸움 시작', 3); else if (e.mult > 1 && e.d) say(`${e.mult}배 돌격! ${e.d}만큼 밀어냈다`);
    } });
  }
  function impact(m, big) { // 들이받는 순간: 불꽃, 땅 고리, 갈라진 땅, 부러진 무기 조각
    const X = fieldX(enemyX() - .6), Y = ground(), u = L.u, hot = m > 3 ? '#ffd15c' : '#fff3dc'; Fx.sparks(X, Y - u * 1.2, 16 + m * 3, hot, { v: 520 + m * 50, d: .45, w: 3 + m * .3 }); Fx.sparks(X, Y - u, 10 + m, HOT, { v: 700, a0: 2.6, a1: 4.4, d: .4, w: 4 });
    Fx.ring(X, Y, u * .3, u * (1.8 + m * .35), hot, .5, 8 + m, .22); Fx.ring(X, Y - u * 1.1, u * .2, u * (1.1 + m * .18), '#ffffff', .25, 10); Fx.crack(X, Y + 2, u * (1 + m * .22), '#3a1a12'); Fx.shards(X, Y - u * .9, 8 + m * 2, ['#cfd8dc', '#8a5a34', '#d8432f', '#efb22c'], { v: 330 + m * 25, up: 200, s: 10, d: 1 });
    if (m > 1) Fx.slash(X, Y - u * 1.1, u * (1.3 + m * .12), -2.3, .9, hot, .3, .4, -1); if (m > 3) Fx.slash(X, Y - u * 1.1, u * 1.9, 2.4, -.7, HOT, .34, .4, -1); if (m > 7) fx.push({ k: 'rush', t: now(), d: .5 });
  }
  function struck(e) { strikeFx(e); vis.swing = now(); vis.wind = 0; if (e.d) { shakeA = .7; vis.hurt = now(); num('-' + e.d, 1, 2.3, 1, '#ffb08a'); Sound.play('hurt'); } else { num('막았다', 1.2, 2.3, .8); Sound.play('block'); } }
  function strikeFx(e) { const u = L.u, X = fieldX(1.3), Y = ground() - u; if (e.d) { Fx.slash(X + u * .6, Y, u * 1.9, -1.9, 1.7, '#ff6a3c', .32, .42, -1); Fx.sparks(X, Y, 20, '#ffb08a', { v: 560, a0: 2.2, a1: 4.6, d: .4, w: 4 }); Fx.ring(X, ground(), u * .2, u * 2, '#ff6a3c', .45, 9, .22); Fx.shards(X, Y, 10, ['#d8432f', '#8c2219', '#fbe9c6'], { v: 320, up: 160, s: 10 }); } else { Fx.ring(X + u * .5, Y, u * .4, u * 1.5, '#9fe0ff', .4, 10); Fx.ring(X + u * .5, Y, u * .2, u * 1, '#ffffff', .25, 6); Fx.sparks(X + u * .6, Y, 22, '#ffe9a8', { v: 560, a0: -1.4, a1: 1.4, d: .4 }); } }
  function num(s, x, y, size, c) { fx.push({ k: 'num', s, x, y, size, c: c || '#fff3dc', t: now(), d: .9 }); }

  // ---------- 그리기 ----------
  const text = (s, x, y, size, c, al = 'center', edge, max) => { s = tr(s); g.font = `${size}px Jua,sans-serif`; if (max) { const w = g.measureText(s).width; if (w > max) size *= max / w; } g.font = `${size}px Jua,"Noto Sans KR",sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; if (edge) { g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * .2); g.strokeStyle = edge; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); };
  const cell = (x, y, c, s) => g.drawImage(Art.tile(c, s * dpr / 2), x, y, s, s);
  const pill = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); };
  const blinks = {}; const blink = (id, t) => { const b = blinks[id] || (blinks[id] = t + 1); if (t > b + .13) blinks[id] = t + rand(1.4, 4.6); return t > b; };
  // 병사는 한 번 그려 두고 꺼내 쓴다(달리기 16장, 서기 1장)
  let sprites = {}; const RUN = 16, SOLD = 1.22, stepOf = id => Art.stride(KIND[id] || LOOK[id] || {}, 'charge') * SOLD; // 한 바퀴에 나아가는 거리(m)
  const sunSide = () => { const s = SC().sun; return s ? (s[0] > .3 ? 1 : -1) : 0; };
  const KIND = { r: Object.assign({}, LOOK.spear, { id: 0, c: '#d8432f', hc: '#e9967f' }), b: Object.assign({}, LOOK.spear, { id: 0, c: '#2f74cc', hc: '#9cc0ea' }), y: Object.assign({}, LOOK.spear, { id: 0, c: '#efb22c', hc: '#f7dc96' }) };
  function spr(id, f) {
    const k = id + f; if (sprites[k]) return sprites[k]; const s = L.u * SOLD * dpr, c = document.createElement('canvas'); c.width = Math.ceil(s * 3); c.height = Math.ceil(s * 2.3); const x = c.getContext('2d'); x.translate(c.width * .42, c.height * .97); x.scale(s, s);
    const run = f < 0 ? null : f / RUN * Math.PI * 2, bow = id === 'bow'; Art.fig(x, KIND[id] || LOOK[id], run === null ? { t: 1, a: .7, w: bow ? -.2 : -1.25, b: .6, draw: .3, bounce: SC().path, sun: sunSide(), sunc: SC().sun && SC().sun[2] } : { t: 1, run, lean: .2, a: .35 + Math.sin(run) * .2, w: bow ? -.2 : -.12, b: .2 - Math.sin(run) * .5, draw: 1, face: 'yell', bounce: SC().path, sun: sunSide(), sunc: SC().sun && SC().sun[2] }); return sprites[k] = c;
  }
  const SC = () => Art.SCN[G ? G.b : 9];
  function soldier(id, x, y, f, sc = 1, rot = 0) { const c = spr(id, f), w = c.width / dpr * sc, h = c.height / dpr * sc; g.save(); g.translate(fieldX(x), ground() - y * L.u); g.rotate(rot); g.drawImage(c, -w * .42, -h * .97, w, h); g.restore(); }
  function shadow(x, w, y = 0) { g.fillStyle = 'rgba(30,12,10,.28)'; g.beginPath(); g.ellipse(fieldX(x) - sunSide() * w * L.u * .3, ground() + 2, w * L.u * 1.15 * (1 - y * .3), L.u * .09, 0, 0, 7); g.fill(); }
  const stD = { t: 0 }, stE = { t: 0 }, stF = { t: 0 };
  function figAt(x, y, s, flip, look, pose) { g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); Art.fig(g, look, pose); g.restore(); }
  function drumBody(x, y, s, sq) { // 큰북: 붉은 옻칠 통, 가죽, 징
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.strokeStyle = Art.INK; g.lineWidth = .05;
    g.fillStyle = '#6b3a22'; g.beginPath(); g.moveTo(-.5, 0); g.lineTo(-.34, -.34); g.lineTo(-.22, -.34); g.lineTo(-.34, 0); g.moveTo(.5, 0); g.lineTo(.34, -.34); g.lineTo(.22, -.34); g.lineTo(.34, 0); g.fill(); g.stroke();
    g.translate(0, -.2); g.scale(1 + sq, 1 - sq); const q = g.createLinearGradient(-.6, 0, .6, 0); q.addColorStop(0, '#8c2219'); q.addColorStop(.4, '#d8432f'); q.addColorStop(1, '#7c1d17'); g.fillStyle = q; g.beginPath(); g.moveTo(-.48, -.72); g.quadraticCurveTo(-.68, -.36, -.48, 0); g.quadraticCurveTo(0, .16, .48, 0); g.quadraticCurveTo(.68, -.36, .48, -.72); g.closePath(); g.fill(); g.stroke();
    g.save(); g.translate(0, -.33); g.scale(1, 1.05); [['#efb22c', 0], ['#2f74cc', 2.1], ['#fff3dc', 4.2]].forEach(([c, a]) => { g.save(); g.rotate(a + .4); g.fillStyle = c; g.beginPath(); g.arc(0, 0, .2, 0, 2.1); g.quadraticCurveTo(-.02, .1, 0, 0); g.fill(); g.restore(); }); g.beginPath(); g.arc(0, 0, .2, 0, 7); g.lineWidth = .035; g.stroke(); g.restore();
    g.lineWidth = .05; g.fillStyle = '#fbe9c6'; g.beginPath(); g.ellipse(0, -.74, .5, .15, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#efb22c'; for (let i = 0; i < 7; i++) { const a = .25 + i * .44; g.beginPath(); g.arc(Math.cos(a) * .5, -.66 + Math.sin(a) * .14, .03, 0, 7); g.fill(); } g.restore();
  }
  function drummer(t, ph) {
    const u = L.u, x = fieldX(.72), y = ground(), since = t - vis.drum, hit = since < .2 ? 1 - since / .2 : 0, hurt = t - vis.hurt < .35, s = u * 1.42;
    const lift = ease(cl(1 - Math.abs(ph - .5) * 2)), k = hit ? .1 : lift, joy = G.over === 'win' && t > endAt, face = hurt ? 'hurt' : joy ? 'joy' : vis.grade && t - vis.grade.t < .35 && vis.grade.ok ? 'joy' : 'ok'; // 어깨 → 팔 → 북채 순서로 늦게 따라온다
    const late = ease(cl(1 - Math.abs(((ph + .93) % 1) - .5) * 2)); shadow(.75, .45); shadow(1.62, .7);
    figAt(x, y, s, 0, LOOK.drum, { t, st: stD, br: Math.sin(t * 2), blink: blink('d', t), look: Math.sin(t * .6), head: -.05 + lift * .08 - hit * .1, face, lean: hurt ? -.2 : .04 + (hit ? .05 : -lift * .04), a: joy ? -1.3 : .45 - k * 1.5, w: joy ? -1.2 : .35 - (hit ? 0 : late) * 1.5, b: joy ? -1 : .3 - (hit ? .15 : late) * 1.2, w2: joy ? -1.1 : .3 - late * 1.3, v: hurt ? 2 : 0, sun: sunSide(), sunc: SC().sun && SC().sun[2], bounce: tune.bounce ? SC().path : null });
    drumBody(fieldX(1.62), y, u * 1.12, hit * .12);
    if (hit) { g.lineWidth = 3; for (let i = 0; i < 2; i++) { g.globalAlpha = hit * (1 - i * .4); g.strokeStyle = i ? '#fff3dc' : HOT; g.beginPath(); g.ellipse(fieldX(1.62), y - u * 1.05, u * (.6 + (1 - hit) * (.9 + i * .5)), u * (.2 + (1 - hit) * (.3 + i * .15)), 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
  }
  function enemy(t, x, s, over, away, look, off = 0, id = 'e') {
    const u = L.u, y = ground() - (vis.ky || 0) * u, sw = t - vis.swing - off * .08, wind = vis.wind ? (4 - vis.wind) / 3 : 0, white = t - vis.white < .07, S = s * u / 1.6, lunge = sw >= 0 && sw < .4 ? Math.sin(cl(sw / .4) * Math.PI) * 1.9 : 0, bow = look.wp === 'bow', tr = vis.wind === 1 ? Math.sin(t * 50) * .04 : 0;
    const swing = sw >= 0 && sw < .3, k = swing ? cl(sw / .1) : 0, hurt = vis.kx > .12 || vis.ky > .05 || over; shadow(x - lunge + .05, .32 * s, 0);
    const pose = { t: t + off, st: stE[id] || (stE[id] = { t: 0 }), br: Math.sin(t * 1.5 + off) * 1.4, blink: blink(id, t), look: Math.sin(t * .5 + off), head: -vis.kx * .25, lean: cl(-vis.kx * .35, -.45, .1) - (vis.ky || 0) * .35 - wind * .1 + (swing ? .28 : 0), face: hurt ? 'hurt' : vis.wind || swing ? 'yell' : 'ok', run: away ? t * 15 : null, v: away ? -2 : lunge * 2 - vis.kv * .1,
      a: bow ? .15 : swing ? -1.9 + k * 2.3 : .55 - wind * 2.5 + tr, w: bow ? -.12 : swing ? -2.2 + k * 2.3 : -1.05 - wind * 1.1 + tr, b: bow ? .1 : swing ? .1 : .7 - wind * .9, w2: -.9 - wind * .5, draw: bow ? (swing ? 0 : .25 + wind * .9) : 0, fire: G.nextAtk === 'fire', sun: -sunSide() * (away ? -1 : 1), sunc: SC().sun && SC().sun[2], bounce: tune.bounce ? SC().path : null };
    g.save(); if (white) g.filter = 'brightness(3) saturate(.2)'; const X = fieldX(x - lunge);
    if (over) { g.translate(X, y); g.rotate(ease(cl(over * 1.7)) * 1.35); g.globalAlpha = cl(3.2 - over * 1.8); g.translate(-X, -y); } figAt(X, y, S, !away, look, pose); g.restore();
    return [X, y - S * 1.75];
  }
  const was = { hp: {}, me: {} };
  function bar(x, y, w, h, v, m, c, left, was) { pill(x - 3, y - 3, w + 6, h + 6, '#2b1512'); pill(x, y, w, h, '#6b4a3c'); if (was > v) { const q = w * cl(was / m); pill(left ? x : x + w - q, y, q, h, '#fff3dc'); } const f = w * cl(v / m); if (f > 2) { const X = left ? x : x + w - f; pill(X, y, f, h, c); if (f > h) pill(X + h * .3, y + 2, f - h * .6, h * .28, 'rgba(255,255,255,.3)'); } }
  function burst(x, y, r, n, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + .3, q = i % 2 ? r * .45 : r * (.85 + .3 * Math.sin(i * 7)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }

  let bgC = null, bgK = '', pageC = null, pageK = '';
  function drawField(t, ph) {
    const f = L.f, u = L.u, gy = ground(), x = enemyX(), over = G.over === 'win' && endAt && t > endAt ? t - endAt : 0, k = [G.b, f.w, f.h, dpr].join();
    if (k !== bgK) { bgK = k; bgC = Art.scene(G.b, f.w, f.h, gy - f.y, u, dpr); }
    g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip();
    const pa = t - (vis.punch || -9), zoom = calm ? 1 : over ? 1 + .28 * Math.sin(cl(over / 1.5) * Math.PI) : pa < .34 ? 1 + (.05 + Math.min(8, vis.punchN) * .012) * (1 - ease(pa / .34)) : 1; if (zoom > 1) { g.translate(fieldX(x), gy); g.scale(zoom, zoom); g.translate(-fieldX(x), -gy); } // 마지막 한 방은 가까이
    g.drawImage(bgC, f.x, f.y, f.w, f.h);
    Art.river(g, G.b, f.x, gy, f.w, t, u, G.flowDir || 1);
    const look = LOOK['e' + G.b]; let hd = null;
    if (vis.giant && vis.giantGo && t > vis.giantGo) { const d = t - vis.giantGo; enemy(t, x + Math.max(0, d - .5) * 5, 4.1, 0, d > .5, LOOK.e9); if (d > 1.3) { vis.giant = false; vis.giantGo = 0; vis.enter = t; } }
    else if (vis.giant) hd = enemy(t, x, 4.1, 0, 0, LOOK.e9);
    else { const en = vis.enter ? (1 - ease(cl((t - vis.enter) / .6))) * 4 : 0; if (G.b === 4) enemy(t, x + en + .75, enemySize() * .96, over ? Math.max(.01, over - .15) : 0, 0, LOOK.e4b, 1.3, 'e2'); hd = enemy(t, x + en - (G.b === 4 ? .35 : 0), enemySize(), over, 0, look); }
    const ca = vis.crack ? (t - vis.crack) / .35 : 9; if (G.armor || ca < 1) shieldArt(x - 1.75, t, ca);
    const q = Math.min(8, vis.q), n = Math.ceil(q), types = vis.types.slice(-n); for (let i = n - 1; i >= 0; i--) { const join = i === n - 1 ? cl((t - vis.join) / .2) : 1, hop = Math.abs(Math.sin(ph * Math.PI + i * .25)) * .1, yy = hop + Math.sin(join * Math.PI) * .7, X = qx(i) - (1 - join) * .9; shadow(X, .28, yy); soldier(types[i] || 'spear', X, yy + (i < 4 ? .12 : 0), -1, i < 4 ? .94 : 1, Math.sin(ph * Math.PI * 2 + i) * .03); }
    if (G.level && !calm) { const lv = G.level; for (let i = 0; i < 2 + lv * 2; i++) { const q = (t * 1.3 + i * .37) % 1; g.globalAlpha = (1 - q) * .8; Art.flame(g, fieldX(.35 + (i * .53) % 1.7), gy - q * u * (.5 + lv * .25), u * (.13 + lv * .05) * (1 - q * .6)); } g.globalAlpha = 1; }
    drummer(t, ph);
    for (const e of fx) { const a = (t - e.t) / e.d; if (e.k === 'arrow') { g.save(); const ax = fieldX(2 + (x - 2.5) * a), ay = gy - (1.3 + Math.sin(a * Math.PI) * 1.2) * u; g.translate(ax, ay); g.rotate(-Math.cos(a * Math.PI) * .7); g.fillStyle = '#fff3dc'; g.fillRect(-.7 * u, -2, .7 * u, 4); g.fillStyle = '#cfd8dc'; g.beginPath(); g.moveTo(-2, -6); g.lineTo(.2 * u, 0); g.lineTo(-2, 6); g.fill(); g.restore(); }
      else if (e.k === 'dust') { const q = t - e.t; g.globalAlpha = cl(1.6 - a * 1.6); g.fillStyle = e.c || Art.mix(SC().path, '#ffffff', .35); g.beginPath(); g.arc(fieldX(e.x + e.vx * q), gy - Math.max(.05, e.y + e.vy * q - 7 * q * q) * u, e.s * u * (.7 + a), 0, 7); g.fill(); g.globalAlpha = 1; }
      else if (e.k === 'rays') { const X = fieldX(e.x), Y = gy - e.y * u; g.globalAlpha = (1 - a) * .75; g.fillStyle = e.n > 3 ? '#ffe9a8' : '#fff3dc'; g.beginPath(); for (let i = 0; i < 6 + e.n; i++) { const q = i / (6 + e.n) * 6.283 + .2, w = .05 + e.n * .008, R1 = u * (2 + e.n * .7) * (.6 + a * .6); g.moveTo(X + Math.cos(q) * u * .5, Y + Math.sin(q) * u * .5); g.lineTo(X + Math.cos(q - w) * R1, Y + Math.sin(q - w) * R1); g.lineTo(X + Math.cos(q + w) * R1, Y + Math.sin(q + w) * R1); } g.fill(); g.globalAlpha = 1; }
      else if (e.k === 'burst') { const X = fieldX(e.x), Y = gy - e.y * u, r = u * e.s * (.6 + ease(cl(a * 2)) * .6); g.globalAlpha = cl(2 - a * 2); burst(X, Y, r * 1.25, 9, HOT); burst(X, Y, r * .85, 8, '#fff3dc'); g.globalAlpha = 1; } }
    Art.weather(g, G.b, f.x, f.y, f.w, f.h, t, u);
    if (vis.wind && hd && !over) { const r = Math.max(13, .36 * u) * (1 + .14 * Math.sin(t * 14)), X = Math.min(hd[0] - u * .9, f.x + f.w - r * 2), Y = Math.max(f.y + 64 + r, hd[1] + u * .5); burst(X, Y, r * 1.5, 10, '#2b1512'); burst(X, Y, r * 1.25, 10, HOT); text('!', X, Y + 1, r * 1.7, '#2b1512'); }
    if (t - vis.hurt < .3) { g.fillStyle = `rgba(216,40,30,${.35 * (1 - (t - vis.hurt) / .3)})`; g.fillRect(f.x, f.y, f.w, f.h); }
    g.restore();
    for (const e of fx) if (e.k === 'squad') squad(e, t, x); else if (e.k === 'throw') { const a = cl((t - e.t) / e.d), [tx, ty] = cellXY(e.x, e.y), sx = fieldX(x - 1), sy = gy - 2 * u, s = L.c; g.save(); g.translate(sx + (tx - sx) * a, sy + (ty - sy) * a - Math.sin(a * Math.PI) * 50); g.rotate(a * 6.28); g.drawImage(Art.tile(JUNK, s * dpr / 2), -s / 2, -s / 2, s, s); g.restore(); }
    g.fillStyle = '#2b1512'; if (L.port) g.fillRect(f.x, f.y + f.h - 2, f.w, 4); else g.fillRect(f.x - 2, 0, 4, L.h);
    const hk = cl(f.w / 430, 1, 1.5), fs = 17 * hk, bw = Math.min(f.w * .38, 400), bh = 14 * hk, y = f.y + 13, py = y + bh + 15 * hk; for (const q of ['hp', 'me']) { const v = q === 'hp' ? vis.hp : G.hp, o = was[q]; if (!(o.v >= v) || o.b !== G) was[q] = { v, t, b: G }; else if (o.last !== v) { o.last = v; o.t = t; } else if (t - o.t > .45) o.v = Math.max(v, o.v - (o.v - v) * .14 - .01); }
    bar(f.x + 13, y, bw, bh, G.hp, MAXHP, G.hp < 7 ? '#ef5a3c' : '#54b06a', 1, was.me.v); bar(f.x + f.w - 13 - bw, y, bw, bh, vis.hp, G.ehpMax, '#d8432f', 0, was.hp.v);
    const me = `북잡이 ${G.hp}` + (G.guard ? `  방패 ${G.guard}` : ''), nm = vis.giant ? '최강 장수' : `${G.cfg.name} ${Math.ceil(vis.hp)}`, plate = (s, right) => { g.font = `${fs}px Jua,"Noto Sans KR",sans-serif`; const w = g.measureText(tr(s)).width + (right && !vis.giant ? 78 * hk : 18); pill(right ? f.x + f.w - 5 - w : f.x + 5, py - 11 * hk, w, 22 * hk, 'rgba(43,21,18,.72)'); }; plate(me); plate(nm, 1);
    text(me, f.x + 12, py, fs, '#fff3dc', 'left', '#2b1512'); text(nm, f.x + f.w - 12, py, fs, '#fff3dc', 'right', '#2b1512');
    if (!vis.giant) { const s = 20 * hk, wx = f.x + f.w - 20 - s - g.measureText(tr(nm)).width; cell(wx, py - s / 2, G.weakColor, s); text('약점', wx - 5, py, 15 * hk, '#fff3dc', 'right', '#2b1512'); }
    (run.relics || []).forEach((k, i) => { const s = 24, X = f.x + 8 + i * 27, Y = py + 16 * hk, im = relicImg(k); pill(X - 1, Y - 1, s + 2, s + 2, 'rgba(255,243,220,.88)'); if (im.complete && im.naturalWidth) g.drawImage(im, X + 2, Y + 2, s - 4, s - 4); });
    for (const e of fx) if (e.k === 'num') { const a = (t - e.t) / e.d, s = Math.max(20, u * .66) * e.size * (1 + .5 * cl(1 - a * 8)); g.globalAlpha = cl(2.4 - a * 2.4); g.font = `${s}px Jua,sans-serif`; const half = g.measureText(tr(e.s)).width / 2 + 6; text(e.s, cl(fieldX(e.x), f.x + half, f.x + f.w - half), Math.max(f.y + 66, gy - e.y * u) - ease(cl(a * 2)) * u * .5, s, e.c, 'center', '#2b1512'); g.globalAlpha = 1; }
  }
  function bands(t) { // 띠 그림: 장수가 나올 때와 전투를 시작할 때 화면을 가로지른다
    for (const e of fx) {
      const a = (t - e.t) / e.d; if (a < 0) continue;
      if (e.k === 'rush') { const f = L.f; g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip(); g.globalAlpha = (1 - a) * .55; g.fillStyle = '#fff3dc'; const X = fieldX(enemyX()), Y = ground() - L.u; g.beginPath(); for (let i = 0; i < 26; i++) { const q = i / 26 * 6.283 + (i % 3) * .07, r = L.u * (2.2 + (i * 7 % 5) * .3); g.moveTo(X + Math.cos(q) * r, Y + Math.sin(q) * r); g.lineTo(X + Math.cos(q - .035) * f.w, Y + Math.sin(q - .035) * f.w); g.lineTo(X + Math.cos(q + .035) * f.w, Y + Math.sin(q + .035) * f.w); } g.fill(); g.restore(); }
      if (e.k !== 'cutin' && e.k !== 'intro') continue;
      const f = L.f, intro = e.k === 'intro', h = intro ? f.h * .62 : f.h * .58, cy = f.y + f.h * (intro ? .56 : .5), s = intro || e.foe ? -1 : 1, inn = calm ? 1 : ease(cl(a * (intro ? 7 : 5))), out = calm ? 1 : 1 - ease(cl((a - .8) * 5)), w = inn * out, sk = h * .22, c = e.foe || intro ? ['#3a0f18', '#a8281a'] : ['#123a33', '#d8742f'], id = e.id; if (w <= 0) continue;
      g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip(); const x0 = s > 0 ? f.x - sk : f.x + f.w * (1 - w) - sk, x1 = s > 0 ? f.x + f.w * w + sk : f.x + f.w + sk, hh = h * (.5 + .5 * w);
      g.beginPath(); g.moveTo(x0 + sk, cy - hh / 2); g.lineTo(x1 + sk * .4, cy - hh / 2); g.lineTo(x1 - sk, cy + hh / 2); g.lineTo(x0 - sk * .4, cy + hh / 2); g.closePath(); const q = g.createLinearGradient(f.x, 0, f.x + f.w, 0); q.addColorStop(s > 0 ? 0 : 1, c[1]); q.addColorStop(s > 0 ? 1 : 0, c[0]); g.fillStyle = q; g.fill(); g.lineWidth = 5; g.strokeStyle = '#efb22c'; g.stroke(); g.clip();
      g.strokeStyle = 'rgba(255,243,220,.28)'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const y = cy - hh / 2 + (i + .5) * hh / 12, X = f.x + ((i * .381 - s * t * 1.9) % 1 + 1) % 1 * f.w * 1.3 - f.w * .15; g.beginPath(); g.moveTo(X, y); g.lineTo(X + f.w * .16, y); g.stroke(); }
      const px = s > 0 ? f.x + f.w * (.24 + .06 * a) : f.x + f.w * (.78 - .05 * a), S = h * .92, lk = LOOK[id]; g.save(); figAt(px, cy + S * 1.16, S, s < 0, lk, { t, st: { t: 0 }, a: .5, w: lk.wp === 'bow' ? -.1 : -1.1, b: .6, draw: 1, face: 'yell', v: 2, lean: .08, look: 1 }); g.restore();
      const nm = e.name || (CARDS[id] ? CARDS[id].name : G.cfg.name), z = h * .44, tx = s > 0 ? f.x + f.w * .66 : f.x + f.w * .36; text(nm, tx, cy - (e.sub ? z * .24 : 0), z, '#ffe9a8', 'center', '#2b1512', f.w * .54); if (e.sub) text(e.sub, tx, cy + z * .6, Math.max(15, z * .42), '#fff3dc', 'center', '#2b1512', f.w * .54);
      g.restore();
    }
  }
  function shieldArt(x, t, ca) { const u = L.u, s = u * (1 + (G.armor ? 0 : ca * .5)), X = fieldX(x), Y = ground(); g.save(); g.globalAlpha = G.armor ? 1 : 1 - ca; g.translate(X, Y); g.scale(s, s); g.lineWidth = .07; g.strokeStyle = Art.INK; g.lineJoin = 'round'; const q = g.createLinearGradient(-.5, 0, .5, 0); q.addColorStop(0, '#f7d774'); q.addColorStop(.5, '#e0982a'); q.addColorStop(1, '#8f5416'); g.fillStyle = q; g.beginPath(); g.moveTo(-.36, -.05); g.quadraticCurveTo(-.62, -1.5, -.3, -2.9); g.quadraticCurveTo(0, -3.15, .3, -2.9); g.quadraticCurveTo(.5, -1.5, .36, -.05); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#7c1f22'; g.beginPath(); g.ellipse(-.02, -1.5, .27, 1.2, 0, 0, 7); g.fill(); g.lineWidth = .05; g.stroke(); for (let i = 0; i < 5; i++) { const on = i < G.streak; g.fillStyle = on ? '#fff3dc' : '#4a1216'; g.beginPath(); g.arc(-.02, -.62 - i * .44, .15, 0, 7); g.fill(); g.stroke(); if (on) { g.fillStyle = HOT; g.beginPath(); g.arc(-.02, -.62 - i * .44, .08, 0, 7); g.fill(); } } g.restore(); }
  function squad(e, t, ex) { // 날기 40% → 달리기 60% → 들이받고 튕김
    const a = cl((t - e.t) / (e.th - e.t)), after = t - e.th, k0 = cl((a - .4) / .6);
    if (k0 > .15 && after < 0) { g.strokeStyle = 'rgba(255,243,220,.6)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const X = fieldX(2.2 + k0 * k0 * (ex - 4) + (i * .37 % 1.6)), Y = ground() - L.u * (.25 + i * .22); g.beginPath(); g.moveTo(X - L.u * (.7 + k0), Y); g.lineTo(X, Y); g.stroke(); } }
    if (e.hero) { const x = 2 + (ex - 1.2 - 2) * k0 * k0 - Math.max(0, after) * 2, y = after > 0 ? Math.max(0, after * 3 - after * after * 8) : Math.sin(a * Math.PI) * .3, sw = cl((a - .85) / .15); g.globalAlpha = cl(1.5 - after * 2.5); shadow(x, .6); figAt(fieldX(x), ground() - y * L.u, L.u * 1.75, 0, LOOK[e.hero], { t, st: stF, run: after > 0 ? null : t * 16, lean: .22, a: -1.6 + sw * 2.1, w: LOOK[e.hero].wp === 'bow' ? -.1 : -1.9 + sw * 2, b: .1, draw: 1 - sw, face: 'yell', v: 2 }); g.globalAlpha = 1; }
    for (const m of e.units) {
      if (m.from && a < .4) { const k = ease(a / .4), sx = fieldX(m.x), sy = ground() - .7 * L.u, x = m.from[0] + (sx - m.from[0]) * k, y = m.from[1] + (sy - m.from[1]) * k - Math.sin(k * Math.PI) * 40, s = L.c * (1 - k * .4); g.save(); g.translate(x, y); g.rotate(k * (m.j - .5) * 4); g.drawImage(Art.tile(m.c, L.c * dpr / 2), -s / 2, -s / 2, s, s); g.restore(); continue; }
      const k = k0, end = ex - 1 - m.j * .5; let x = m.x + (end - m.x) * k * k, y = 0, r = 0;
      if (after > 0) { if (m.j > .42) continue; x -= after * (2 + m.j * 3); y = Math.max(0, after * (3 + m.j * 2) - after * after * 9); r = -after * (2 + m.j * 5); g.globalAlpha = after > .4 ? cl(1 - (after - .4) * 7) : 1; }
      soldier(m.id, x, y, (((x - m.x) / stepOf(m.id) + m.j) * RUN | 0) % RUN, 1, r); g.globalAlpha = 1;
    }
  }
  function page() { // 보드 둘레: 지역 색 창살 무늬
    const z = UI[G ? G.cfg.zone : 2], k = [L.w, L.h, dpr, z[0]].join(); if (k === pageK) return; pageK = k; pageC = $('pg'); pageC.width = L.w * dpr; pageC.height = L.h * dpr; const x = pageC.getContext('2d'); x.scale(dpr, dpr); const q = x.createLinearGradient(0, 0, 0, L.h); q.addColorStop(0, z[0]); q.addColorStop(1, z[1]); x.fillStyle = q; x.fillRect(0, 0, L.w, L.h);
    x.strokeStyle = 'rgba(255,243,220,.07)'; x.lineWidth = 2; const s = 44; for (let j = 0; j * s < L.h + s; j++) for (let i = 0; i * s < L.w + s; i++) { const X = i * s, Y = j * s; x.strokeRect(X + 5, Y + 5, s - 10, s - 10); x.beginPath(); x.moveTo(X + s / 2, Y - 5); x.lineTo(X + s / 2, Y + 5); x.moveTo(X - 5, Y + s / 2); x.lineTo(X + 5, Y + s / 2); x.stroke(); x.strokeRect(X + s / 2 - 6, Y + s / 2 - 6, 12, 12); }
    document.body.style.background = z[0]; document.documentElement.style.setProperty('--bg', z[0]); document.documentElement.style.setProperty('--bg2', z[1]);
    if (G) { const { b, c } = L, w = L.bw, h = c * ROWS; x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.roundRect(b.x - 8, b.y - 4, w + 16, h + 16, 10); x.fill(); const r = x.createLinearGradient(0, b.y, 0, b.y + h); r.addColorStop(0, '#a83a2a'); r.addColorStop(1, '#6b1d18'); x.fillStyle = r; x.beginPath(); x.roundRect(b.x - 8, b.y - 8, w + 16, h + 16, 9); x.fill(); x.strokeStyle = '#2b1512'; x.lineWidth = 2; x.stroke(); x.strokeStyle = '#efb22c'; x.lineWidth = 1.5; x.strokeRect(b.x - 3, b.y - 3, w + 6, h + 6); x.fillStyle = '#efb22c'; [[-8, -8], [w + 2, -8], [-8, h + 2], [w + 2, h + 2]].forEach(p => { x.beginPath(); x.arc(b.x + p[0] + 3, b.y + p[1] + 3, 4.5, 0, 7); x.fill(); x.strokeStyle = '#2b1512'; x.stroke(); });
      x.fillStyle = '#20141a'; x.fillRect(b.x, b.y, w, h); for (let j = 0; j < ROWS; j++) for (let i = 0; i < G.W; i++) { x.fillStyle = (i + j) % 2 ? '#32222a' : '#2b1d25'; x.beginPath(); x.roundRect(b.x + i * c + 1, b.y + j * c + 1, c - 2, c - 2, 3); x.fill(); } }
  }
  function drawBoard(t, ph, near) {
    const { c, b } = L, W0 = G.W, CR = '#fff3dc'; page(); const ka = (t - (vis.kick || -9)) / .2; if (ka < 1 && !calm) g.translate(0, Math.sin(ka * Math.PI) * c * .14);
    if (G.grid[3].some(Boolean)) { const q = g.createLinearGradient(0, b.y, 0, b.y + c * 3); q.addColorStop(0, `rgba(255,80,40,${.5 + .3 * Math.sin(t * 7)})`); q.addColorStop(1, 'rgba(255,80,40,0)'); g.fillStyle = q; g.fillRect(b.x, b.y, L.bw, c * 3); }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < W0; x++) if (G.grid[y][x]) cell(b.x + x * c, b.y + y * c, G.grid[y][x], c);
    if (G.cfg.flow) { const soon = G.cfg.flow - G.stat.beats % G.cfg.flow === 1, d = G.flowDir; g.strokeStyle = soon ? '#8fe0f2' : 'rgba(120,200,225,.4)'; g.lineWidth = soon ? 6 : 4; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const yy = b.y + c * (2.5 + i * 3.2), xx = b.x + L.bw / 2 + d * (((t * .6 + i * .33) % 1) - .5) * L.bw * .5; for (let j = 0; j < 2; j++) { g.beginPath(); g.moveTo(xx - d * c * (.35 + j * .35), yy - c * .3); g.lineTo(xx + d * c * (.1 - j * .35), yy); g.lineTo(xx - d * c * (.35 + j * .35), yy + c * .3); g.stroke(); } } g.lineCap = 'butt'; }
    for (const e of fx) { const a = (t - e.t) / e.d; if (e.k === 'burn') Art.flame(g, b.x + (e.x + .5) * c, b.y + (e.y + .6) * c, c * .45 * (1 - a * .6)); else if (e.k === 'flash') { g.fillStyle = `rgba(255,243,200,${1 - a})`; g.fillRect(b.x - a * 20, b.y + (e.y + a * .3) * c, L.bw + a * 40, c * (1 - a * .6)); } else if (e.k === 'pop') { g.strokeStyle = `rgba(255,243,220,${1 - a})`; g.lineWidth = 3; const m = a * c * .25; g.strokeRect(b.x + e.x * c - m, b.y + e.y * c - m, c + m * 2, c + m * 2); } }
    if (G.show && !G.over) drawShow(t, ph, near);
    else if (!G.over) {
      const p = G.p, gh = G.ghost(); g.lineWidth = 2.5; g.strokeStyle = Art.mix(Art.COL[p.c], '#ffffff', .25); { const cs = G.cells(p), by = {}; cs.forEach(([x, y]) => by[x] = Math.max(by[x] ?? -9, y)); const d = gh.y - p.y; for (const x in by) { const y0 = b.y + (by[x] + 1 - p.y + vis.py) * c, y1 = b.y + (by[x] + d) * c; if (y1 > y0) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, Art.COL[p.c] + '10'); q.addColorStop(1, Art.COL[p.c] + '55'); g.fillStyle = q; g.fillRect(b.x + x * c + 1, y0, c - 2, y1 - y0); } } } // 떨어질 길
      const off = goal && (run.b === 0 || easy) && (gh.x !== goal.q.x || gh.r !== goal.q.r); g.globalAlpha = off ? .45 : 1; g.fillStyle = Art.COL[p.c] + '77'; G.cells(gh).forEach(([x, y]) => { if (y >= 0) { g.beginPath(); g.roundRect(b.x + x * c + 2.5, b.y + y * c + 2.5, c - 5, c - 5, 4); g.fill(); g.stroke(); } });
      g.globalAlpha = 1; if (off) { const gc = G.cells(goal.q), top = Math.min(...gc.map(q => q[1])), ax = b.x + (gc.reduce((a, q) => a + q[0], 0) / gc.length + .5) * c, ay = b.y + top * c - 6 - Math.abs(Math.sin(ph * Math.PI)) * c * .3, k = c * .42; g.fillStyle = 'rgba(255,209,92,.2)'; gc.forEach(([x, y]) => g.fillRect(b.x + x * c + 1.5, b.y + y * c + 1.5, c - 3, c - 3)); g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax - k, ay - k); g.lineTo(ax - k * .4, ay - k); g.lineTo(ax - k * .4, ay - k * 1.9); g.lineTo(ax + k * .4, ay - k * 1.9); g.lineTo(ax + k * .4, ay - k); g.lineTo(ax + k, ay - k); g.closePath(); g.lineWidth = 5; g.strokeStyle = '#2b1512'; g.stroke(); g.fillStyle = '#ffd15c'; g.fill(); g.strokeStyle = '#ffd15c'; g.lineWidth = 3; g.setLineDash([6, 4]); g.lineDashOffset = -t * 14; G.cells(goal.q).forEach(([x, y]) => g.strokeRect(b.x + x * c + 1.5, b.y + y * c + 1.5, c - 3, c - 3)); g.setLineDash([]); }
      let sx = 0, sy = 0; const cs = G.cells(p); cs.forEach(([x, y]) => { const px = b.x + (x - p.x + vis.px) * c, py = b.y + (y - p.y + vis.py) * c; sx += px + c / 2; sy += py + c / 2; if (y - p.y + vis.py > -.9) cell(px, py, p.c, c); });
      const x = sx / cs.length, y = sy / cs.length, r = c * 1.75, left = 1 - ph, exact = near && Math.min(ph, 1 - ph) * T < .055; g.save(); g.beginPath(); g.rect(b.x - L.side, b.y - 3, L.bw + L.side * 2, c * ROWS + 6); g.clip(); if (exact) { g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.lineWidth = near ? 5 : 4; g.strokeStyle = near ? HOT : 'rgba(255,243,220,.85)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); // 박자 링
      if (gt > -T * 3) { const q = r * (1 + left * 1.1); g.globalAlpha = near ? 1 : .35 + .6 * ph; g.lineWidth = near ? 10 : 8; g.strokeStyle = '#2b1512'; g.beginPath(); g.arc(x, y, q, 0, 7); g.stroke(); g.lineWidth = near ? 7 : 5; g.strokeStyle = exact ? '#ffffff' : near ? HOT : CR; g.stroke(); g.globalAlpha = 1; } g.restore();
      const gr = vis.grade, ga = gr ? (t - gr.t) / .5 : 1; if (ga < 1) { const s = Math.max(26, c) * (1 + .4 * cl(1 - ga * 7)); g.globalAlpha = 1 - ga * ga; if (gr.ok) { g.strokeStyle = CR; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * .785 + .4, q = r * (.9 + ga * .6); g.beginPath(); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a) * (q + c * .35 * (1 - ga)), y + Math.sin(a) * (q + c * .35 * (1 - ga))); g.stroke(); } } text(gr.s, cl(x, b.x + s, b.x + L.bw - s), Math.max(b.y + s * .6, y - r - ga * 14), s, gr.ok ? '#ffd15c' : '#c9bfc4', 'center', '#2b1512'); g.globalAlpha = 1; }
    }
    const z = cl(L.side / 62, 1, 1.45), lx = b.x - L.side / 2 - 2, s = Math.min(16 * z, L.side / 4.2); text('다음', lx, b.y + 10, 16 * z, CR, 'center', null, L.side - 8); const nc = G.cells({ s: G.next.s, r: G.next.r, x: 0, y: 0 }), mx = nc.reduce((a, q) => a + q[0], 0) / nc.length, my = nc.reduce((a, q) => a + q[1], 0) / nc.length; nc.forEach(([x, y]) => cell(lx + (x - mx - .5) * s, b.y + 20 + 28 * z + (y - my - .5) * s, G.next.c, s));
    const ay = b.y + 36 + 62 * z, dm = G.nextAtk === 'big' ? G.dmg * 2 : G.nextAtk === 'hit' ? G.dmg : 1, soon = G.cd <= 3, sw = L.side - 10; if (run.b || G.stat.lines) { g.fillStyle = soon || G.nextAtk === 'big' && G.cd < 7 ? '#a8281a' : 'rgba(0,0,0,.28)'; g.beginPath(); g.roundRect(lx - sw / 2, ay - 14 * z, sw, 96 * z, 10); g.fill(); text('적 공격', lx, ay, 14 * z, CR, 'center', null, L.side - 8); text(G.cd, lx, ay + 25 * z, 30 * z, soon ? '#ffd15c' : CR); text('박자 뒤', lx, ay + 47 * z, 13 * z, CR, 'center', null, L.side - 8); text(ATK[G.nextAtk][0], lx, ay + 64 * z, 13 * z, '#ffd15c', 'center', null, L.side - 8); text('피해 ' + Math.max(0, dm - G.guard), lx, ay + 78 * z - 1, 12.5 * z, CR, 'center', null, L.side - 8); }
    const rx = b.x + L.bw + L.side / 2 + 2, top = b.y + 26 + 52 * z, ghh = Math.max(60, c * ROWS - 26 - 52 * z - 80), m = RULE.steps[2], bw = Math.min(22, L.side - 28), up = cl(1 - (t - vis.up) / .35);
    text('공격', rx, b.y + 10, 15 * z, CR, 'center', null, L.side - 8); text(G.mult + '배', rx, b.y + 12 + 25 * z, Math.min(30 * z, L.side * .5) * (1 + up * .3), G.level ? '#ffd15c' : CR, 'center', '#2b1512'); text('연속 ' + G.streak, rx, b.y + 14 + 46 * z, 14 * z, CR, 'center', null, L.side - 8);
    const X = rx - bw / 2 - (L.side < 72 ? 12 : 6), v = cl(G.streak / m); pill(X - 3, top - 3, bw + 6, ghh + 6, '#2b1512'); g.fillStyle = '#6b4a3c'; g.beginPath(); g.roundRect(X, top, bw, ghh, bw / 2); g.fill(); const q = g.createLinearGradient(0, top, 0, top + ghh); q.addColorStop(0, '#ffd15c'); q.addColorStop(1, '#d8432f'); g.fillStyle = q; if (v > 0) { g.beginPath(); g.roundRect(X, top + ghh * (1 - v), bw, ghh * v, [Math.max(0, bw / 2 - ghh * (1 - v)), Math.max(0, bw / 2 - ghh * (1 - v)), bw / 2, bw / 2]); g.fill(); }
    RULE.steps.forEach((n, i) => { const y = top + ghh * (1 - n / m), yy = i === 2 ? y + 10 : y; if (i < 2) { g.fillStyle = '#2b1512'; g.fillRect(X, y - 1, bw, 2); } text('×' + 2 ** (i + 1), X + bw + 5, yy, 14, G.streak >= n ? '#ffd15c' : CR, 'left'); });
  }
  function drawShow(t, ph, near) { // 북 놀이·일기토: 가운데 큰 북 하나와 맞힐 순서
    const { b, c } = L, w = G.show, x = b.x + L.bw / 2, y = b.y + c * 5.4, duel = w.k === 'duel', r = Math.min(c * 1.7, L.bw * .28), left = 1 - ph, exact = near && Math.min(ph, 1 - ph) * T < .06, i = Math.max(0, w.i); g.fillStyle = 'rgba(20,8,12,.72)'; g.fillRect(b.x, b.y, L.bw, c * ROWS);
    text(duel ? '일기토' : '북 놀이', x, b.y + c * 1.1, Math.min(c * 1.15, 44), '#ffd15c', 'center', '#2b1512'); text(duel ? '불 켜진 카드!' : '아무 카드나!', x, b.y + c * 2.2, Math.min(c * .62, 22), '#fff3dc', 'center', '#2b1512', L.bw * .94);
    const slot = duel ? w.seq[i] : -1, C3 = ['#2f8f80', '#3a6fb5', '#b8741c'], col = duel ? C3[slot] : '#a8281a', beat = Math.max(0, 1 - ph * 5); g.fillStyle = col; g.beginPath(); g.arc(x, y, r * (1 + beat * .12), 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = exact ? '#ffffff' : '#efb22c'; g.stroke();
    if (w.i < 0) text(-w.i, x, y, r * 1.1, '#fff3dc', 'center', '#2b1512'); else if (duel) text(['왼쪽', '가운데', '오른쪽'][slot], x, y, r * .78, '#fff3dc', 'center', '#2b1512', r * 1.6); else text('둥!', x, y, r * 1.05, '#fff3dc', 'center', '#2b1512', r * 1.6);
    const q = r * (1 + left * .9); g.lineWidth = near ? 8 : 5; g.strokeStyle = exact ? '#ffffff' : near ? HOT : 'rgba(255,243,220,.8)'; g.beginPath(); g.arc(x, y, q, 0, 7); g.stroke();
    const s = L.bw / (w.n + .6), yy = b.y + c * 9.3; for (let j = 0; j < w.n; j++) { const X = b.x + s * (j + .8), v = w.got[j], on = j === w.i; g.fillStyle = v > 0 ? '#ffd15c' : v < 0 ? '#5e5560' : duel ? C3[w.seq[j]] : '#6b4a3c'; g.globalAlpha = j < w.i && !v ? .4 : 1; g.beginPath(); g.arc(X, yy, s * (on ? .46 : .36), 0, 7); g.fill(); g.lineWidth = on ? 4 : 2; g.strokeStyle = on ? '#ffffff' : '#2b1512'; g.stroke(); if (duel && !v) { const a = s * .17; g.fillStyle = '#fff3dc'; g.fillRect(X + (w.seq[j] - 1) * a * .9 - a * .45, yy - a, a * .9, a * 2); } g.globalAlpha = 1; }
    const gr = vis.grade, ga = gr ? (t - gr.t) / .5 : 1; if (ga < 1) { g.globalAlpha = 1 - ga * ga; text(gr.s, x, y + r * 1.55 - ga * 10, Math.max(28, c) * (1 + .4 * cl(1 - ga * 7)), gr.ok ? '#ffd15c' : '#c9bfc4', 'center', '#2b1512'); g.globalAlpha = 1; }
  }
  let face = null; function drawHint(t) {
    if (t > hintT || !hint) return; let s = Math.min(18, L.w / 21); const a = cl((hintT - t) * 12); g.globalAlpha = a; g.font = `${s}px Jua,"Noto Sans KR",sans-serif`; let w = g.measureText(tr(hint)).width + 48; const mw = (L.port ? L.w : L.f.w) - 12; if (w > mw) { s *= (mw - 48) / (w - 48); w = mw; } const x = L.hx - w / 2, y = L.hy - 14; pill(x - 2, y - 2, w + 4, 32, '#2b1512'); pill(x, y, w, 28, '#fff3dc'); if (!face) { face = new Image(); face.src = Art.portrait('drum', { w: 120, h: 120, s: 132, x: .5, p: { face: 'joy', a: 1.4, b: 1.4 } }); } if (face.complete && face.naturalWidth) { g.save(); g.beginPath(); g.arc(x + 15, y + 14, 14, 0, 7); g.clip(); g.fillStyle = '#8cc4b0'; g.fillRect(x, y, 30, 28); g.drawImage(face, 22, 8, 80, 62, x - 3, y, 36, 28); g.restore(); } text(hint, x + 34, y + 15, s, '#2b1512', 'left'); g.globalAlpha = 1;
  }
  // 첫 화면: 거대한 장수 앞의 작은 북잡이
  let tC = null, tK = ''; const stT = { d: { t: 0 }, e: { t: 0 } };
  function drawTitle(t) {
    g.clearRect(0, 0, L.w, L.h); page(); const h = Math.round(L.h * (L.port ? .4 : .46)), u = Math.min(h / 4.7, L.w / 8), gy = h - u * .3, k = [L.w, h, dpr].join(); if (k !== tK) { tK = k; tC = Art.scene(9, L.w, h, gy, u, dpr); } g.drawImage(tC, 0, 0, L.w, h); g.save(); g.beginPath(); g.rect(0, 0, L.w, h); g.clip();
    const ph = (t / .8) % 1, lift = ease(cl(1 - Math.abs(ph - .5) * 2)), ex = L.port ? Math.min(L.w - u * 1.9, L.w / 2 + u * 3.2) : L.w * .8, dx = L.port ? Math.max(u * .9, L.w / 2 - u * 3) : ex - u * 5.4;
    g.fillStyle = 'rgba(20,5,8,.4)'; g.beginPath(); g.ellipse(ex, gy + 2, u * 1.5, u * .14, 0, 0, 7); g.fill(); figAt(ex, gy, u * 2.15, 1, LOOK.e9, { t, st: stT.e, br: Math.sin(t * 1.4) * 1.5, a: .5, w: -1.1, b: .7, blink: blink('te', t), look: 1 });
    for (let i = 0; i < 4; i++) { const a = (t * .22 + i * .27) % 1, s = u * .46, X = dx + u * (.6 + i * .95), Y = a * (gy + s) - s; if (i < 3) [[0, 0], [1, 0], [i % 2, 1]].forEach(q => g.drawImage(Art.tile(1 + i % 3, s * dpr / 2), X + q[0] * s, Y + q[1] * s - s, s, s)); }
    figAt(dx, gy, u * 1.25, 0, LOOK.drum, { t, st: stT.d, br: Math.sin(t * 2), a: .45 - lift * 1.5, w: .35 - lift * 1.5, b: .3 - lift * 1.1, w2: .3 - lift * 1.2, blink: blink('td', t), look: 1 }); drumBody(dx + u * .95, gy, u, ph < .15 ? .1 * (1 - ph / .15) : 0); Art.weather(g, 9, 0, 0, L.w, h, t, u); g.restore(); g.fillStyle = '#efb22c'; g.fillRect(0, h - 2, L.w, 3);
  }

  // ---------- 한 프레임 ----------
  function frame(ms) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (ms - last) / 1000 || 0), work = performance.now(); last = ms; const t = now(); Art.dt = dt; if (mode === 'menu') Sound.menu();
    if (titleOn || !G) { g.setTransform(dpr, 0, 0, dpr, 0, 0); drawTitle(t); return; }
    if (mode === 'play') {
      gt += dt; const lag = Sound.lag;
      while (!G.over && kSound * T - gt < .15 + lag) { const d = kSound * T - gt - lag; if (kSound <= 0) Sound.play('rim', d); else Sound.beat(run.b, kSound, d, T, G.level, G.cd <= 4 && G.cd > 1 ? G.cd - 1 : 0); kSound++; }
      while (!G.over && (gt >= kNext * T || gt >= kEnd * T + RULE.lockAt * T)) {
        if (kEnd < kNext) { if (gt < kEnd * T + RULE.lockAt * T) break; G.beatEnd(); kEnd++; } else { G.beat(); kNext++; if (queue && !G.acted) { const q = queue; queue = null; handle(); useCard(q[0], q[1], ms, 1); } speakBeat(ms); }
        handle(); drawHand();
      }
      if (G.over && t > endAt + (G.over === 'win' ? 1.5 : .7)) { mode = 'menu'; Sound.place(null); G.over === 'win' ? won() : lost(); }
    }
    const beatPos = gt / T, ph = ((beatPos % 1) + 1) % 1, near = Math.abs(beatPos - Math.round(beatPos)) * T <= W && gt > .5 * T && !G.acted;
    hand.classList.toggle('hot', near && mode === 'play'); hand.classList.toggle('lv2', G.level === 2); hand.classList.toggle('lv3', G.level === 3);
    // 부드러운 움직임 값
    const ease1 = 1 - Math.pow(.0000005, dt); vis.px += (G.p.x - vis.px) * ease1; vis.py += (G.p.y - vis.py) * ease1;
    if (t > freeze) { vis.kv += (-vis.kx * 60 - vis.kv * 9) * dt; vis.kx += vis.kv * dt; if (vis.kyv || vis.ky > 0) { vis.ky = (vis.ky || 0) + vis.kyv * dt; vis.kyv -= 17 * dt; if (vis.ky <= 0) { if (vis.kyv < -2) { const X = fieldX(enemyX()); Fx.ring(X, ground(), L.u * .2, L.u * 1.2, '#fff3dc', .35, 5, .22); for (let i = 0; i < 6; i++) fx.push({ k: 'dust', t, d: rand(.3, .5), x: enemyX() + rand(-.5, .5), y: .1, vx: rand(-2.5, 2.5), vy: rand(.6, 1.6), s: rand(.1, .2) }); } vis.ky = vis.kyv = 0; } } }
    vis.q += cl(G.streak - vis.q, -dt * 12, 99); shakeA = Math.max(0, shakeA - dt * 2.6);
    const ends = []; fx = fx.filter(e => { if (t - e.t < e.d) return true; if (e.end) ends.push(e.end); return false; }); ends.forEach(f => f()); // 걸러낸 뒤에 불러야 새로 넣은 효과가 사라지지 않는다
    if (G.count !== goalN && !G.over) { goalN = G.count; goal = G.plan(); }
    guide(near);
    const ft = t < freeze ? vis.ft || t : t; vis.ft = ft;
    const k = calm ? 0 : shakeA * shakeA * 9 * tune.shake; g.setTransform(dpr, 0, 0, dpr, Math.round(rand(-k, k) * dpr), Math.round(rand(-k, k) * dpr));
    g.clearRect(-20, -20, L.w + 40, L.h + 40); g.save(); drawBoard(t, ph, near); g.restore(); drawField(ft, ph); Fx.step(t < freeze ? dt * .15 : dt); Fx.draw(g); bands(t);
    if (vis.party && t > vis.party && t < vis.party + 1.3 && Math.random() < .5) Fx.shards(rand(0, L.w), -10, 3, ['#d8432f', '#efb22c', '#2f74cc', '#fff3dc', '#f4a6b8'], { v: 80, s: 13, f: 190, g: 500, d: 2.2 });
    if (fps.length > 100 && !(goalN % 3)) { const a = fps.reduce((n, x) => n + x[0], 0) / fps.length; Fx.quality = a > .03 ? .4 : a > .021 ? .7 : 1; }
    if (gt < .2 * T) { const n = Math.ceil(-beatPos + .001); if (n > 0 && n < 4) text(n, L.b.x + L.bw / 2, L.b.y + L.c * 8, L.c * 2.8, '#ffd15c', 'center', '#2b1512'); }
    if (mode !== 'menu') drawHint(t);
    fps.push([dt, performance.now() - work]); if (fps.length > 120) fps.shift();
  }
  const seen = store.get('bk-seen') || {}; let tipsOn = store.get('bk-tips') !== 0, tipSlot = -1, tipUntil = 0, coolTip = {};
  const LONG = { horse: '기병은 벽까지 한 번에 달려!', bow: '궁수는 돌리면서 화살도 쏴', flag: '깃발병: 블록을 적 약점 색으로!', cook: '취사병: 밥 먹고 체력 회복', runner: '전령: 카드 3장을 새로 뽑아', wood: '목수: 바로 굳히고 빈칸 메우기', zhang: '장비: 아래 두 줄! 틀리면 방해 줄', guan: '관우: 꽉 찬 두 줄을 크게!', zhao: '조운: 두 줄 부수고 연속도 지켜', huang: '황충: 두 줄 부수고 적을 늦춰' };
  function coach() { // 처음 보는 것은 한 번만, 위급한 일은 가끔 알려 준다
    const t = now(); if (!tipsOn || t < hintT || gt < T || G.show) return; const tip = (key, s, slot, once, gap = 9) => { if (once ? seen[key] : t < (coolTip[key] || 0)) return false; if (once) { seen[key] = 1; store.set('bk-seen', seen); } coolTip[key] = t + gap; say(s, 2.6); tipSlot = slot; tipUntil = t + 2.6; return true; };
    const h = G.hand.map(c => c.id), hero = !CARDS[h[2]].weak, high = G.grid[4].some(Boolean);
    if (G.hp <= 7 && h[2] === 'cook' && tip('hp', '체력이 낮아! 취사병을 쳐', 2)) return;
    if (G.cd <= 4 && G.guard < G.dmg && h[1] === 'shield' && tip('guard', '곧 공격이 와! 방패병으로 막자', 1)) return;
    if (high && tip('high', hero ? '천장이 가까워! 장수로 부수자' : '천장이 가까워! 아래 빈칸부터', hero ? 2 : -1)) return;
    if (G.armor && tip('armor', '약한 카드 5번 이으면 방패가 깨져', -1, 0, 14)) return;
    if (G.cfg.flow && tip('flow', '물살 화살표 쪽으로 블록이 밀려', -1, 1)) return;
    if (G.cd <= 7 && G.nextAtk !== 'hit' && tip('a-' + G.nextAtk, ATK[G.nextAtk][0] + '! ' + ATK[G.nextAtk][1], -1, 1)) return;
    for (const i of [2, 1, 0]) if (LONG[h[i]] && !(h[i] === 'cook' && G.hp > 16) && tip('c-' + h[i], LONG[h[i]], i, 1)) return;
    if (G.level === 3 && tip('full', '8배! 이제 줄을 채워 돌격!', -1, 0, 12)) return;
  }
  function guide(near) { // 첫 전투: 지금 눌러야 할 카드를 짚어 준다
    if (G.show && mode === 'play') { const w = G.show; [...hand.children].forEach(el => { el.classList.toggle('want', w.i >= 0 && (w.k === 'solo' || w.seq[w.i] === +el.dataset.i)); }); hand.classList.toggle('pickone', w.k === 'duel'); TURN.classList.toggle('want', w.i >= 0 && (w.k === 'solo' || w.seq[w.i] === 1)); return; }
    const teach = (run.b === 0 || easy) && mode === 'play' && !G.over && goal, early = run.b === 0 && teach && (G.stat.lines < 1 || G.count < 5), a = teach ? G.advise(goal) : null, hot = !a && now() < tipUntil ? tipSlot : -1;
    [...hand.children].forEach(el => { if (el.dataset.i === 'drop') { el.classList.toggle('want', !!teach && !a); return; } const i = +el.dataset.i, w = !!a && a.slot === i && i !== 1 && (a.slot !== 0 || Math.sign(a.dir) === +el.dataset.dir); el.classList.toggle('want', w || (hot === i && i !== 1)); }); hand.classList.toggle('pickone', early && (!!a || hot >= 0 || !a)); TURN.classList.toggle('want', (!!a && a.slot === 1) || hot === 1);
    if (early && now() > hintT - .1) say(a ? (a.slot ? '링이 겹칠 때 돌리기!' : a.dir < 0 ? '링이 겹칠 때 ◀ 톡!' : '링이 겹칠 때 ▶ 톡!') : '자리 좋아! 내리기로 바로 놓기', .25); else if (!early && mode === 'play' && !G.over) coach();
  }

  // ---------- 전투 시작과 끝 ----------
  function setTempo() { T = 60 / (G.bpm * tune.speed * (Voice.on ? .8 : 1)); // 음성으로 할 때는 북이 느려진다
     W = easy ? .29 * T : Math.min(G.cfg.win * (1 + .12 * Math.min(3, run.tries)) * tune.win * T, .29 * T); }
  function begin(b, hard) {
    run.b = b; run.hard = hard; run.seed = (Math.random() * 1e9) | 0; store.set('bk-run', run);
    titleOn = false; G = new Game({ b, deck: run.deck, hp: run.hp, seed: run.seed, hard, tries: run.tries, falls: run.falls, easy, relics: run.relics || (run.relics = []), left: run.left }); G.b = b; bgK = pageK = ''; setTempo();
    gt = -3.4 * T; kNext = 1; kEnd = 1; kSound = -2; fx = []; handKey = ''; hand.innerHTML = ''; goalN = -1; endAt = 0; dropAt = 0;
    queue = null; vis = { px: G.p.x, py: G.p.y, hp: G.ehp, kx: 0, kv: 0, q: 0, drum: -9, hurt: -9, swing: -9, white: -9, join: -9, up: -9, types: [], giant: G.giant, wind: 0, lastHit: 0 };
    G.take(); layout(); drawHand(); close(); mode = 'play'; Sound.place(b); Fx.clear(); if (b) fx.push({ k: 'intro', id: 'e' + b, name: G.cfg.name, sub: `${b + 1}전투 · ${G.cfg.place}`, t: now() + .1, d: Math.min(2.2, 2.9 * T) }); if (!b) say('하늘에서 블록이 떨어진다!', 3);
  }
  function open(html, c = '') { ov.innerHTML = html; Lang.dom(ov); ov.className = 'on ' + c; const f = ov.querySelector('.go'); if (f) f.focus({ preventScroll: true }); }
  function close() { ov.className = ''; ov.innerHTML = ''; }
  function soundTest(el) { // 눌러서 소리를 확인: 막혔으면 막혔다고 알려 준다
    Sound.start(); if (!(Sound.music > .05)) Sound.music = .65; if (!(Sound.fx > .05)) Sound.fx = .65; store.set('bk-vol2', [Sound.music, Sound.fx]);
    const msg = ov.querySelector('#snd'); msg.textContent = tr('소리를 켜는 중…'); setTimeout(() => { if (Sound.ready) { Sound.play('hit', 0, 1); Sound.play('up', .5); Sound.play('good', 1, 5); msg.textContent = tr('둥! 소리가 들려? 안 들리면 기기의 미디어 소리를 올려 줘.'); } else msg.textContent = tr('이 화면이 소리를 막고 있어. 크롬 같은 브라우저로 열어 줘.'); if (el) el.blur(); }, 500);
  }
  const on = (sel, fn) => ov.querySelectorAll(sel).forEach((el, i) => el.addEventListener('click', () => { Sound.start(); fn(i, el); }));
  const newRun = () => ({ b: 0, deck: startDeck(), hp: MAXHP, tries: 0, taps: 0, ok: 0, best: 0, maxHit: 0, falls: 0, sec: 0, relics: [], left: 0 });
  const TI = (x, y, c, k = '', s = 15) => `<image class="${k}" href="${Art.tile(c, 24).toDataURL()}" x="${x}" y="${y}" width="${s}" height="${s}"/>`, MAN = (id, x, y, s, k = '', flip) => `<g class="${k}"><image href="${Art.portrait(id, flip ? { flip: 1 } : {})}" x="${x}" y="${y}" width="${s}" height="${s}"/></g>`;
  const how = () => `<div class="how">
<div><svg viewBox="0 0 120 76"><rect width="120" height="76" fill="#2b1d25"/><g class="a-blk">${TI(45, 30, 1)}${TI(60, 30, 1)}</g><circle cx="60" cy="38" r="21" fill="none" stroke="#fff3dc" stroke-width="2"/><circle class="a-ring" cx="60" cy="38" r="21" fill="none" stroke="#ff8a3d" stroke-width="4"/><g class="a-tap"><rect x="90" y="44" width="26" height="30" rx="4" fill="#fff3dc" stroke="#2b1512" stroke-width="2"/><path d="M90 52v-4q0-4 4-4h18q4 0 4 4v4z" fill="#2f8f80"/><path d="M96 63h12m-4-4 4 4-4 4" fill="none" stroke="#2b1512" stroke-width="3"/><path d="M108 68q-3-9 1-9 2 0 3 5l6 2v10h-9z" fill="#f2b98c" stroke="#2b1512" stroke-width="1.6"/></g></svg><p><b>링이 겹칠 때 카드를 톡</b>카드가 블록을 밀고 돌려</p></div>
<div><svg viewBox="0 0 120 76"><rect width="120" height="76" fill="#8cc4b0"/><rect y="66" width="120" height="10" fill="#d9b070"/><g class="a-line">${[0, 1, 2].map(i => TI(2 + i * 15, 51, 1 + i % 3)).join('')}</g><g class="a-fall">${TI(47, 51, 2)}</g>${[34, 46, 58].map(x => MAN('shield', x - 14, 30, 38, 'a-run')).join('')}${MAN('e0', 70, 16, 52, 'a-big', 1)}</svg><p><b>줄을 채우면 돌격</b>블록이 병사가 돼</p></div>
<div><svg viewBox="0 0 120 76"><rect width="120" height="76" fill="#f2c879"/><rect y="66" width="120" height="10" fill="#b0783f"/>${MAN('cook', -4, 32, 36, 'a-1')}${[20, 34].map(x => MAN('bow', x, 32, 36, 'a-2')).join('')}${[56, 68, 80, 90].map((x, i) => MAN(['shield', 'flag', 'spear', 'wood'][i], x - 4, 32, 36, 'a-3')).join('')}<g font-family="Jua" font-size="17" text-anchor="middle" fill="#2b1512"><text x="13" y="24">1</text><text x="44" y="24">2배</text><text x="90" y="25" font-size="25" fill="#a8281a">8배!</text></g></svg><p><b>이어 치면 강해져</b>약한 카드일수록 좋아</p></div></div>`;
  const KEYS = matchMedia('(pointer:fine)').matches ? '키보드: ← → 밀기, ↑ 돌리기, 스페이스 도움, ↓ 내리기' : '';
  function title() {
    const saved = store.get('bk-run'), can = saved && saved.b > 0 && saved.b < BATTLES.length; mode = 'menu'; titleOn = true; G = null; Sound.place(null); pageK = ''; hand.innerHTML = ''; handKey = '';
    open(`<h1>북잡이와 하늘블록</h1>${how()}<div class="row"><button class="go">북 치러 가기</button>${micBtn()}${can ? `<button class="alt" id="cont">${saved.b + 1}전투부터 잇기</button><button class="alt" id="bag">내 가방</button>` : ''}<i class="br"></i><button class="alt" id="hp">도움말</button><button class="alt" id="st">소리</button><button class="alt" id="ez">조작: ${easy ? '쉬움' : '보통'}</button><button class="alt lang" id="lg" lang="${Lang.en ? 'ko' : 'en'}">${Lang.en ? '\ud55c\uad6d\uc5b4' : 'English'}</button></div><p class="sub" id="snd" role="status"></p>${KEYS ? `<p class="sub">${KEYS}</p>` : ''}`, 'title');
    on('.go', fresh); on('#cont', () => { run = saved; begin(run.b, run.hard); }); on('#bag', () => bag(title, saved)); on('#hp', () => help(title)); on('#st', (i, el) => soundTest(el)); micOn(); ezBtn(); on('#lg', () => { setLang(!Lang.en); title(); });
  }
  const ezBtn = () => on('#ez', (i, el) => { easy = !easy; store.set('bk-easy', easy ? 1 : 0); if (G) G.easy = easy; el.textContent = tr('조작: ' + (easy ? '쉬움' : '보통')); });
  function help(back, tab = 0) { // 그림 도움말: 치는 법, 카드, 적 공격
    const item = (pic, n, d, c = '') => `<div class="it ${c}">${pic}<b>${n}</b><span>${d}</span></div>`, im = (id, o) => `<img src="${Art.portrait(id, o)}" alt="">`, T3 = ['치는 법', '카드', '적 공격'];
    const body = [() => how() + `<div class="tips"><p><b>내리기</b>자리가 맞으면 바로 놓기. 박자와 상관없어.</p><p><b>보드에 손가락으로</b>좌우로 쓸면 밀기, 톡 치면 돌리기, 아래로 쓸면 내리기.</p><p><b>약점 색</b>적 이름 옆 무늬와 같은 칸은 2배로 아파.</p><p><b>쉬운 조작</b>노란 테두리 카드를 누르면 돼. 박자를 놓쳐도 벌이 없어.</p><p><b>음성 조작</b>마이크를 켜고 왼쪽, 오른쪽, 돌려, 내려, 카드라고 말해.</p></div>`,
      () => `<div class="grid">${Object.keys(CARDS).map(id => item(`<i>${im(id)}${art(id)}</i>`, CARDS[id].name, CARDS[id].tip, CARDS[id].weak ? '' : 'strong')).join('')}</div><p>붉은 장수 카드는 세지만, 쓰면 연속이 사라져.</p>`,
      () => `<div class="grid four">${[['e0', '때리기', '방패병으로 막기'], ['e4', '던지기', '방패 1개가 블록 1개를 막아'], ['e5', '방해 줄', '빈칸 하나를 메우면 사라져'], ['e7', '불화살', '탄 색은 깃발병으로 다시'], ['e8', '기둥', '옆 칸부터 채우기'], ['e3', '물살', '화살표 쪽으로 밀려'], ['e9', '큰 방패', '약한 카드 5번 이어 깨기'], ['cook', '위험할 때', '취사병으로 체력 채우기']].map(a => item(`<i>${im(a[0], a[0][0] === 'e' ? { flip: 1 } : {})}</i>`, a[1], a[2])).join('')}</div>`][tab]();
    open(`<div class="tabs">${T3.map((n, i) => `<button class="tab${i === tab ? ' on' : ''}">${n}</button>`).join('')}</div>${body}<button class="go">알겠어</button>`, 'help'); on('.tab', i => { Sound.play('tap'); help(back, i); }); on('.go', back);
  }
  function bag(back, src) { // 내 가방: 모은 보물과 가진 카드를 접기/펼치기로 한눈에 본다
    const d = src || run || newRun(), hp = src && !G ? d.hp : (G ? G.hp : d.hp), rs = d.relics || [], dk = d.deck || [];
    const grouped = []; const map = {};
    dk.forEach(c => { const k = c.id + ':' + c.lv; if (!map[k]) { map[k] = { id: c.id, lv: c.lv, n: 0 }; grouped.push(map[k]); } map[k].n++; });
    grouped.sort((a, b) => CARDS[a.id].slot - CARDS[b.id].slot || b.lv - a.lv || CARDS[b.id].weak - CARDS[a.id].weak);
    const relicHtml = rs.length ? `<div class="bag-list">${rs.map(k => `<div class="bag-item"><span class="bag-ic">${relicSvg(k, 44)}</span><div class="bag-tx"><b>${RELICS[k].name}</b><span>${RELICS[k].tip}</span></div></div>`).join('')}</div>` : '<p class="bag-empty">아직 보물이 없어요.</p>';
    const cardHtml = grouped.length ? `<div class="bag-list">${grouped.map(c => { const k = CARDS[c.id]; return `<div class="bag-item${k.weak ? '' : ' strong'}${c.lv > 1 ? ' star' : ''}"><span class="bag-ic"><img src="${Art.portrait(c.id)}" alt=""></span><div class="bag-tx"><b>${k.name}${stars(c.lv)}</b><span>${k.tip}</span></div><span class="bag-cnt">${c.n}장</span></div>`; }).join('')}</div>` : '<p class="bag-empty">가진 카드가 없어요.</p>';
    const tog = '<span class="bag-tog bag-tog-open">열기</span><span class="bag-tog bag-tog-close">접기</span>';
    open(`<h2>내 가방</h2><p class="bag-sum">${(d.b || 0) + 1}전투 · 체력 ${hp} · 보물 ${rs.length}개 · 카드 ${dk.length}장</p><details class="bag-sec" open><summary><span>모은 보물 (${rs.length}개)</span>${tog}</summary><div class="bag-body">${relicHtml}</div></details><details class="bag-sec"><summary><span>가진 카드 (${dk.length}장)</span>${tog}</summary><div class="bag-body">${cardHtml}</div></details><button class="go">돌아가기</button>`, 'bag');
    on('.go', back);
  }
  function pause() { if (mode !== 'play') return; mode = 'pause'; pauseMenu(); }
  function pauseMenu() {
    open(`<h2>잠깐 쉬기</h2><div class="row"><button class="go">이어 하기</button><button class="alt" id="bag">내 가방</button><button class="alt" id="hp">도움말</button></div><div class="set"><label for="vM">음악</label><input id="vM" type="range" min="0" max="1" step=".05" value="${Sound.music}"><label for="vF">효과음</label><input id="vF" type="range" min="0" max="1" step=".05" value="${Sound.fx}"></div><div class="row"><button class="alt" id="ez">조작: ${easy ? '쉬움' : '보통'}</button><button class="alt" id="tp">짧은 팁 ${tipsOn ? '끄기' : '켜기'}</button><button class="alt" id="st">소리 확인</button>${micBtn(1)}<button class="alt" id="home">처음으로</button><button class="alt lang" id="lg" lang="${Lang.en ? 'ko' : 'en'}">${Lang.en ? '\ud55c\uad6d\uc5b4' : 'English'}</button></div><p class="sub" id="snd" role="status"></p>`);
    ezBtn(); micOn(); on('#lg', () => { setLang(!Lang.en); drawHand(); pauseMenu(); }); on('.go', resume); on('#bag', () => bag(pauseMenu, run)); on('#hp', () => help(pauseMenu)); on('#st', (i, el) => soundTest(el)); on('#tp', (i, el) => { tipsOn = !tipsOn; store.set('bk-tips', tipsOn ? 1 : 0); el.textContent = tr('짧은 팁 ' + (tipsOn ? '끄기' : '켜기')); }); on('#home', title);
    $('vM').oninput = e => { Sound.music = +e.target.value; store.set('bk-vol2', [Sound.music, Sound.fx]); }; $('vF').oninput = e => { Sound.fx = +e.target.value; store.set('bk-vol2', [Sound.music, Sound.fx]); }; $('vF').onchange = () => Sound.play('good', 0, 4); $('vM').onchange = () => Sound.play('rim');
  }
  function resume() { close(); gt = (kNext - 2.6) * T; kSound = kNext - 2; mode = 'play'; say('다시 박자를 들어 봐', 1.5); }
  const cardBtn = (c, x = '') => `<button class="pick${CARDS[c.id].weak ? '' : ' strong'}"><b>${CARDS[c.id].name}${stars(c.lv)}</b><i><img src="${Art.portrait(c.id)}" alt="">${art(c.id)}</i><span>${tipOf(c)}</span>${x}</button>`;
  const foe = (b, p) => `<img src="${Art.portrait('e' + b, { flip: 1, w: 260, h: 260, s: 96, x: .5, p })}" alt="">`, boy = (face, p) => `<img src="${Art.portrait('drum', { w: 260, h: 260, s: 112, x: .5, p: Object.assign({ face }, p) })}" alt="">`;
  function tally() { run.best = Math.max(run.best, G.best); run.maxHit = Math.max(run.maxHit, G.stat.maxHit); run.sec += G.stat.beats * T; }
  function won() {
    tally(); Sound.play('win'); run.hp = Math.min(MAXHP, G.hp + 10); run.tries = 0; run.left = 0;
    if (run.b === BATTLES.length - 1) return finish();
    let left = run.hard ? 2 : 1; const R = rng(run.seed + 7);
    const pick = () => { const o = offer(run.b, R); open(`<div class="foe">${boy('joy', { a: -1.2, w: -1.1, b: -1, w2: -1 })}</div><h2>${G.cfg.name} 물리쳤다!</h2><p class="big">카드 한 장을 골라!${run.hard ? ` (${left}장 더 고르기)` : ''}</p><div class="row">${o.map(c => cardBtn(c, CARDS[c.id].weak ? '' : `<span class="sub">${easy ? '쓰면 연속이 사라져' : '틀리면 방해 줄'}</span>`)).join('')}</div>`); on('.pick', i => { run.deck.push(o[i]); --left ? pick() : join(); }); };
    const join = () => { const p = pairs(run.deck).slice(0, 3); if (!p.length) return relic(); open(`<h2>같은 카드 합치기</h2><p>두 장이 별 카드 한 장이 돼. 연속도 더 빨리 올라.</p><div class="row">${p.map(c => cardBtn({ id: c.id, lv: c.lv + 1 }, `<span class="sub">${CARDS[c.id].name}${stars(c.lv)} 2장 →</span>`)).join('')}</div><button class="alt">그냥 가기</button>`); on('.pick', i => { run.deck = merge(run.deck, p[i]); Sound.play('up'); relic(); }); on('.alt', relic); };
    const relic = () => { const o = run.b % 2 ? relicOffer(run.relics, R) : []; if (!o.length) return camp(); open(`<h2>보물을 하나 골라!</h2><p>끝까지 힘을 주는 보물이야.</p><div class="row">${o.map(k => `<button class="pick relic"><b>${RELICS[k].name}</b><i>${relicSvg(k, 84)}</i><span>${RELICS[k].tip}</span></button>`).join('')}</div>`); on('.pick', i => { run.relics.push(o[i]); Sound.play('up'); Sound.play('heal', .2); camp(); }); };
    const camp = () => { const q = CAMPS[run.b]; if (!q) return road(); open(`<div class="foe"><img src="${Art.portrait(q.who, { w: 260, h: 260, s: 112, x: .5, p: { face: 'joy' } })}" alt=""></div><h2>${q.title}</h2><p>${q.text}</p><div class="row">${[q.a, q.b].map(a => `<button class="pick"><b>${a[0]}</b><span>${a[1]}</span></button>`).join('')}</div>`); on('.pick', i => { const id = (i ? q.b : q.a)[2](run, R); Sound.play(i ? 'heal' : 'up'); if (!id) return road(); const z = RELICS[id]; open(`<h2>${z ? '보물을 얻었다!' : '카드를 얻었다!'}</h2><div class="row"><div class="pick"><b>${(z || CARDS[id]).name}</b><i>${z ? relicSvg(id, 84) : `<img src="${Art.portrait(id)}" alt="">${art(id)}`}</i><span>${(z || CARDS[id]).tip}</span></div></div><button class="go">좋아</button>`); on('.go', road); }); };
    const road = () => { const n = BATTLES[run.b + 1]; open(`<h2>어느 길로 갈까?</h2><div class="foe">${foe(run.b + 1)}</div><p>${n.place}, ${n.name}${n.news ? '<br>' + n.news : ''}<br>새 악기: ${n.add}</p><div class="row"><button class="pick"><b>편한 길</b><span>카드 상 1장</span><span class="sub">보통 빠르기</span></button><button class="pick strong"><b>험한 길</b><span>카드 상 2장</span><span class="sub">빠른 북, 센 적</span></button></div>`); on('.pick', i => begin(run.b + 1, i === 1)); };
    pick();
  }
  function lost() {
    tally(); run.hp = MAXHP; run.left = G.ehp / G.ehpMax; run.tries++; run.falls++; store.set('bk-run', run);
    open(`<div class="foe">${boy('hurt', { a: 1.3, w: .8, b: 1.2, w2: .6, lean: -.12 })}</div><h2>${G.why === 'top' ? '블록이 하늘에 닿았다' : '북잡이가 쓰러졌다'}</h2><p>${G.why === 'top' ? '아래 줄의 빈칸부터 메워 봐.' : '방패병과 취사병을 써 봐.'} 깎은 체력은 그대로야!</p><p class="big">${G.cfg.name} 체력 ${Math.max(1, Math.round(G.ehp / G.ehpMax * 100))}% 남았다</p><div class="row"><button class="go">다시 하기</button><button class="alt">처음으로</button></div>`); on('.go', () => begin(run.b, run.hard)); on('.alt', title);
  }
  function finish() {
    const acc = Math.round(run.ok / Math.max(1, run.taps) * 100), s = acc + Math.min(40, run.best * 2) - run.falls * 8, rank = s > 115 ? '으뜸' : s > 90 ? '버금' : '새내기', next = s > 115 ? '가장 높은 등급이야!' : `${s > 90 ? '으뜸' : '버금'}까지 ${Math.ceil((s > 90 ? 116 : 91) - s)}점: 덜 지고, 더 길게 이어 치기`; store.set('bk-run', null); store.set('bk-clear', 1);
    open(`<div class="foe">${boy('joy', { a: -1.2, w: -1.1, b: -1, w2: -1 })}${foe(9, { face: 'hurt', lean: -.15 })}</div><h2>최강 장수를 이겼다!</h2><p>북잡이 등급</p><h1>${rank}</h1><div class="stats"><div><b>${acc}%</b>박자</div><div><b>${run.best}</b>최고 연속</div><div><b>${run.maxHit}</b>최고 한 방</div><div><b>${Math.round(run.sec / 60)}분</b>싸운 시간</div></div><p>${next}<br>다시 하면 첫 동료를 고를 수 있어.</p><button class="go">다른 카드로 다시</button>`); on('.go', fresh);
  }
  function fresh() { // 한 번 이긴 뒤에는 첫 동료를 골라 다른 조합으로 시작
    run = newRun(); if (!store.get('bk-clear')) return begin(0, false); const o = ['bow', 'runner', 'wood'].map(id => ({ id, lv: 1 }));
    open(`<div class="foe">${boy('joy', { a: -1.2, w: -1.1, b: -1, w2: -1 })}</div><h2>첫 동료 고르기</h2><p class="big">처음부터 함께할 카드를 눌러!</p><div class="row">${o.map(c => cardBtn(c)).join('')}</div>`); on('.pick', i => { run.deck.push(o[i]); begin(0, false); });
  }

  // 만드는 동안만 쓰는 창구: dev.js가 먼저 있을 때만 열린다(완성판에는 dev.js가 없다)
  if (window.__dev) window.__dev({ get G() { return G; }, get gt() { return gt; }, set gt(v) { gt = v; }, get T() { return T; }, get W() { return W; }, get mode() { return mode; }, get run() { return run; }, get fps() { return fps; }, tune, BASE, store, setTempo, useCard, drop, redraw() { bgK = ''; sprites = {}; }, begin: (b, d) => { run = Object.assign(newRun(), d); begin(b, false); } });
  { const v = store.get('bk-vol2'); if (v) { Sound.music = v[0]; Sound.fx = v[1]; } } // bk-vol2: 부드러운 새 기본값부터 시작한다
  { const v = store.get('bk-lang'); setLang(v ? v === 'en' : !/^ko/i.test(navigator.language || 'ko')); } // 처음에는 기기 말을 따른다
  layout(); title(); requestAnimationFrame(frame);
})();
