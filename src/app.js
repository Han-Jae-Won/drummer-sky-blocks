/* 북잡이와 하늘블록 — 화면과 조작. 규칙은 core.js, 소리는 sound.js */
(function () {
  'use strict';
  const { ROWS, JUNK, MAXHP, RULE, CARDS, BATTLES, Game, rng, offer, pairs, merge, startDeck, judge } = Core;
  const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d'), hand = $('hand'), ov = $('ov');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

  // ---------- 조절판 숫자 ----------
  const BASE = { speed: 1, win: 1, shake: 1, stop: 3, lag: 0 };
  let tune = Object.assign({}, BASE, store.get('bk-tune'));

  // ---------- 회색 상자 색 ----------
  const INK = '#26282a', HOT = '#ee6a2c', COL = [null, '#cf5a48', '#4a7fc4', '#d9a92f', '#7b7e80'], NAME = ['', '빨강', '파랑', '노랑'];
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const SH = {}; const sh = (c, k) => SH[c + k] || (SH[c + k] = shade(c, k));

  // ---------- 카드 그림 ----------
  const P = (d, c = 'currentColor', w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const PIC = {
    spear: P('M22 12 10 24l12 12M10 24h28'), horse: P('M18 12 6 24l12 12M34 12 22 24l12 12M22 24h22'),
    shield: P('M36 16A15 15 0 1 0 39 27M37 6v11H26') + '<path d="M17 17h14v9c0 5-7 8-7 8s-7-3-7-8z" fill="currentColor"/>',
    bow: P('M36 16A15 15 0 1 0 39 27M37 6v11H26') + P('M17 30 30 18M30 18h-7M30 18v7', 'currentColor', 3.5),
    flag: P('M12 6v36') + '<path d="M12 8h26l-7 9 7 9H12z" fill="FLAG" stroke="currentColor" stroke-width="3"/>',
    cook: '<path d="M6 22h36c0 12-7 19-18 19S6 34 6 22z" fill="currentColor"/>' + P('M17 15c-3-4 3-5 0-9M27 15c-3-4 3-5 0-9', 'currentColor', 4),
    runner: '<rect x="7" y="14" width="18" height="25" rx="3" fill="none" stroke="currentColor" stroke-width="4"/><rect x="18" y="8" width="20" height="28" rx="3" fill="currentColor"/>' + P('M28 15v14M21 22h14', '#f4f4f1', 4),
    wood: '<path d="M8 8h24v11H8z" fill="currentColor"/>' + P('M20 20v20', 'currentColor', 7) + P('M33 40h9', 'currentColor', 5),
    guan: '<path d="M4 8h40v6H4zM4 18h40v6H4z" fill="currentColor" opacity=".45"/>' + P('M10 46 34 14', 'currentColor', 5) + '<path d="M30 4c12 2 14 12 8 20-1-6-5-10-12-11z" fill="#ee6a2c"/>',
    zhao: '<path d="M4 6h40v6H4zM4 16h40v6H4z" fill="currentColor" opacity=".45"/>' + P('M8 44 40 10M30 10h10v10', '#ee6a2c', 5),
    huang: P('M14 6c20 6 20 30 0 36', 'currentColor', 5) + P('M14 6v36', 'currentColor', 2.5) + P('M6 24h36M34 16l8 8-8 8', '#ee6a2c', 5),
    zhang: '<path d="M4 26h40v6H4zM4 36h40v6H4z" fill="currentColor" opacity=".45"/>' + P('M38 4 14 46', '#ee6a2c', 7)
  };
  const art = (id, flip) => `<svg viewBox="0 0 48 48" aria-hidden="true"${flip ? ' style="transform:scaleX(-1)"' : ''}>${PIC[id].replace('FLAG', G ? COL[G.weakColor] : '#999')}</svg>`;
  const stars = n => n > 1 ? '★'.repeat(n - 1) : '';
  const tipOf = c => { const k = CARDS[c.id]; return k.tip; };

  // ---------- 상태 ----------
  let G = null, run = null, mode = 'menu', gt = 0, T = 1, W = 1, kNext = 0, kEnd = 1, kSound = -2, last = 0, L = {}, dpr = 1;
  let fx = [], vis = {}, freeze = 0, shakeA = 0, hint = '', hintT = 0, goal = null, goalN = -1, endAt = 0, fps = [], err = null;
  const now = () => performance.now() / 1000;
  const rand = (a, b) => a + Math.random() * (b - a), ease = t => 1 - (1 - t) * (1 - t), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // ---------- 배치 ----------
  function layout() {
    const w = innerWidth, h = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const bw = G ? G.W : 6, port = w < h * 1.05; let c, f, b, H, side;
    if (port) {
      const fh = Math.round(cl(h * .25, 130, 250)), hh = Math.round(cl(h * .17, 92, 150)), hintH = 30;
      c = Math.floor(Math.min((h - fh - hh - hintH - 26) / ROWS, (w - 116) / bw)); f = { x: 0, y: 0, w, h: fh };
      b = { x: Math.round((w - c * bw) / 2), y: fh + hintH + Math.max(0, (h - fh - hh - hintH - 26 - c * ROWS) / 2 | 0) };
      const hw = Math.min(w - 20, 560); H = { x: (w - hw) / 2, y: h - hh - 12, w: hw, h: hh }; side = (w - c * bw) / 2;
    } else {
      c = Math.floor(Math.min((h - 24) / ROWS, w * .36 / bw)); side = cl(w * .085, 64, 110); b = { x: Math.round(side), y: Math.round((h - c * ROWS) / 2) };
      const rx = Math.round(side * 2 + c * bw), rw = w - rx, hh = cl(h * .27, 104, 210); f = { x: rx, y: 0, w: rw, h: h - hh - 62 };
      const hw = Math.min(rw - 20, 640); H = { x: rx + (rw - hw) / 2, y: h - hh - 14, w: hw, h: hh };
    }
    L = { w, h, port, c, f, b, H, side, bw: c * bw, hx: port ? w / 2 : f.x + f.w / 2, hy: port ? f.h + 15 : f.h + 24, u: Math.min((f.h - 46) / 4.5, f.w / 10.5) };
    Object.assign(hand.style, { left: H.x + 'px', top: H.y + 'px', width: H.w + 'px', height: H.h + 'px' });
    const bs = Math.min(50, side - 6), place = (el, x, y, hh) => Object.assign(el.style, { left: x + 'px', top: y + 'px', width: bs + 'px', height: hh + 'px' });
    place($('bPause'), b.x - side / 2 - bs / 2, b.y + c * ROWS - 48, 46);
    place($('bDrop'), b.x + L.bw + side / 2 - bs / 2, b.y + c * ROWS - 64, 62);
  }

  // ---------- 손패 ----------
  let handKey = '';
  function drawHand() {
    const key = G.hand.map(c => c.id + c.lv).join() + G.weakColor; if (key === handKey) return; const old = handKey.split(','); handKey = key;
    G.hand.forEach((c, i) => {
      let el = hand.children[i]; const k = CARDS[c.id], same = (old[i] || '').replace(/\d$/, '') === c.id && old[i] && i < 2;
      if (!el) { el = document.createElement('div'); hand.append(el); el.addEventListener('pointerdown', tapCard); }
      el.className = 'card' + (k.weak ? '' : ' strong') + (same ? '' : ' pop'); el.dataset.i = i;
      const pic = i ? art(c.id) : `<span class="lr">${art(c.id)}${art(c.id, 1)}</span>`;
      el.innerHTML = `<div class="top j">${k.name}${stars(c.lv)}</div><div class="pic">${pic}</div><div class="tip">${k.weak ? tipOf(c) : tipOf(c) + ' <span class="sub">위험!</span>'}</div>` +
        (i ? `<button class="tap" data-d="0" aria-label="${k.name}: ${k.tip}"></button>` : `<button class="tap l" data-d="-1" aria-label="${k.name} 왼쪽"></button><button class="tap r" data-d="1" aria-label="${k.name} 오른쪽"></button>`);
    });
  }
  function tapCard(e) { const b = e.target.closest('.tap'); if (!b) return; e.preventDefault(); useCard(+e.currentTarget.dataset.i, +b.dataset.d, e.timeStamp); }
  function useCard(i, dir, ts) {
    if (mode !== 'play' || G.over) return;
    const t = gt + Math.max(-.05, Math.min(.05, (ts - last) / 1000)) - tune.lag, off = t - Math.round(t / T) * T, grade = judge(Math.abs(off), W);
    if (Math.round(t / T) < Math.max(1, kNext - 1)) return;   // 예비 박에는 치지 않는다
    const el = hand.children[i];
    if (!G.play(i, dir, grade)) return;
    vis.drum = now(); vis.grade = { s: grade === 'perfect' ? '딱!' : grade === 'good' ? '좋아!' : off < 0 ? '빨라!' : '늦어!', ok: grade !== 'miss', t: now() };
    handle(); drawHand(); el.classList.remove('pop', 'bad'); void el.offsetWidth; el.classList.add(grade === 'miss' ? 'bad' : 'pop');
  }
  let dropAt = 0;
  function drop() { if (mode !== 'play' || G.over || gt < .5 * T || now() - dropAt < .18) return; dropAt = now(); G.drop(); handle(); drawHand(); }
  $('bDrop').addEventListener('pointerdown', e => { e.preventDefault(); drop(); });
  $('bPause').addEventListener('click', pause);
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
  const qx = i => 2.35 + (i % 4) * .58 + (i >= 4 ? .28 : 0);
  const enemyX = () => fieldW() - 1.7 + (1 - vis.hp / G.ehpMax) * .5 + vis.kx;
  const enemySize = () => vis.giant ? 4.1 : G.cfg.size || 2.5;
  const cellXY = (x, y) => [L.b.x + (x + .5) * L.c, L.b.y + (y + .5) * L.c];

  // ---------- 규칙에서 온 일을 화면과 소리로 ----------
  function say(s, sec = 2.4) { hint = s; hintT = now() + sec; }
  function nextHit() { let t = Math.ceil(gt / T) * T - gt; if (t < .42) t += T; return now() + t; }
  function handle() {
    for (const e of G.take()) switch (e.t) {
      case 'card':
        if (e.ok) { Sound.play('good', 0, G.streak); if (e.weak) { vis.join = now(); if (e.up) { Sound.play('up', .05); vis.up = now(); say(`병사가 모였다! 공격 ${G.mult}배`); } } }
        else { Sound.play('miss'); if (!e.weak) say('장수를 헛디뎠다! 방해 줄이 생겼어'); }
        run.taps++; if (e.ok) run.ok++; break;
      case 'spawn': vis.py = G.p.y - .9; vis.px = G.p.x; break;
      case 'lock': Sound.play('lock'); e.cells.forEach(([x, y]) => fx.push({ k: 'pop', x, y, t: now(), d: .18 })); break;
      case 'slam': vis.slam = now(); break;
      case 'charge': charge(e); break;
      case 'giantOut': vis.giantGo = vis.lastHit; break;
      case 'arrow': fx.push({ k: 'arrow', t: now(), d: .28 }); Sound.play('arrow'); break;
      case 'poke': { const d = e.d, hp = e.hp; if (!d) { num('막혔다', enemyX() - .8, 2.6, .7); break; } fx.push({ k: 'later', t: now(), d: .28, end() { vis.hp = hp; vis.kv += 1.2; num('-' + d, enemyX(), enemySize(), .7); } }); break; }
      case 'heal': if (e.n) { num('+' + e.n, 1.1, 2.3, .8, '#2f7d4a'); Sound.play('heal'); } break;
      case 'windup': vis.wind = e.cd; if (e.cd === 3) Sound.play('warn'); break;
      case 'struck': struck(e); break;
      case 'junk': shakeA = .6; vis.hurt = now(); break;
      case 'toss': e.ys.forEach((y, i) => fx.push({ k: 'throw', x: e.x, y, t: now(), d: .34 + i * .06, end() { fx.push({ k: 'pop', x: e.x, y, t: now(), d: .2 }); Sound.play('lock'); } })); break;
      case 'burn': e.cells.forEach(([x, y]) => fx.push({ k: 'burn', x, y, t: now(), d: .5 })); Sound.play('arrow'); if (e.cells.length) say('불화살! 약점 색이 타 버렸다'); break;
      case 'flow': vis.flow = now(); Sound.play('splash'); break;
      case 'saved': shakeA = .9; say('병사들이 천장을 받쳤다! 체력 -2', 3); Sound.play('block'); for (let y = 6; y < ROWS; y++) fx.push({ k: 'flash', y, t: now(), d: .4 }); break;
      case 'tired': if (e.n < .3) say('적이 지쳤다! 더 크게 밀린다', 3); vis.tired = 1; break;
      case 'crack': vis.crack = now(); shakeA = .8; Sound.play('hit', 0, 1); say('방패가 깨졌다! 지금 돌격', 3); for (let i = 0; i < 14; i++) fx.push({ k: 'dust', t: now(), d: rand(.4, .8), x: enemyX() - 1.3, y: rand(.5, 3), vx: rand(-4, 2), vy: rand(1, 6), s: rand(.12, .3) }); break;
      case 'tempo': { const o = T; setTempo(); gt *= T / o; say('장수가 화났다! 북이 빨라진다', 3); Sound.play('warn', .3); break; }
      case 'win': endAt = Math.max(now(), vis.lastHit || 0) + .05; break;
      case 'lose': endAt = now() + .5; Sound.play('lose'); break;
    }
  }
  function charge(e) { // 채운 줄의 칸이 날아가 병사가 되고, 다음 북소리에 적을 들이받는다
    const t0 = now(), th = nextHit(), n = e.cells.length, q = Math.min(8, vis.q | 0); vis.lastHit = th; vis.q = e.hero ? vis.q : 0;
    e.rows.forEach(y => fx.push({ k: 'flash', y, t: t0, d: .25 }));
    const units = e.cells.map((c, i) => ({ c: c.c, from: cellXY(c.x, c.y), x: 2.6 + (i % 7) * .36 + (i / 7 | 0) * .17, j: Math.random() }));
    for (let i = 0; i < q; i++) units.push({ c: 0, x: qx(i), j: Math.random() });
    fx.push({ k: 'squad', t: t0, th, d: th - t0 + .55, units, mult: e.mult, hero: e.hero });
    for (let i = 1; i < 5; i++) Sound.play('step', (th - t0) * (.45 + i * .11)); // 발소리는 달린 거리에 맞춘다
    fx.push({ k: 'later', t: t0, d: th - t0, end() {
      const big = cl(.5 + e.mult * .1 + n * .02, .5, 1.3); freeze = now() + tune.stop / 60; shakeA = big; vis.kv += 5 + big * 4; vis.white = now();
      Sound.play('hit', 0, big); if (!e.giant && !e.d) { num('방패에 막혔다', enemyX() - .8, 3, .9); say('약한 카드 5연속이면 방패가 깨져!', 3); } else if (!e.giant) { vis.hp = e.hp; num('-' + e.d, enemyX() - .2, enemySize() + .1, 1.1 + big * .5, '#b3401a'); }
      for (let i = 0; i < 12; i++) fx.push({ k: 'dust', t: now(), d: rand(.3, .6), x: enemyX() - .6, y: rand(.2, 1.6), vx: rand(-3, 2), vy: rand(1, 5), s: rand(.08, .2) });
      if (e.giant) say('최강 장수가 밀려났다! 진짜 싸움 시작', 3); else if (e.mult > 1 && e.d) say(`${e.mult}배 돌격! ${e.d}만큼 밀어냈다`);
    } });
  }
  function struck(e) { vis.swing = now(); vis.wind = 0; if (e.d) { shakeA = .7; vis.hurt = now(); num('-' + e.d, 1, 2.3, 1, '#b3401a'); Sound.play('hurt'); } else { num('막았다', 1.2, 2.3, .8); Sound.play('block'); } }
  function num(s, x, y, size, c) { fx.push({ k: 'num', s, x, y, size, c: c || INK, t: now(), d: .9 }); }

  // ---------- 그리기 ----------
  function box(x, y, w, h, c) { // 회색 상자: 앞면 + 윗면 + 옆면
    const d = Math.min(w, h) * .22; g.fillStyle = c; g.fillRect(x, y, w, h);
    g.fillStyle = sh(c, 1.18); g.beginPath(); g.moveTo(x, y); g.lineTo(x + d, y - d); g.lineTo(x + w + d, y - d); g.lineTo(x + w, y); g.fill();
    g.fillStyle = sh(c, .74); g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w + d, y - d); g.lineTo(x + w + d, y + h - d); g.lineTo(x + w, y + h); g.fill();
  }
  function text(s, x, y, size, c, al = 'center', font = 'Jua') { g.font = `${size}px ${font},"Noto Sans KR",sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); }
  function mark(c, x, y, r) { // 색을 못 가려도 모양으로 안다
    g.fillStyle = 'rgba(255,255,255,.72)'; g.beginPath();
    if (c === 1) { g.moveTo(x, y - r); g.lineTo(x + r, y + r * .8); g.lineTo(x - r, y + r * .8); } else if (c === 2) g.arc(x, y, r * .85, 0, 7); else if (c === 3) g.rect(x - r * .75, y - r * .75, r * 1.5, r * 1.5);
    else { g.fillStyle = 'rgba(0,0,0,.3)'; g.rect(x - r, y - r * .25, r * 2, r * .5); } g.fill();
  }
  function cell(x, y, c, s) { g.fillStyle = sh(COL[c], .7); g.fillRect(x, y, s, s); g.fillStyle = sh(COL[c], 1.2); g.fillRect(x, y, s - 2, s * .16); g.fillStyle = COL[c]; g.fillRect(x + 1, y + s * .14, s - 3, s * .74); mark(c, x + s / 2, y + s * .52, s * .19); }
  function soldier(x, y, run, c, size = 1) { // 키 1.7m
    const u = L.u * size, px = fieldX(x), py = ground() - y * L.u, s = Math.sin(run) * .2 * u, col = c ? COL[c] : '#8b8e90';
    g.fillStyle = '#4c5053'; g.fillRect(px - .17 * u + s, py - .45 * u, .15 * u, .45 * u); g.fillRect(px + .03 * u - s, py - .45 * u, .15 * u, .45 * u);
    box(px - .24 * u, py - 1.05 * u, .48 * u, .62 * u, col); box(px - .17 * u, py - 1.45 * u, .34 * u, .34 * u, '#d4d5d2');
    g.strokeStyle = '#4c5053'; g.lineWidth = .07 * u; g.beginPath(); g.moveTo(px - .25 * u, py - .62 * u); g.lineTo(px + .75 * u, py - .95 * u); g.stroke();
  }
  function limb(x, y, a, len, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); g.lineCap = 'butt'; return [x + Math.cos(a) * len, y + Math.sin(a) * len]; }
  function drummer(t, ph) {
    const u = L.u, x = fieldX(.8), y = ground(), since = t - vis.drum, hit = since < .22 ? 1 - since / .22 : 0, hurt = t - vis.hurt < .3 ? Math.sin(t * 60) * .08 * u : 0;
    const br = Math.sin(t * 1.9) * .025 * u, lift = hit ? 0 : ease(cl(1 - Math.abs(ph - .5) * 2)); // 북채: 박자 사이에 들고 박자에 내린다
    const X = x + hurt; g.fillStyle = '#4c5053'; g.fillRect(X - .2 * u, y - .4 * u, .16 * u, .4 * u); g.fillRect(X + .05 * u, y - .4 * u, .16 * u, .4 * u);
    box(X - .27 * u, y - 1 * u - br, .54 * u, .62 * u, '#e7e7e3'); box(X - .2 * u, y - 1.42 * u - br * 1.6, .4 * u, .38 * u, '#f3f3ef'); eyes(X + .04 * u, y - 1.22 * u - br * 1.6, .045 * u, t, 3);
    const sq = hit * .14, dx = x + .62 * u, dw = .95 * u * (1 + sq), dh = .8 * u * (1 - sq); box(dx + (.95 * u - dw) / 2, y - dh, dw, dh, '#9b6f4a'); g.fillStyle = '#efe6d2'; g.fillRect(dx + (.95 * u - dw) / 2 - 2, y - dh - .1 * u, dw + 4, .17 * u);
    if (hit) { g.strokeStyle = HOT; g.lineWidth = 3; g.beginPath(); g.ellipse(dx + .5 * u, y - dh, u * (.6 + (1 - hit) * .8), u * (.18 + (1 - hit) * .25), 0, 0, 7); g.globalAlpha = hit; g.stroke(); g.globalAlpha = 1; }
    [[-.05, 0], [.2, .12]].forEach(([ox, dl]) => { const a = .15 - (lift - dl) * 1.15, [hx, hy] = limb(X + ox * u, y - .88 * u, a * .6 + .1, .42 * u, .12 * u, '#c9cac6'); limb(hx, hy, a, .5 * u, .06 * u, '#5d432c'); });
  }
  const blinkAt = [1, 2, 3]; function eyes(x, y, r, t, id, c = INK) { const b = blinkAt[id % 3]; if (t > b + .12) blinkAt[id % 3] = t + rand(1.4, 4.5); const sh = t > b ? .15 : 1, look = Math.sin(t * .7 + id) * r * .5; g.fillStyle = c; g.beginPath(); g.ellipse(x - r * 1.6 + look, y, r, r * 1.3 * sh, 0, 0, 7); g.ellipse(x + r * 1.9 + look, y, r, r * 1.3 * sh, 0, 0, 7); g.fill(); }
  function enemy(t, x, s, over, away) {
    const u = L.u, S = s * u / 2.5, y = ground(), sw = t - vis.swing, br = Math.sin(t * 1.5) * .03 * S, wind = vis.wind ? (4 - vis.wind) / 3 : 0, white = t - vis.white < .07;
    let lunge = sw < .35 ? Math.sin(cl(sw / .35) * Math.PI) * 2.2 : 0; const X = fieldX(x - lunge), c = white ? '#ffffff' : '#63686c';
    g.save(); g.translate(X, y); if (over) { g.rotate(cl(over * 2.2) * 1.45); g.globalAlpha = cl(2.4 - over * 1.6); } else g.rotate(cl(vis.kx * .25, -.1, .35) - wind * .05 * -1);
    const leg = away ? Math.sin(t * 16) * .2 * S : 0; g.fillStyle = '#3b3e41'; g.fillRect(-.42 * S + leg, -.7 * S, .34 * S, .7 * S); g.fillRect(.12 * S - leg, -.7 * S, .34 * S, .7 * S);
    box(-.62 * S, -1.72 * S - br, 1.24 * S, 1.08 * S, c); box(-.33 * S, -2.36 * S - br * 1.5, .66 * S, .58 * S, white ? '#ffffff' : '#8e9396');
    if (s > 3) { g.strokeStyle = HOT; g.lineWidth = .07 * S; g.beginPath(); g.moveTo(-.1 * S, -2.4 * S); g.quadraticCurveTo(.1 * S, -3 * S, .7 * S, -2.9 * S); g.moveTo(.1 * S, -2.4 * S); g.quadraticCurveTo(.3 * S, -2.8 * S, .9 * S, -2.6 * S); g.stroke(); }
    eyes(-.1 * S, -2.08 * S - br * 1.5, .07 * S, t, 1); g.strokeStyle = INK; g.lineWidth = .05 * S; g.beginPath(); g.moveTo(-.3 * S, -2.25 * S); g.lineTo(-.06 * S, -2.17 * S); g.stroke();
    const a = sw < .35 ? 2.6 : -2.5 + (1 - wind) * 1.2 * -1 + (wind ? Math.sin(t * 40) * .03 : 0), [hx, hy] = limb(-.5 * S, -1.4 * S, sw < .35 ? 2.7 : 2.6 + wind * .9, .6 * S, .24 * S, '#7c8184'); limb(hx, hy, a, 1.3 * S, .2 * S, vis.wind === 1 ? HOT : '#3b3e41');
    g.restore();
    if (vis.wind && !over && !away) { const r = .34 * u * (1 + .15 * Math.sin(t * 14)); g.fillStyle = HOT; g.beginPath(); g.arc(X - .9 * S, y - 2.5 * S, r, 0, 7); g.fill(); text(vis.wind, X - .9 * S, y - 2.5 * S + 1, .46 * u, '#1d1004'); }
  }
  function bar(x, y, w, h, v, m, c, left) { g.fillStyle = '#a3a5a3'; g.fillRect(x, y, w, h); const f = w * cl(v / m); g.fillStyle = c; g.fillRect(left ? x : x + w - f, y, f, h); }

  function drawField(t, ph) {
    const f = L.f, u = L.u, gy = ground(); g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip();
    g.fillStyle = '#dcddda'; g.fillRect(f.x, f.y, f.w, f.h);
    for (let i = 0; i < 9; i++) { const bx = f.x + ((i * 2.7 + .4) % (f.w / u + 2)) * u - u, bh = (1 + (i * 37 % 5) * .35) * u; g.fillStyle = i % 2 ? '#d0d1ce' : '#c8cac6'; g.fillRect(bx, gy - bh, u * 2.2, bh); } // 먼 언덕 자리
    const z = G.cfg.zone;
    if (z === 1) { g.fillStyle = '#aebbc2'; g.fillRect(f.x, gy - u * .9, f.w, u); g.fillStyle = '#c3ced3'; for (let i = 0; i < 9; i++) g.fillRect(f.x + ((i * 1.9 * u + t * u * .5 * G.flowDir) % (f.w + u * 2) + f.w + u * 2) % (f.w + u * 2) - u, gy - u * (.25 + i % 3 * .22), u * .9, 3); }
    if (z === 2) { g.fillStyle = '#bcbeb9'; g.fillRect(f.x, gy - u * 1.1, f.w, u * 1.1); for (let i = 0; i < f.w / u; i += 1.2) g.fillRect(f.x + i * u, gy - u * 1.6, u * .7, u * .5); }
    g.fillStyle = z === 1 ? '#a08f7c' : '#b3b5b1'; g.fillRect(f.x, gy, f.w, f.h); g.fillStyle = '#a4a6a2'; for (let i = 0; i < f.w / u; i++) g.fillRect(f.x + i * u, gy, 2, 7); // 1m 눈금
    const x = enemyX(), over = G.over === 'win' && endAt && t > endAt ? t - endAt : 0;
    if (vis.giant && vis.giantGo && t > vis.giantGo) { const d = t - vis.giantGo; enemy(t, x + Math.max(0, d - .5) * 5, 4.1, 0, d > .5); if (d > 1.3) { vis.giant = false; vis.giantGo = 0; vis.enter = t; } }
    else { const en = vis.enter ? (1 - ease(cl((t - vis.enter) / .6))) * 4 : 0; enemy(t, x + en, enemySize(), over); }
    const ca = vis.crack ? (t - vis.crack) / .3 : 9; if (G.armor || ca < 1) { const s = 1 + (G.armor ? 0 : ca * .4), px = x - 1.5; g.globalAlpha = G.armor ? 1 : 1 - ca; box(fieldX(px) - u * .2 * s, gy - u * 3 * s, u * .5 * s, u * 2.8 * s, '#c98a3c'); g.globalAlpha = 1; for (let i = 0; i < 5; i++) { g.fillStyle = i < G.streak ? HOT : '#f4f4f1'; g.beginPath(); g.arc(fieldX(px) + u * .05, gy - u * (.55 + i * .5), u * .15, 0, 7); g.fill(); } }
    const q = Math.min(8, vis.q); for (let i = Math.ceil(q) - 1; i >= 0; i--) { const join = i === Math.ceil(q) - 1 ? cl((t - vis.join) / .18) : 1, hop = Math.abs(Math.sin(ph * Math.PI)) * .12; soldier(qx(i) - (1 - join) * .8, hop + Math.sin(join * Math.PI) * .6, 0, 0, i >= 4 ? 1 : .92); }
    drummer(t, ph);
    for (const e of fx) { const a = (t - e.t) / e.d; if (e.k === 'arrow') { g.strokeStyle = INK; g.lineWidth = 3; const ax = fieldX(1.6 + (x - 2.2) * a), ay = gy - (1.2 + Math.sin(a * Math.PI) * 1.1) * u; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax - .6 * u, ay + .1 * u); g.stroke(); } else if (e.k === 'dust') { const q = t - e.t; g.fillStyle = '#8b8e8a'; const s = e.s * u * (1 - a); g.fillRect(fieldX(e.x + e.vx * q), gy - (e.y + e.vy * q - 7 * q * q) * u, s, s); } }
    g.restore();
    for (const e of fx) if (e.k === 'squad') squad(e, t, x); else if (e.k === 'throw') { const a = cl((t - e.t) / e.d), [tx, ty] = cellXY(e.x, e.y), sx = fieldX(x - 1), sy = gy - 2 * u, s = L.c; cell(sx + (tx - sx) * a - s / 2, sy + (ty - sy) * a - Math.sin(a * Math.PI) * 50 - s / 2, JUNK, s); }
    // 체력과 배수
    const bw = Math.min(f.w * .36, 260), y = f.y + 12; bar(f.x + 10, y, bw, 14, G.hp, MAXHP, '#3f8a5a', 1); bar(f.x + f.w - 10 - bw, y, bw, 14, vis.hp, G.ehpMax, '#b3401a', 0);
    text(`북잡이 ${G.hp}` + (G.guard ? `  방패 ${G.guard}` : ''), f.x + 10, y + 26, 16, INK, 'left');
    text(vis.giant ? '최강 장수' : `${G.cfg.name} ${Math.ceil(vis.hp)}`, f.x + f.w - 10, y + 26, 16, INK, 'right');
    if (!vis.giant) { const s = 16, wx = f.x + f.w - 16 - s - g.measureText(`${G.cfg.name} ${Math.ceil(vis.hp)}`).width; cell(wx, y + 18, G.weakColor, s); text('약점', wx - 5, y + 26, 14, INK, 'right'); }
    for (const e of fx) if (e.k === 'num') { const a = (t - e.t) / e.d; g.globalAlpha = cl(2.4 - a * 2.4); const s = Math.max(20, u * .62) * e.size; g.lineWidth = s * .16; g.strokeStyle = '#f4f4f1'; g.lineJoin = 'round'; g.font = `${s}px Jua,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const nx = cl(fieldX(e.x), f.x + s, f.x + f.w - s), ny = Math.max(f.y + 62, gy - e.y * u) - ease(cl(a * 2)) * u * .5; g.strokeText(e.s, nx, ny); g.fillStyle = e.c; g.fillText(e.s, nx, ny); g.globalAlpha = 1; }
  }
  function squad(e, t, ex) { // 날기 40% → 달리기 60% → 들이받고 튕김
    const a = cl((t - e.t) / (e.th - e.t)), after = t - e.th;
    for (const m of e.units) {
      if (m.from && a < .4) { const k = ease(a / .4), sx = fieldX(m.x), sy = ground() - .7 * L.u, x = m.from[0] + (sx - m.from[0]) * k, y = m.from[1] + (sy - m.from[1]) * k - Math.sin(k * Math.PI) * 40, s = L.c * (1 - k * .45); cell(x - s / 2, y - s / 2, m.c, s); continue; }
      const k = cl((a - .4) / .6), run = k * k, end = ex - 1 - m.j * .5; let x = m.x + (end - m.x) * run, y = Math.abs(Math.sin(k * 9 + m.j * 6)) * .15;
      if (after > 0) { x -= after * (2 + m.j * 3); y = Math.max(0, after * (3 + m.j * 2) - after * after * 9); g.globalAlpha = cl(1.3 - after * 2.3); }
      soldier(x, y, k * 22 + m.j * 6, m.c); g.globalAlpha = 1;
    }
  }
  function drawBoard(t, ph, near) {
    const { c, b } = L, W0 = G.W; g.fillStyle = '#e9e9e5'; g.fillRect(b.x - 5, b.y - 5, L.bw + 10, c * ROWS + 10); g.fillStyle = '#d3d4d0';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < W0; x++) g.fillRect(b.x + x * c + 1, b.y + y * c + 1, c - 2, c - 2);
    if (G.grid[3].some(Boolean)) { g.fillStyle = `rgba(238,106,44,${.25 + .15 * Math.sin(t * 7)})`; g.fillRect(b.x, b.y, L.bw, c * .5); }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < W0; x++) if (G.grid[y][x]) cell(b.x + x * c, b.y + y * c, G.grid[y][x], c - 1);
    if (G.cfg.flow) { const soon = G.cfg.flow - G.stat.beats % G.cfg.flow === 1, d = G.flowDir; g.strokeStyle = soon ? '#2f6f96' : 'rgba(74,127,160,.45)'; g.lineWidth = soon ? 6 : 4; for (let i = 0; i < 3; i++) { const yy = b.y + c * (2.5 + i * 3.2), xx = b.x + L.bw / 2 + d * (((t * .6 + i * .33) % 1) - .5) * L.bw * .5; g.beginPath(); g.moveTo(xx - d * c * .35, yy - c * .35); g.lineTo(xx + d * c * .15, yy); g.lineTo(xx - d * c * .35, yy + c * .35); g.stroke(); } }
    for (const e of fx) { const a = (t - e.t) / e.d; if (e.k === 'burn') { g.fillStyle = HOT; g.globalAlpha = 1 - a; for (let i = 0; i < 3; i++) g.fillRect(b.x + (e.x + .2 + i * .25) * c, b.y + (e.y + .7 - a * (1 + i * .3)) * c, c * .2, c * .3); g.globalAlpha = 1; } else if (e.k === 'flash') { g.fillStyle = `rgba(255,255,255,${1 - a})`; g.fillRect(b.x - a * 20, b.y + e.y * c, L.bw + a * 40, c); } else if (e.k === 'pop') { g.fillStyle = `rgba(255,255,255,${.6 * (1 - a)})`; g.fillRect(b.x + e.x * c, b.y + e.y * c, c, c); } }
    if (!G.over) {
      const p = G.p, gh = G.ghost(); g.lineWidth = 3; g.strokeStyle = COL[p.c]; G.cells(gh).forEach(([x, y]) => { if (y >= 0) g.strokeRect(b.x + x * c + 3, b.y + y * c + 3, c - 6, c - 6); });
      if (goal && run.b === 0) { g.strokeStyle = HOT; g.setLineDash([5, 4]); G.cells(goal.q).forEach(([x, y]) => g.strokeRect(b.x + x * c + 2, b.y + y * c + 2, c - 4, c - 4)); g.setLineDash([]); }
      let sx = 0, sy = 0; const cs = G.cells(p); cs.forEach(([x, y]) => { const px = b.x + (x - p.x + vis.px) * c, py = b.y + (y - p.y + vis.py) * c; sx += px + c / 2; sy += py + c / 2; if (y - p.y + vis.py > -.9) cell(px, py, p.c, c - 1); });
      // 박자 링: 눈이 가 있는 블록 둘레에서 줄어든다
      const x = sx / cs.length, y = sy / cs.length, r = c * 1.75, left = 1 - ph, on = near; g.lineWidth = 3; g.strokeStyle = on ? HOT : 'rgba(38,40,42,.45)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
      if (gt > -T * 3) { g.lineWidth = on ? 6 : 4; g.strokeStyle = on ? HOT : INK; g.globalAlpha = on ? 1 : .35 + .55 * ph; g.beginPath(); g.arc(x, y, r * (1 + left * 1.1), 0, 7); g.stroke(); g.globalAlpha = 1; }
      const gr = vis.grade, ga = gr ? (t - gr.t) / .5 : 1; if (ga < 1) { g.globalAlpha = 1 - ga * ga; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#f4f4f1'; const s = Math.max(24, c * .9), gx = cl(x, b.x + s, b.x + L.bw - s), yy = Math.max(b.y + s * .6, y - r - ga * 14); g.font = `${s}px Jua,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(gr.s, gx, yy); g.fillStyle = gr.ok ? '#b3401a' : '#5b5f62'; g.fillText(gr.s, gx, yy); g.globalAlpha = 1; }
    }
    // 왼쪽: 다음 블록
    const lx = b.x - L.side / 2, s = Math.min(15, L.side / 4.6); text('다음', lx, b.y + 10, 16, INK); const nc = G.cells({ s: G.next.s, r: G.next.r, x: 0, y: 0 }), mx = nc.reduce((a, q) => a + q[0], 0) / nc.length, my = nc.reduce((a, q) => a + q[1], 0) / nc.length; nc.forEach(([x, y]) => cell(lx + (x - mx - .5) * s, b.y + 48 + (y - my - .5) * s, G.next.c, s - 1));
    text({ hit: '때리기', toss: '던지기', row: '방해 줄', fire: '불화살', pillar: '기둥' }[G.nextAtk], lx, b.y + 98, 14, INK); text(G.cd, lx, b.y + 122, 28, G.cd <= 3 ? '#b3401a' : INK); text('박자 뒤', lx, b.y + 144, 13, INK);
    // 오른쪽: 연속 계단
    const rx = b.x + L.bw + L.side / 2, top = b.y + 74, gh = Math.max(60, c * ROWS - 74 - 80), m = RULE.steps[2], bw = Math.min(22, L.side - 26), up = cl(1 - (t - vis.up) / .35);
    text('공격', rx, b.y + 10, 14, INK); text(G.mult + '배', rx, b.y + 36, Math.min(30, L.side * .5) * (1 + up * .4), G.level ? '#b3401a' : INK); text('연속 ' + G.streak, rx, b.y + 58, 13, INK);
    g.fillStyle = '#a3a5a3'; g.fillRect(rx - bw / 2 - 5, top, bw, gh); const v = cl(G.streak / m); g.fillStyle = HOT; g.fillRect(rx - bw / 2 - 5, top + gh * (1 - v), bw, gh * v);
    RULE.steps.forEach((q, i) => { const y = top + gh * (1 - q / m); g.fillStyle = INK; g.fillRect(rx - bw / 2 - 7, y, bw + 4, 2); text('×' + 2 ** (i + 1), rx + bw / 2 - 2, y + 9, 13, INK, 'left'); });
  }

  // ---------- 한 프레임 ----------
  function frame(ms) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (ms - last) / 1000 || 0), work = performance.now(); last = ms; if (!G) { g.setTransform(1, 0, 0, 1, 0, 0); return; }
    const t = now();
    if (mode === 'play') {
      gt += dt; const lag = Sound.lag;
      while (!G.over && kSound * T - gt < .15 + lag) { const d = kSound * T - gt - lag; if (kSound <= 0) Sound.play('rim', d); else Sound.beat(run.b, kSound, d, T); kSound++; }
      while (!G.over && (gt >= kNext * T || gt >= kEnd * T + RULE.lockAt * T)) {
        if (kEnd < kNext) { if (gt < kEnd * T + RULE.lockAt * T) break; G.beatEnd(); kEnd++; } else { G.beat(); kNext++; }
        handle(); drawHand();
      }
      if (G.over && t > endAt + (G.over === 'win' ? 1.5 : .7)) { mode = 'menu'; G.over === 'win' ? won() : lost(); }
    }
    const beatPos = gt / T, ph = ((beatPos % 1) + 1) % 1, near = Math.abs(beatPos - Math.round(beatPos)) * T <= W && gt > .5 * T && !G.acted;
    hand.classList.toggle('hot', near && mode === 'play');
    // 부드러운 움직임 값
    const ease1 = 1 - Math.pow(.0000005, dt); vis.px += (G.p.x - vis.px) * ease1; vis.py += (G.p.y - vis.py) * ease1;
    if (t > freeze) { vis.kv += (-vis.kx * 60 - vis.kv * 9) * dt; vis.kx += vis.kv * dt; }
    vis.q += cl(G.streak - vis.q, -dt * 12, 99); shakeA = Math.max(0, shakeA - dt * 2.6);
    fx = fx.filter(e => { if (t - e.t < e.d) return true; if (e.end) { const f = e.end; e.end = null; f(); } return false; });
    if (G.count !== goalN && !G.over) { goalN = G.count; goal = G.plan(); }
    guide(near);
    const ft = t < freeze ? vis.ft || t : t; vis.ft = ft;
    const k = calm ? 0 : shakeA * shakeA * 9 * tune.shake; g.setTransform(dpr, 0, 0, dpr, rand(-k, k) * dpr, rand(-k, k) * dpr);
    g.fillStyle = '#cfd0cd'; g.fillRect(-20, -20, L.w + 40, L.h + 40); drawBoard(t, ph, near); drawField(ft, ph);
    if (gt < .2 * T) { const n = Math.ceil(-beatPos + .001); if (n > 0 && n < 4) text(n, L.b.x + L.bw / 2, L.b.y + L.c * 8, L.c * 2.6, '#b3401a'); }
    if (t < hintT && hint) text(hint, L.hx, L.hy, Math.min(20, L.w / 19), INK);
    fps.push([dt, performance.now() - work]); if (fps.length > 120) fps.shift();
  }
  function guide(near) { // 첫 전투: 지금 눌러야 할 카드를 짚어 준다
    const teach = run.b === 0 && mode === 'play' && !G.over && goal, a = teach ? G.advise(goal) : null;
    [...hand.children].forEach((el, i) => { const w = !!a && a.slot === i; el.classList.toggle('want', w); el.classList.toggle('l', w && a.dir < 0); el.classList.toggle('r', w && a.dir > 0); });
    if (teach && now() > hintT) { if (G.stat.lines < 1 || G.count < 5) say(a ? (a.slot ? '링이 겹칠 때 돌리기!' : a.dir < 0 ? '링이 겹칠 때 ◀ 톡!' : '링이 겹칠 때 ▶ 톡!') : '자리 좋아! 내리기로 바로 놓기', .2); else say(G.streak < 3 ? '약한 카드를 박자마다 이어 쳐 봐' : '줄을 채우면 모인 병사가 돌격!', .2); }
  }

  // ---------- 전투 시작과 끝 ----------
  function setTempo() { T = 60 / (G.bpm * tune.speed); W = Math.min(G.cfg.win * (1 + .12 * Math.min(3, run.tries)) * tune.win * T, .29 * T); }
  function begin(b, hard) {
    run.b = b; run.hard = hard; run.seed = (Math.random() * 1e9) | 0; store.set('bk-run', run);
    G = new Game({ b, deck: run.deck, hp: run.hp, seed: run.seed, hard, tries: run.tries }); setTempo();
    gt = -3.4 * T; kNext = 1; kEnd = 1; kSound = -2; fx = []; handKey = ''; hand.innerHTML = ''; goalN = -1; endAt = 0; dropAt = 0;
    vis = { px: G.p.x, py: G.p.y, hp: G.ehpMax, kx: 0, kv: 0, q: 0, drum: -9, hurt: -9, swing: -9, white: -9, join: -9, up: -9, giant: G.giant, wind: 0, lastHit: 0 };
    G.take(); layout(); drawHand(); close(); mode = 'play'; say(b ? `${b + 1}전투 · ${G.cfg.place}` : '하늘에서 블록이 떨어진다!', 3);
  }
  function open(html) { ov.innerHTML = html; ov.className = 'on'; const f = ov.querySelector('.go'); if (f) f.focus({ preventScroll: true }); }
  function close() { ov.className = ''; ov.innerHTML = ''; }
  const on = (sel, fn) => ov.querySelectorAll(sel).forEach((el, i) => el.addEventListener('click', () => { Sound.start(); fn(i, el); }));
  const newRun = () => ({ b: 0, deck: startDeck(), hp: MAXHP, tries: 0, taps: 0, ok: 0, best: 0, maxHit: 0, falls: 0, sec: 0 });
  const B = (x, y, c, k = '') => `<rect class="${k}" x="${x}" y="${y}" width="13" height="13" fill="${c}" stroke="#f4f4f1"/>`, man = (x, c, k = '') => `<g class="${k}"><rect x="${x}" y="48" width="9" height="13" fill="${c}"/><rect x="${x + 1.5}" y="41" width="6" height="6" fill="#f4f4f1"/></g>`;
  function title() {
    const saved = store.get('bk-run'), can = saved && saved.b > 0 && saved.b < BATTLES.length; mode = 'menu';
    open(`<h1>북잡이와 하늘블록</h1><div class="how">
<div><svg viewBox="0 0 120 76"><g class="a-blk">${B(47, 31, '#cf5a48')}${B(60, 31, '#cf5a48')}</g><circle cx="60" cy="38" r="20" fill="none" stroke="#26282a" stroke-width="2"/><circle class="a-ring" cx="60" cy="38" r="20" fill="none" stroke="#ee6a2c" stroke-width="3.5"/><g class="a-tap"><path d="M84 54l6 18 5-7 8-1z" fill="#26282a"/></g></svg><p><b>링이 겹칠 때 톡</b>카드가 블록을 밀고 돌려</p></div>
<div><svg viewBox="0 0 120 76"><g class="a-line">${[0, 1, 2].map(i => B(6 + i * 13, 54, '#7b7e80')).join('')}</g><g class="a-fall">${B(45, 54, '#4a7fc4')}</g>${[52, 62, 72].map(x => man(x, '#4a7fc4', 'a-run')).join('')}<g class="a-big"><rect x="98" y="28" width="18" height="33" fill="#63686c"/><rect x="101" y="17" width="12" height="11" fill="#8e9396"/></g></svg><p><b>줄을 채우면 돌격</b>블록이 병사가 돼</p></div>
<div><svg viewBox="0 0 120 76">${man(10, '#8b8e90', 'a-1')}${[38, 49].map(x => man(x, '#8b8e90', 'a-2')).join('')}${[78, 88, 98, 108].map(x => man(x, '#ee6a2c', 'a-3')).join('')}<g font-family="Jua" font-size="17" text-anchor="middle" fill="#26282a"><text x="15" y="30">1</text><text x="48" y="30">2배</text><text x="96" y="30" font-size="23">4배!</text></g></svg><p><b>이어 치면 강해져</b>약한 카드일수록 좋아</p></div></div>
<div class="row"><button class="go">북 치러 가기</button>${can ? `<button class="alt" id="cont">${saved.b + 1}전투부터 잇기</button>` : ''}</div><p class="sub">2단계 시험판 · 회색 상자 · 10전투, 약 30분${matchMedia('(pointer:fine)').matches ? ' · 키보드: ← → 밀기, ↑ 돌리기, 스페이스 도움, ↓ 내리기' : ''}</p>`);
    on('.go', fresh); on('#cont', () => { run = saved; begin(run.b, run.hard); });
  }
  function pause() {
    if (mode !== 'play') return; mode = 'pause';
    open(`<h2>잠깐 쉬기</h2><div class="row"><button class="go">이어 하기</button></div><div class="row"><button class="alt" id="snd">소리 ${Sound.on ? '끄기' : '켜기'}</button><button class="alt" id="dv">조절판</button><button class="alt" id="home">처음으로</button></div><p class="sub">조절판은 만드는 동안만 있고 완성판에서는 빠져요.</p>`);
    on('.go', resume); on('#snd', (i, el) => { Sound.on = !Sound.on; el.textContent = '소리 ' + (Sound.on ? '끄기' : '켜기'); }); on('#dv', dev); on('#home', title);
  }
  function resume() { $('dev').className = ''; close(); gt = (kNext - 2.6) * T; kSound = kNext - 2; mode = 'play'; say('다시 박자를 들어 봐', 1.5); }
  const cardBtn = (c, x = '') => `<button class="pick${CARDS[c.id].weak ? '' : ' strong'}"><b>${CARDS[c.id].name}${stars(c.lv)}</b>${art(c.id)}<span>${tipOf(c)}</span>${x}</button>`;
  function tally() { run.best = Math.max(run.best, G.best); run.maxHit = Math.max(run.maxHit, G.stat.maxHit); run.sec += G.stat.beats * T; }
  function won() {
    tally(); Sound.play('win'); run.hp = Math.min(MAXHP, G.hp + 10); run.tries = 0;
    if (run.b === BATTLES.length - 1) return finish();
    let left = run.hard ? 2 : 1; const R = rng(run.seed + 7);
    const pick = () => { const o = offer(run.b, R); open(`<h2>${G.cfg.name} 물리쳤다!</h2><p>데려갈 카드 한 장${run.hard ? ` · 험한 길 상 ${left}장 남음` : ''}</p><div class="row">${o.map(c => cardBtn(c, CARDS[c.id].weak ? '' : '<span class="sub">틀리면 방해 줄</span>')).join('')}</div>`); on('.pick', i => { run.deck.push(o[i]); --left ? pick() : join(); }); };
    const join = () => { const p = pairs(run.deck).slice(0, 3); if (!p.length) return road(); open(`<h2>같은 카드 합치기</h2><p>두 장이 별 카드 한 장이 돼. 연속도 더 빨리 올라.</p><div class="row">${p.map(c => cardBtn({ id: c.id, lv: c.lv + 1 }, `<span class="sub">${CARDS[c.id].name}${stars(c.lv)} 2장 →</span>`)).join('')}</div><button class="alt">그냥 가기</button>`); on('.pick', i => { run.deck = merge(run.deck, p[i]); Sound.play('up'); road(); }); on('.alt', road); };
    const road = () => { const n = BATTLES[run.b + 1]; open(`<h2>어느 길로 갈까?</h2><p>${n.place}, ${n.name}${n.news ? '<br>' + n.news : ''}<br>새 악기: ${n.add}</p><div class="row"><button class="pick"><b>편한 길</b><span>카드 상 1장</span><span class="sub">보통 빠르기</span></button><button class="pick strong"><b>험한 길</b><span>카드 상 2장</span><span class="sub">빠른 북, 센 적</span></button></div>`); on('.pick', i => begin(run.b + 1, i === 1)); };
    pick();
  }
  function lost() {
    tally(); run.hp = MAXHP; run.tries++; run.falls++; store.set('bk-run', run);
    open(`<h2>${G.why === 'top' ? '블록이 하늘에 닿았다' : '북잡이가 쓰러졌다'}</h2><p>${G.why === 'top' ? '아래 줄의 빈칸부터 메워 봐.' : '방패병과 취사병을 써 봐.'} 적도 조금 지쳤어.</p><div class="row"><button class="go">다시 하기</button><button class="alt">처음으로</button></div>`); on('.go', () => begin(run.b, run.hard)); on('.alt', title);
  }
  function finish() {
    const acc = Math.round(run.ok / Math.max(1, run.taps) * 100), s = acc + Math.min(40, run.best * 2) - run.falls * 8, rank = s > 115 ? '으뜸' : s > 90 ? '버금' : '새내기'; store.set('bk-run', null); store.set('bk-clear', 1);
    open(`<h2>최강 장수를 이겼다!</h2><p>북잡이 등급</p><h1>${rank}</h1><div class="stats"><div><b>${acc}%</b>박자</div><div><b>${run.best}</b>최고 연속</div><div><b>${run.maxHit}</b>최고 한 방</div><div><b>${Math.round(run.sec / 60)}분</b>싸운 시간</div></div><p>다시 하면 첫 동료를 고를 수 있어.</p><button class="go">다른 카드로 다시</button>`); on('.go', fresh);
  }
  function fresh() { // 한 번 이긴 뒤에는 첫 동료를 골라 다른 조합으로 시작
    run = newRun(); if (!store.get('bk-clear')) return begin(0, false); const o = ['bow', 'runner', 'wood'].map(id => ({ id, lv: 1 }));
    open(`<h2>첫 동료 고르기</h2><div class="row">${o.map(c => cardBtn(c)).join('')}</div>`); on('.pick', i => { run.deck.push(o[i]); begin(0, false); });
  }

  // ---------- 조절판(개발용) ----------
  const SL = [['speed', '박자 빠르기', .6, 1.6, .05], ['win', '성공 범위', .5, 1.6, .05], ['shake', '화면 흔들림', 0, 2, .1], ['stop', '멈칫(프레임)', 0, 8, 1], ['lag', '탭 늦음 보정', -.1, .25, .01]];
  function dev() {
    const d = $('dev'); d.className = 'on'; const ms = fps.reduce((a, f) => a + f[0], 0) / fps.length, w = fps.map(f => f[1]).sort((a, b) => a - b)[fps.length * .95 | 0];
    d.innerHTML = `<b>조절판 · ${(1 / ms).toFixed(0)}프레임, 그리기 ${w.toFixed(1)}ms</b>` + SL.map(([k, n, a, b, s]) => `<label for="t-${k}">${n}<input id="t-${k}" type="range" min="${a}" max="${b}" step="${s}" value="${tune[k]}"><span>${tune[k]}</span></label>`).join('') + '<div style="display:flex;gap:6px"><button id="ab">처음 값과 비교</button><button id="sv">저장 1</button><button id="ld">불러오기 1</button></div><button id="cx">닫기</button>';
    const use = v => { Object.assign(tune, v); store.set('bk-tune', tune); const o = T; setTempo(); gt *= T / o; };
    SL.forEach(([k]) => $('t-' + k).addEventListener('input', e => { use({ [k]: +e.target.value }); e.target.nextElementSibling.textContent = tune[k]; }));
    let keep = null; $('ab').onclick = () => { if (keep) { use(keep); keep = null; } else { keep = Object.assign({}, tune); use(BASE); } const k2 = keep; SL.forEach(([k]) => { const i = $('t-' + k); i.value = tune[k]; i.nextElementSibling.textContent = tune[k]; }); $('ab').textContent = k2 ? '내 값으로' : '처음 값과 비교'; };
    $('sv').onclick = () => { store.set('bk-pre', tune); $('sv').textContent = '저장됨'; }; $('ld').onclick = () => { const p = store.get('bk-pre'); if (p) { use(p); dev(); } }; $('cx').onclick = () => d.className = '';
  }

  // 시험용 손잡이(봇이 화면을 직접 누를 때 쓴다)
  window.__game = { get G() { return G; }, get gt() { return gt; }, get T() { return T; }, get W() { return W; }, get mode() { return mode; }, get run() { return run; }, get fps() { return fps; }, useCard, drop, begin: (b, d) => { run = Object.assign(newRun(), d); begin(b, false); } };
  layout(); title(); requestAnimationFrame(frame);
})();
