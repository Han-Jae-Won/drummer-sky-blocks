/* 북잡이와 하늘블록 — 화면과 조작. 규칙은 core.js, 소리는 sound.js */
(function () {
  'use strict';
  const { ROWS, JUNK, MAXHP, RULE, CARDS, BATTLES, Game, rng, offer, pairs, merge, startDeck, judge } = Core;
  const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d'), hand = $('hand'), ov = $('ov');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

  // ---------- 조절판 숫자 ----------
  const BASE = { speed: 1, win: 1, shake: 1, stop: 3, lag: 0, bounce: 1 };
  const tune = Object.assign({}, BASE, window.__dev && store.get('bk-tune'));

  const HOT = '#ff8a3d', LOOK = Art.LOOK, UI = [['#1f5a4c', '#123a33'], ['#1d4a63', '#112c40'], ['#5a1f2b', '#33101a']];
  LOOK.e4b = Object.assign({}, LOOK.e4, { id: 0, c: '#d98a3a', hc: '#3a8a94' });
  const ATK = { hit: ['때리기', '방패병으로 막아'], toss: ['던지기', '방패 1개가 블록 1개를 막아'], row: ['방해 줄', '빈칸 하나만 메우면 사라져'], fire: ['불화살', '깃발병으로 다시 칠해'], pillar: ['기둥', '옆 칸을 채워 낮게 만들어'] };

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
  const art = (id, flip) => `<svg viewBox="0 0 48 48" aria-hidden="true"${flip ? ' style="transform:scaleX(-1)"' : ''}>${PIC[id].replace('FLAG', G ? Art.COL[G.weakColor] : '#d8432f')}</svg>`;
  const stars = n => n > 1 ? '★'.repeat(n - 1) : '';
  const tipOf = c => { const k = CARDS[c.id]; return k.tip; };

  // ---------- 상태 ----------
  let G = null, run = null, mode = 'menu', gt = 0, T = 1, W = 1, kNext = 0, kEnd = 1, kSound = -2, last = 0, L = {}, dpr = 1;
  let titleOn = true, fx = [], vis = {}, freeze = 0, shakeA = 0, hint = '', hintT = 0, goal = null, goalN = -1, endAt = 0, fps = [], err = null;
  const now = () => performance.now() / 1000;
  const rand = (a, b) => a + Math.random() * (b - a), ease = t => 1 - (1 - t) * (1 - t), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // ---------- 배치 ----------
  function layout() {
    const w = innerWidth, h = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const bw = G ? G.W : 6, port = w < h * 1.05; let c, f, b, H, side;
    if (port) {
      const fh = Math.round(cl(h * .27, 140, 280)), hh = Math.round(cl(h * .17, 92, 150)), hintH = 30;
      c = Math.floor(Math.min((h - fh - hh - hintH - 26) / ROWS, (w - 116) / bw)); f = { x: 0, y: 0, w, h: fh };
      b = { x: Math.round((w - c * bw) / 2), y: fh + hintH + Math.max(0, (h - fh - hh - hintH - 26 - c * ROWS) / 2 | 0) };
      const hw = Math.min(w - 20, 560); H = { x: (w - hw) / 2, y: h - hh - 12, w: hw, h: hh }; side = (w - c * bw) / 2;
    } else {
      c = Math.floor(Math.min((h - 24) / ROWS, w * .36 / bw)); side = cl(w * .085, 64, 110); b = { x: Math.round(side), y: Math.round((h - c * ROWS) / 2) };
      const rx = Math.round(side * 2 + c * bw), rw = w - rx, hh = Math.round(cl(h * .27, 104, 210)); f = { x: rx, y: 0, w: rw, h: h - hh - 62 };
      const hw = Math.min(rw - 20, 640); H = { x: rx + (rw - hw) / 2, y: h - hh - 14, w: hw, h: hh };
    }
    L = { w, h, port, c, f, b, H, side, bw: c * bw, hx: port ? w / 2 : f.x + f.w / 2, hy: port ? f.h + 15 : f.h + 24, u: Math.min((f.h - 40) / 4.7, f.w / 10.5) }; sprites = {}; Art.clear();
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
      el.className = 'card s' + i + (k.weak ? '' : ' strong') + (same ? '' : ' pop'); el.dataset.i = i;
      const man = `<img src="${Art.portrait(c.id)}" alt="">`, pic = i ? man + art(c.id) : art(c.id) + man + art(c.id, 1);
      el.innerHTML = `<div class="top j">${k.name}${stars(c.lv)}<em>${k.weak ? '+' + (c.lv + (c.id === 'runner' ? 1 : 0)) : c.id === 'zhao' ? '' : '0'}</em></div><div class="pic">${pic}</div><div class="tip">${k.weak ? tipOf(c) : tipOf(c) + ' <span class="sub">위험!</span>'}</div>` +
        (i ? `<button class="tap" data-d="0" aria-label="${k.name}: ${k.tip}"></button>` : `<button class="tap l" data-d="-1" aria-label="${k.name} 왼쪽"></button><button class="tap r" data-d="1" aria-label="${k.name} 오른쪽"></button>`);
    });
  }
  function tapCard(e) { const b = e.target.closest('.tap'); if (!b) return; e.preventDefault(); useCard(+e.currentTarget.dataset.i, +b.dataset.d, e.timeStamp); }
  function useCard(i, dir, ts) {
    if (mode !== 'play' || G.over) return;
    const t = gt + Math.max(-.05, Math.min(.05, (ts - last) / 1000)) - tune.lag, off = t - Math.round(t / T) * T, grade = judge(Math.abs(off), W);
    if (Math.round(t / T) < Math.max(1, kNext - 1)) return;   // 예비 박에는 치지 않는다
    const el = hand.children[i];
    const id0 = G.hand[i].id; if (!G.play(i, dir, grade)) return;
    vis.drum = now(); if (!CARDS[id0].weak) vis.heroId = id0; vis.grade = { s: grade === 'perfect' ? '딱!' : grade === 'good' ? '좋아!' : off < 0 ? '빨라!' : '늦어!', ok: grade !== 'miss', t: now() };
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
        if (e.ok) { Sound.play('good', 0, G.streak); Sound.play('card', .02, e.id); if (e.weak) { vis.join = now(); vis.types.push(e.id); if (vis.types.length > 12) vis.types.shift(); if (e.up) { Sound.play('up', .05); vis.up = now(); say(`병사가 모였다! 공격 ${G.mult}배`); } } }
        else { Sound.play('miss'); if (!e.weak) say('장수를 헛디뎠다! 방해 줄이 생겼어'); }
        run.taps++; if (e.ok) run.ok++; break;
      case 'spawn': vis.py = G.p.y - .9; vis.px = G.p.x; break;
      case 'lock': if (now() - (vis.slam || 0) > .05) Sound.play('lock'); e.cells.forEach(([x, y]) => fx.push({ k: 'pop', x, y, t: now(), d: .18 })); break;
      case 'slam': vis.slam = now(); Sound.play('slam'); break;
      case 'charge': charge(e); break;
      case 'giantOut': vis.giantGo = vis.lastHit; break;
      case 'arrow': fx.push({ k: 'arrow', t: now(), d: .28 }); Sound.play('arrow'); break;
      case 'poke': { const d = e.d, hp = e.hp; if (!d) { num('막혔다', enemyX() - .8, 2.6, .7); break; } fx.push({ k: 'later', t: now(), d: .28, end() { vis.hp = hp; vis.kv += 1.2; num('-' + d, enemyX(), enemySize(), .7); } }); break; }
      case 'heal': if (e.n) { num('+' + e.n, 1.1, 2.3, .8, '#a8f0b0'); Sound.play('heal'); } break;
      case 'windup': vis.wind = e.cd; if (e.cd === 3) Sound.play('warn'); break;
      case 'struck': struck(e); break;
      case 'junk': shakeA = .6; vis.hurt = now(); break;
      case 'toss': Sound.play('toss'); e.ys.forEach((y, i) => fx.push({ k: 'throw', x: e.x, y, t: now(), d: .34 + i * .06, end() { fx.push({ k: 'pop', x: e.x, y, t: now(), d: .2 }); Sound.play('lock'); } })); break;
      case 'burn': e.cells.forEach(([x, y]) => fx.push({ k: 'burn', x, y, t: now(), d: .5 })); Sound.play('fire'); if (e.cells.length) say('불화살! 약점 색이 타 버렸다'); break;
      case 'flow': vis.flow = now(); Sound.play('splash'); break;
      case 'saved': shakeA = .9; say('병사들이 천장을 받쳤다! 체력 -2', 3); Sound.play('block'); for (let y = 6; y < ROWS; y++) fx.push({ k: 'flash', y, t: now(), d: .4 }); break;
      case 'tired': if (e.n < .3) say('적이 지쳤다! 더 크게 밀린다', 3); vis.tired = 1; break;
      case 'crack': vis.crack = now(); shakeA = .8; Sound.play('crack'); say('방패가 깨졌다! 지금 돌격', 3); for (let i = 0; i < 14; i++) fx.push({ k: 'dust', t: now(), d: rand(.4, .8), x: enemyX() - 1.3, y: rand(.5, 3), vx: rand(-4, 2), vy: rand(1, 6), s: rand(.08, .2), c: i % 2 ? '#f7d774' : '#e0982a' }); break;
      case 'tempo': { const o = T; setTempo(); gt *= T / o; say('장수가 화났다! 북이 빨라진다', 3); Sound.play('roar', .3); break; }
      case 'win': endAt = Math.max(now(), vis.lastHit || 0) + .05; break;
      case 'lose': endAt = now() + .5; Sound.play('lose'); break;
    }
  }
  function charge(e) { // 채운 줄의 칸이 날아가 병사가 되고, 다음 북소리에 적을 들이받는다
    const t0 = now(), th = nextHit(), n = e.cells.length, q = Math.min(8, vis.q | 0); vis.lastHit = th; vis.q = e.hero ? vis.q : 0;
    e.rows.forEach(y => fx.push({ k: 'flash', y, t: t0, d: .25 }));
    const units = e.cells.map((c, i) => ({ c: c.c, id: ['', 'r', 'b', 'y', 'spear'][c.c], from: cellXY(c.x, c.y), x: 2.8 + (i % 7) * .36 + (i / 7 | 0) * .17, j: Math.random() }));
    for (let i = 0; i < q; i++) units.push({ c: 0, id: vis.types[vis.types.length - q + i] || 'spear', x: qx(i), j: Math.random() }); if (!e.hero) vis.types = [];
    fx.push({ k: 'squad', t: t0, th, d: th - t0 + .55, units, mult: e.mult, hero: e.hero && vis.heroId }); Sound.play('line', 0, e.rows.length); Sound.play('shout', (th - t0) * .35, cl(e.mult / 6));
    for (let i = 1; i < 5; i++) Sound.play('step', (th - t0) * (.45 + i * .11)); // 발소리는 달린 거리에 맞춘다
    fx.push({ k: 'later', t: t0, d: th - t0, end() {
      const big = cl(.5 + e.mult * .1 + n * .02, .5, 1.3); freeze = now() + tune.stop / 60; shakeA = big; vis.kv += 5 + big * 4; vis.white = now();
      Sound.play('hit', 0, big); if (!e.giant && !e.d) { num('방패에 막혔다', enemyX() - .8, 3, .9); say('약한 카드 5연속이면 방패가 깨져!', 3); } else if (!e.giant) { vis.hp = e.hp; fx.push({ k: 'num', s: (e.mult > 1 ? e.mult + '배! ' : '') + e.d, x: enemyX() - 1.1, y: Math.max(1.6, enemySize() * .62), size: 1 + e.mult * .09 + big * .25, c: e.mult > 3 ? '#ffd15c' : '#fff3dc', t: now(), d: 1.35 }); if (e.mult > 1) fx.push({ k: 'rays', x: enemyX() - .6, y: 1.3, n: e.mult, t: now(), d: .22 + e.mult * .03 }); }
      fx.push({ k: 'burst', x: enemyX() - .7, y: 1.1, s: .8 + big * .7, t: now(), d: .28 });
      for (let i = 0; i < 12; i++) fx.push({ k: 'dust', t: now(), d: rand(.3, .6), x: enemyX() - .6, y: rand(.2, 1.6), vx: rand(-3, 2), vy: rand(1, 5), s: rand(.1, .24) });
      if (e.giant) say('최강 장수가 밀려났다! 진짜 싸움 시작', 3); else if (e.mult > 1 && e.d) say(`${e.mult}배 돌격! ${e.d}만큼 밀어냈다`);
    } });
  }
  function struck(e) { vis.swing = now(); vis.wind = 0; if (e.d) { shakeA = .7; vis.hurt = now(); num('-' + e.d, 1, 2.3, 1, '#ffb08a'); Sound.play('hurt'); } else { num('막았다', 1.2, 2.3, .8); Sound.play('block'); } }
  function num(s, x, y, size, c) { fx.push({ k: 'num', s, x, y, size, c: c || '#fff3dc', t: now(), d: .9 }); }

  // ---------- 그리기 ----------
  const text = (s, x, y, size, c, al = 'center', edge) => { g.font = `${size}px Jua,"Noto Sans KR",sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; if (edge) { g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * .2); g.strokeStyle = edge; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); };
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
    const u = L.u, y = ground(), sw = t - vis.swing - off * .08, wind = vis.wind ? (4 - vis.wind) / 3 : 0, white = t - vis.white < .07, S = s * u / 1.6, lunge = sw >= 0 && sw < .4 ? Math.sin(cl(sw / .4) * Math.PI) * 1.9 : 0, bow = look.wp === 'bow', tr = vis.wind === 1 ? Math.sin(t * 50) * .04 : 0;
    const swing = sw >= 0 && sw < .3, k = swing ? cl(sw / .1) : 0, hurt = vis.kx > .12 || over; shadow(x - lunge + .05, .32 * s, 0);
    const pose = { t: t + off, st: stE[id] || (stE[id] = { t: 0 }), br: Math.sin(t * 1.5 + off) * 1.4, blink: blink(id, t), look: Math.sin(t * .5 + off), head: -vis.kx * .25, lean: cl(-vis.kx * .35, -.45, .1) - wind * .1 + (swing ? .28 : 0), face: hurt ? 'hurt' : vis.wind || swing ? 'yell' : 'ok', run: away ? t * 15 : null, v: away ? -2 : lunge * 2 - vis.kv * .1,
      a: bow ? .15 : swing ? -1.9 + k * 2.3 : .55 - wind * 2.5 + tr, w: bow ? -.12 : swing ? -2.2 + k * 2.3 : -1.05 - wind * 1.1 + tr, b: bow ? .1 : swing ? .1 : .7 - wind * .9, w2: -.9 - wind * .5, draw: bow ? (swing ? 0 : .25 + wind * .9) : 0, fire: G.nextAtk === 'fire', sun: -sunSide() * (away ? -1 : 1), sunc: SC().sun && SC().sun[2], bounce: tune.bounce ? SC().path : null };
    g.save(); if (white) g.filter = 'brightness(3) saturate(.2)'; const X = fieldX(x - lunge);
    if (over) { g.translate(X, y); g.rotate(ease(cl(over * 1.7)) * 1.35); g.globalAlpha = cl(3.2 - over * 1.8); g.translate(-X, -y); } figAt(X, y, S, !away, look, pose); g.restore();
    return [X, y - S * 1.75];
  }
  function bar(x, y, w, h, v, m, c, left) { pill(x - 3, y - 3, w + 6, h + 6, '#2b1512'); pill(x, y, w, h, '#6b4a3c'); const f = w * cl(v / m); if (f > 2) { const X = left ? x : x + w - f; pill(X, y, f, h, c); if (f > h) pill(X + h * .3, y + 2, f - h * .6, h * .28, 'rgba(255,255,255,.3)'); } }
  function burst(x, y, r, n, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + .3, q = i % 2 ? r * .45 : r * (.85 + .3 * Math.sin(i * 7)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }

  let bgC = null, bgK = '', pageC = null, pageK = '';
  function drawField(t, ph) {
    const f = L.f, u = L.u, gy = ground(), x = enemyX(), over = G.over === 'win' && endAt && t > endAt ? t - endAt : 0, k = [G.b, f.w, f.h, dpr].join();
    if (k !== bgK) { bgK = k; bgC = Art.scene(G.b, f.w, f.h, gy - f.y, u, dpr); }
    g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip();
    const zoom = over && !calm ? 1 + .28 * Math.sin(cl(over / 1.5) * Math.PI) : 1; if (zoom > 1) { g.translate(fieldX(x), gy); g.scale(zoom, zoom); g.translate(-fieldX(x), -gy); } // 마지막 한 방은 가까이
    g.drawImage(bgC, f.x, f.y, f.w, f.h);
    Art.river(g, G.b, f.x, gy, f.w, t, u, G.flowDir || 1);
    const look = LOOK['e' + G.b]; let hd = null;
    if (vis.giant && vis.giantGo && t > vis.giantGo) { const d = t - vis.giantGo; enemy(t, x + Math.max(0, d - .5) * 5, 4.1, 0, d > .5, LOOK.e9); if (d > 1.3) { vis.giant = false; vis.giantGo = 0; vis.enter = t; } }
    else if (vis.giant) hd = enemy(t, x, 4.1, 0, 0, LOOK.e9);
    else { const en = vis.enter ? (1 - ease(cl((t - vis.enter) / .6))) * 4 : 0; if (G.b === 4) enemy(t, x + en + .75, enemySize() * .96, over ? Math.max(.01, over - .15) : 0, 0, LOOK.e4b, 1.3, 'e2'); hd = enemy(t, x + en - (G.b === 4 ? .35 : 0), enemySize(), over, 0, look); }
    const ca = vis.crack ? (t - vis.crack) / .35 : 9; if (G.armor || ca < 1) shieldArt(x - 1.75, t, ca);
    const q = Math.min(8, vis.q), n = Math.ceil(q), types = vis.types.slice(-n); for (let i = n - 1; i >= 0; i--) { const join = i === n - 1 ? cl((t - vis.join) / .2) : 1, hop = Math.abs(Math.sin(ph * Math.PI + i * .25)) * .1, yy = hop + Math.sin(join * Math.PI) * .7, X = qx(i) - (1 - join) * .9; shadow(X, .28, yy); soldier(types[i] || 'spear', X, yy + (i < 4 ? .12 : 0), -1, i < 4 ? .94 : 1, Math.sin(ph * Math.PI * 2 + i) * .03); }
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
    const bw = Math.min(f.w * .36, 280), y = f.y + 13; bar(f.x + 13, y, bw, 14, G.hp, MAXHP, G.hp < 7 ? '#ef5a3c' : '#54b06a', 1); bar(f.x + f.w - 13 - bw, y, bw, 14, vis.hp, G.ehpMax, '#d8432f', 0);
    const plate = (s, right) => { g.font = '17px Jua,"Noto Sans KR",sans-serif'; const w = g.measureText(s).width + (right && !vis.giant ? 78 : 18); pill(right ? f.x + f.w - 5 - w : f.x + 5, y + 18, w, 22, 'rgba(43,21,18,.72)'); }; plate(`북잡이 ${G.hp}` + (G.guard ? `  방패 ${G.guard}` : '')); plate(vis.giant ? '최강 장수' : `${G.cfg.name} ${Math.ceil(vis.hp)}`, 1);
    text(`북잡이 ${G.hp}` + (G.guard ? `  방패 ${G.guard}` : ''), f.x + 12, y + 28, 17, '#fff3dc', 'left', '#2b1512');
    const nm = vis.giant ? '최강 장수' : `${G.cfg.name} ${Math.ceil(vis.hp)}`; text(nm, f.x + f.w - 12, y + 28, 17, '#fff3dc', 'right', '#2b1512');
    if (!vis.giant) { const s = 18, wx = f.x + f.w - 20 - s - g.measureText(nm).width; cell(wx, y + 19, G.weakColor, s); text('약점', wx - 5, y + 28, 15, '#fff3dc', 'right', '#2b1512'); }
    for (const e of fx) if (e.k === 'num') { const a = (t - e.t) / e.d, s = Math.max(20, u * .66) * e.size * (1 + .5 * cl(1 - a * 8)); g.globalAlpha = cl(2.4 - a * 2.4); g.font = `${s}px Jua,sans-serif`; const half = g.measureText(e.s).width / 2 + 6; text(e.s, cl(fieldX(e.x), f.x + half, f.x + f.w - half), Math.max(f.y + 66, gy - e.y * u) - ease(cl(a * 2)) * u * .5, s, e.c, 'center', '#2b1512'); g.globalAlpha = 1; }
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
    const { c, b } = L, W0 = G.W, CR = '#fff3dc'; page();
    if (G.grid[3].some(Boolean)) { const q = g.createLinearGradient(0, b.y, 0, b.y + c * 3); q.addColorStop(0, `rgba(255,80,40,${.5 + .3 * Math.sin(t * 7)})`); q.addColorStop(1, 'rgba(255,80,40,0)'); g.fillStyle = q; g.fillRect(b.x, b.y, L.bw, c * 3); }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < W0; x++) if (G.grid[y][x]) cell(b.x + x * c, b.y + y * c, G.grid[y][x], c);
    if (G.cfg.flow) { const soon = G.cfg.flow - G.stat.beats % G.cfg.flow === 1, d = G.flowDir; g.strokeStyle = soon ? '#8fe0f2' : 'rgba(120,200,225,.4)'; g.lineWidth = soon ? 6 : 4; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const yy = b.y + c * (2.5 + i * 3.2), xx = b.x + L.bw / 2 + d * (((t * .6 + i * .33) % 1) - .5) * L.bw * .5; for (let j = 0; j < 2; j++) { g.beginPath(); g.moveTo(xx - d * c * (.35 + j * .35), yy - c * .3); g.lineTo(xx + d * c * (.1 - j * .35), yy); g.lineTo(xx - d * c * (.35 + j * .35), yy + c * .3); g.stroke(); } } g.lineCap = 'butt'; }
    for (const e of fx) { const a = (t - e.t) / e.d; if (e.k === 'burn') Art.flame(g, b.x + (e.x + .5) * c, b.y + (e.y + .6) * c, c * .45 * (1 - a * .6)); else if (e.k === 'flash') { g.fillStyle = `rgba(255,243,200,${1 - a})`; g.fillRect(b.x - a * 20, b.y + (e.y + a * .3) * c, L.bw + a * 40, c * (1 - a * .6)); } else if (e.k === 'pop') { g.strokeStyle = `rgba(255,243,220,${1 - a})`; g.lineWidth = 3; const m = a * c * .25; g.strokeRect(b.x + e.x * c - m, b.y + e.y * c - m, c + m * 2, c + m * 2); } }
    if (!G.over) {
      const p = G.p, gh = G.ghost(); g.lineWidth = 2.5; g.strokeStyle = Art.mix(Art.COL[p.c], '#ffffff', .25); g.fillStyle = Art.COL[p.c] + '33'; G.cells(gh).forEach(([x, y]) => { if (y >= 0) { g.beginPath(); g.roundRect(b.x + x * c + 2.5, b.y + y * c + 2.5, c - 5, c - 5, 4); g.fill(); g.stroke(); } });
      if (goal && run.b === 0) { g.strokeStyle = CR; g.setLineDash([5, 4]); G.cells(goal.q).forEach(([x, y]) => g.strokeRect(b.x + x * c + 1.5, b.y + y * c + 1.5, c - 3, c - 3)); g.setLineDash([]); }
      let sx = 0, sy = 0; const cs = G.cells(p); cs.forEach(([x, y]) => { const px = b.x + (x - p.x + vis.px) * c, py = b.y + (y - p.y + vis.py) * c; sx += px + c / 2; sy += py + c / 2; if (y - p.y + vis.py > -.9) cell(px, py, p.c, c); });
      const x = sx / cs.length, y = sy / cs.length, r = c * 1.75, left = 1 - ph, exact = near && Math.min(ph, 1 - ph) * T < .055; g.save(); g.beginPath(); g.rect(b.x - 3, b.y - 3, L.bw + 6, c * ROWS + 6); g.clip(); if (exact) { g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.lineWidth = near ? 4 : 2.5; g.strokeStyle = near ? HOT : 'rgba(255,243,220,.55)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); // 박자 링
      if (gt > -T * 3) { const q = r * (1 + left * 1.1); g.globalAlpha = near ? 1 : .3 + .6 * ph; g.lineWidth = near ? 9 : 6; g.strokeStyle = '#2b1512'; g.beginPath(); g.arc(x, y, q, 0, 7); g.stroke(); g.lineWidth = near ? 6 : 3.5; g.strokeStyle = exact ? '#ffffff' : near ? HOT : CR; g.stroke(); g.globalAlpha = 1; } g.restore();
      const gr = vis.grade, ga = gr ? (t - gr.t) / .5 : 1; if (ga < 1) { const s = Math.max(26, c) * (1 + .4 * cl(1 - ga * 7)); g.globalAlpha = 1 - ga * ga; if (gr.ok) { g.strokeStyle = CR; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * .785 + .4, q = r * (.9 + ga * .6); g.beginPath(); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a) * (q + c * .35 * (1 - ga)), y + Math.sin(a) * (q + c * .35 * (1 - ga))); g.stroke(); } } text(gr.s, cl(x, b.x + s, b.x + L.bw - s), Math.max(b.y + s * .6, y - r - ga * 14), s, gr.ok ? '#ffd15c' : '#c9bfc4', 'center', '#2b1512'); g.globalAlpha = 1; }
    }
    const z = cl(L.side / 62, 1, 1.45), lx = b.x - L.side / 2 - 2, s = Math.min(16 * z, L.side / 4.2); text('다음', lx, b.y + 10, 16 * z, CR); const nc = G.cells({ s: G.next.s, r: G.next.r, x: 0, y: 0 }), mx = nc.reduce((a, q) => a + q[0], 0) / nc.length, my = nc.reduce((a, q) => a + q[1], 0) / nc.length; nc.forEach(([x, y]) => cell(lx + (x - mx - .5) * s, b.y + 20 + 28 * z + (y - my - .5) * s, G.next.c, s));
    const ay = b.y + 36 + 62 * z, dm = G.nextAtk === 'hit' ? G.dmg : 1, soon = G.cd <= 3, sw = L.side - 10; g.fillStyle = soon ? '#a8281a' : 'rgba(0,0,0,.28)'; g.beginPath(); g.roundRect(lx - sw / 2, ay - 14 * z, sw, 96 * z, 10); g.fill(); text('적 공격', lx, ay, 14 * z, CR); text(G.cd, lx, ay + 25 * z, 30 * z, soon ? '#ffd15c' : CR); text('박자 뒤', lx, ay + 47 * z, 13 * z, CR); text(ATK[G.nextAtk][0], lx, ay + 64 * z, 13 * z, '#ffd15c'); text('피해 ' + Math.max(0, dm - G.guard), lx, ay + 78 * z - 1, 12.5 * z, CR);
    const rx = b.x + L.bw + L.side / 2 + 2, top = b.y + 26 + 52 * z, ghh = Math.max(60, c * ROWS - 26 - 52 * z - 80), m = RULE.steps[2], bw = Math.min(22, L.side - 28), up = cl(1 - (t - vis.up) / .35);
    text('공격', rx, b.y + 10, 15 * z, CR); text(G.mult + '배', rx, b.y + 12 + 25 * z, Math.min(30 * z, L.side * .5) * (1 + up * .3), G.level ? '#ffd15c' : CR, 'center', '#2b1512'); text('연속 ' + G.streak, rx, b.y + 14 + 46 * z, 14 * z, CR);
    const X = rx - bw / 2 - 6, v = cl(G.streak / m); pill(X - 3, top - 3, bw + 6, ghh + 6, '#2b1512'); g.fillStyle = '#6b4a3c'; g.beginPath(); g.roundRect(X, top, bw, ghh, bw / 2); g.fill(); const q = g.createLinearGradient(0, top, 0, top + ghh); q.addColorStop(0, '#ffd15c'); q.addColorStop(1, '#d8432f'); g.fillStyle = q; if (v > 0) { g.beginPath(); g.roundRect(X, top + ghh * (1 - v), bw, ghh * v, [Math.max(0, bw / 2 - ghh * (1 - v)), Math.max(0, bw / 2 - ghh * (1 - v)), bw / 2, bw / 2]); g.fill(); }
    RULE.steps.forEach((n, i) => { const y = top + ghh * (1 - n / m), yy = i === 2 ? y + 10 : y; if (i < 2) { g.fillStyle = '#2b1512'; g.fillRect(X, y - 1, bw, 2); } text('×' + 2 ** (i + 1), X + bw + 5, yy, 14, G.streak >= n ? '#ffd15c' : CR, 'left'); });
  }
  let face = null; function drawHint(t) {
    if (t > hintT || !hint) return; const s = Math.min(18, L.w / 21), a = cl((hintT - t) * 12); g.globalAlpha = a; g.font = `${s}px Jua,"Noto Sans KR",sans-serif`; const w = g.measureText(hint).width + 48, x = L.hx - w / 2, y = L.hy - 14; pill(x - 2, y - 2, w + 4, 32, '#2b1512'); pill(x, y, w, 28, '#fff3dc'); if (!face) { face = new Image(); face.src = Art.portrait('drum', { w: 120, h: 120, s: 132, x: .5, p: { face: 'joy', a: 1.4, b: 1.4 } }); } if (face.complete && face.naturalWidth) { g.save(); g.beginPath(); g.arc(x + 15, y + 14, 14, 0, 7); g.clip(); g.fillStyle = '#8cc4b0'; g.fillRect(x, y, 30, 28); g.drawImage(face, 22, 8, 80, 62, x - 3, y, 36, 28); g.restore(); } text(hint, x + 34, y + 15, s, '#2b1512', 'left'); g.globalAlpha = 1;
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
        if (kEnd < kNext) { if (gt < kEnd * T + RULE.lockAt * T) break; G.beatEnd(); kEnd++; } else { G.beat(); kNext++; }
        handle(); drawHand();
      }
      if (G.over && t > endAt + (G.over === 'win' ? 1.5 : .7)) { mode = 'menu'; Sound.place(null); G.over === 'win' ? won() : lost(); }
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
    const k = calm ? 0 : shakeA * shakeA * 9 * tune.shake; g.setTransform(dpr, 0, 0, dpr, Math.round(rand(-k, k) * dpr), Math.round(rand(-k, k) * dpr));
    g.clearRect(-20, -20, L.w + 40, L.h + 40); drawBoard(t, ph, near); drawField(ft, ph);
    if (gt < .2 * T) { const n = Math.ceil(-beatPos + .001); if (n > 0 && n < 4) text(n, L.b.x + L.bw / 2, L.b.y + L.c * 8, L.c * 2.8, '#ffd15c', 'center', '#2b1512'); }
    drawHint(t);
    fps.push([dt, performance.now() - work]); if (fps.length > 120) fps.shift();
  }
  const seen = store.get('bk-seen') || {}; let tipsOn = store.get('bk-tips') !== 0, tipSlot = -1, tipUntil = 0, coolTip = {};
  const LONG = { horse: '기병은 벽까지 한 번에 달려!', bow: '궁수는 돌리면서 화살도 쏴', flag: '깃발병: 블록을 적 약점 색으로!', cook: '취사병: 밥 먹고 체력 회복', runner: '전령: 카드 3장을 새로 뽑아', wood: '목수: 바로 굳히고 빈칸 메우기', zhang: '장비: 아래 두 줄! 틀리면 방해 줄', guan: '관우: 꽉 찬 두 줄을 크게!', zhao: '조운: 두 줄 부수고 연속도 지켜', huang: '황충: 두 줄 부수고 적을 늦춰' };
  function coach() { // 처음 보는 것은 한 번만, 위급한 일은 가끔 알려 준다
    const t = now(); if (!tipsOn || t < hintT || gt < T) return; const tip = (key, s, slot, once, gap = 9) => { if (once ? seen[key] : t < (coolTip[key] || 0)) return false; if (once) { seen[key] = 1; store.set('bk-seen', seen); } coolTip[key] = t + gap; say(s, 2.6); tipSlot = slot; tipUntil = t + 2.6; return true; };
    const h = G.hand.map(c => c.id), hero = !CARDS[h[2]].weak, high = G.grid[4].some(Boolean);
    if (G.hp <= 7 && h[2] === 'cook' && tip('hp', '체력이 낮아! 취사병을 쳐', 2)) return;
    if (G.cd <= 4 && G.guard < G.dmg && h[1] === 'shield' && tip('guard', '곧 공격이 와! 방패병으로 막자', 1)) return;
    if (high && tip('high', hero ? '천장이 가까워! 장수로 부수자' : '천장이 가까워! 아래 빈칸부터', hero ? 2 : -1)) return;
    if (G.armor && tip('armor', '약한 카드 5번 이으면 방패가 깨져', -1, 0, 14)) return;
    if (G.cfg.flow && tip('flow', '물살 화살표 쪽으로 블록이 밀려', -1, 1)) return;
    if (G.cd <= 7 && G.nextAtk !== 'hit' && tip('a-' + G.nextAtk, ATK[G.nextAtk][0] + '! ' + ATK[G.nextAtk][1], -1, 1)) return;
    for (const i of [2, 1, 0]) if (LONG[h[i]] && tip('c-' + h[i], LONG[h[i]], i, 1)) return;
    if (G.level === 3 && tip('full', '8배! 이제 줄을 채워 돌격!', -1, 0, 12)) return;
  }
  function guide(near) { // 첫 전투: 지금 눌러야 할 카드를 짚어 준다
    const teach = run.b === 0 && mode === 'play' && !G.over && goal, early = teach && (G.stat.lines < 1 || G.count < 5), a = teach ? G.advise(goal) : null, hot = now() < tipUntil ? tipSlot : -1;
    [...hand.children].forEach((el, i) => { const w = !!a && a.slot === i; el.classList.toggle('want', w || hot === i); el.classList.toggle('l', w && a.dir < 0); el.classList.toggle('r', w && a.dir > 0); }); hand.classList.toggle('pickone', !!a || hot >= 0 || (early && !a)); $('bDrop').classList.toggle('want', !!early && !a);
    if (early && now() > hintT - .1) say(a ? (a.slot ? '링이 겹칠 때 돌리기!' : a.dir < 0 ? '링이 겹칠 때 ◀ 톡!' : '링이 겹칠 때 ▶ 톡!') : '자리 좋아! 내리기로 바로 놓기', .25); else if (!early && mode === 'play' && !G.over) coach();
  }

  // ---------- 전투 시작과 끝 ----------
  function setTempo() { T = 60 / (G.bpm * tune.speed); W = Math.min(G.cfg.win * (1 + .12 * Math.min(3, run.tries)) * tune.win * T, .29 * T); }
  function begin(b, hard) {
    run.b = b; run.hard = hard; run.seed = (Math.random() * 1e9) | 0; store.set('bk-run', run);
    titleOn = false; G = new Game({ b, deck: run.deck, hp: run.hp, seed: run.seed, hard, tries: run.tries, falls: run.falls }); G.b = b; bgK = pageK = ''; setTempo();
    gt = -3.4 * T; kNext = 1; kEnd = 1; kSound = -2; fx = []; handKey = ''; hand.innerHTML = ''; goalN = -1; endAt = 0; dropAt = 0;
    vis = { px: G.p.x, py: G.p.y, hp: G.ehpMax, kx: 0, kv: 0, q: 0, drum: -9, hurt: -9, swing: -9, white: -9, join: -9, up: -9, types: [], giant: G.giant, wind: 0, lastHit: 0 };
    G.take(); layout(); drawHand(); close(); mode = 'play'; Sound.place(b); say(b ? `${b + 1}전투 · ${G.cfg.place}` : '하늘에서 블록이 떨어진다!', 3);
  }
  function open(html, c = '') { ov.innerHTML = html; ov.className = 'on ' + c; const f = ov.querySelector('.go'); if (f) f.focus({ preventScroll: true }); }
  function close() { ov.className = ''; ov.innerHTML = ''; }
  function soundTest(el) { // 눌러서 소리를 확인: 막혔으면 막혔다고 알려 준다
    Sound.start(); if (!(Sound.music > .05)) Sound.music = .8; if (!(Sound.fx > .05)) Sound.fx = .9; store.set('bk-vol', [Sound.music, Sound.fx]);
    const msg = ov.querySelector('#snd'); msg.textContent = '소리를 켜는 중…'; setTimeout(() => { if (Sound.ready) { Sound.play('hit', 0, 1); Sound.play('up', .5); Sound.play('good', 1, 5); msg.textContent = '둥! 소리가 들려? 안 들리면 기기의 미디어 소리를 올려 줘.'; } else msg.textContent = '이 화면이 소리를 막고 있어. 크롬 같은 브라우저로 열어 줘.'; if (el) el.blur(); }, 500);
  }
  const on = (sel, fn) => ov.querySelectorAll(sel).forEach((el, i) => el.addEventListener('click', () => { Sound.start(); fn(i, el); }));
  const newRun = () => ({ b: 0, deck: startDeck(), hp: MAXHP, tries: 0, taps: 0, ok: 0, best: 0, maxHit: 0, falls: 0, sec: 0 });
  const TI = (x, y, c, k = '', s = 15) => `<image class="${k}" href="${Art.tile(c, 24).toDataURL()}" x="${x}" y="${y}" width="${s}" height="${s}"/>`, MAN = (id, x, y, s, k = '', flip) => `<g class="${k}"><image href="${Art.portrait(id, flip ? { flip: 1 } : {})}" x="${x}" y="${y}" width="${s}" height="${s}"/></g>`;
  const how = () => `<div class="how">
<div><svg viewBox="0 0 120 76"><rect width="120" height="76" fill="#2b1d25"/><g class="a-blk">${TI(45, 30, 1)}${TI(60, 30, 1)}</g><circle cx="60" cy="38" r="21" fill="none" stroke="#fff3dc" stroke-width="2"/><circle class="a-ring" cx="60" cy="38" r="21" fill="none" stroke="#ff8a3d" stroke-width="4"/><g class="a-tap"><rect x="90" y="44" width="26" height="30" rx="4" fill="#fff3dc" stroke="#2b1512" stroke-width="2"/><path d="M90 52v-4q0-4 4-4h18q4 0 4 4v4z" fill="#2f8f80"/><path d="M96 63h12m-4-4 4 4-4 4" fill="none" stroke="#2b1512" stroke-width="3"/><path d="M108 68q-3-9 1-9 2 0 3 5l6 2v10h-9z" fill="#f2b98c" stroke="#2b1512" stroke-width="1.6"/></g></svg><p><b>링이 겹칠 때 카드를 톡</b>카드가 블록을 밀고 돌려</p></div>
<div><svg viewBox="0 0 120 76"><rect width="120" height="76" fill="#8cc4b0"/><rect y="66" width="120" height="10" fill="#d9b070"/><g class="a-line">${[0, 1, 2].map(i => TI(2 + i * 15, 51, 1 + i % 3)).join('')}</g><g class="a-fall">${TI(47, 51, 2)}</g>${[34, 46, 58].map(x => MAN('shield', x - 14, 30, 38, 'a-run')).join('')}${MAN('e0', 70, 16, 52, 'a-big', 1)}</svg><p><b>줄을 채우면 돌격</b>블록이 병사가 돼</p></div>
<div><svg viewBox="0 0 120 76"><rect width="120" height="76" fill="#f2c879"/><rect y="66" width="120" height="10" fill="#b0783f"/>${MAN('cook', -4, 32, 36, 'a-1')}${[20, 34].map(x => MAN('bow', x, 32, 36, 'a-2')).join('')}${[56, 68, 80, 90].map((x, i) => MAN(['shield', 'flag', 'spear', 'wood'][i], x - 4, 32, 36, 'a-3')).join('')}<g font-family="Jua" font-size="17" text-anchor="middle" fill="#2b1512"><text x="13" y="24">1</text><text x="44" y="24">2배</text><text x="90" y="25" font-size="25" fill="#a8281a">8배!</text></g></svg><p><b>이어 치면 강해져</b>약한 카드일수록 좋아</p></div></div>`;
  const KEYS = matchMedia('(pointer:fine)').matches ? '키보드: ← → 밀기, ↑ 돌리기, 스페이스 도움, ↓ 내리기' : '';
  function title() {
    const saved = store.get('bk-run'), can = saved && saved.b > 0 && saved.b < BATTLES.length; mode = 'menu'; titleOn = true; G = null; Sound.place(null); pageK = ''; hand.innerHTML = ''; handKey = '';
    open(`<h1>북잡이와 하늘블록</h1>${how()}<div class="row"><button class="go">북 치러 가기</button>${can ? `<button class="alt" id="cont">${saved.b + 1}전투부터 잇기</button>` : ''}<button class="alt" id="hp">도움말</button><button class="alt" id="st">소리</button></div><p class="sub" id="snd" role="status"></p>${KEYS ? `<p class="sub">${KEYS}</p>` : ''}`, 'title');
    on('.go', fresh); on('#cont', () => { run = saved; begin(run.b, run.hard); }); on('#hp', () => help(title)); on('#st', (i, el) => soundTest(el));
  }
  function help(back, tab = 0) { // 그림 도움말: 치는 법, 카드, 적 공격
    const item = (pic, n, d, c = '') => `<div class="it ${c}">${pic}<b>${n}</b><span>${d}</span></div>`, im = (id, o) => `<img src="${Art.portrait(id, o)}" alt="">`, T3 = ['치는 법', '카드', '적 공격'];
    const body = [() => how() + `<div class="tips"><p><b>내리기</b>자리가 맞으면 바로 놓기. 박자와 상관없어.</p><p><b>약점 색</b>적 이름 옆 무늬와 같은 칸은 2배로 아파.</p><p><b>쉬어도 돼</b>한 박자 쉬는 건 괜찮아. 두 박자부터 연속이 줄어.</p></div>`,
      () => `<div class="grid">${Object.keys(CARDS).map(id => item(`<i>${im(id)}${art(id)}</i>`, CARDS[id].name, CARDS[id].tip, CARDS[id].weak ? '' : 'strong')).join('')}</div><p>붉은 장수 카드는 세지만, 박자를 틀리면 방해 줄이 생겨.</p>`,
      () => `<div class="grid four">${[['e0', '때리기', '방패병으로 막기'], ['e4', '던지기', '방패 1개가 블록 1개를 막아'], ['e5', '방해 줄', '빈칸 하나를 메우면 사라져'], ['e7', '불화살', '탄 색은 깃발병으로 다시'], ['e8', '기둥', '옆 칸부터 채우기'], ['e3', '물살', '화살표 쪽으로 밀려'], ['e9', '큰 방패', '약한 카드 5번 이어 깨기'], ['cook', '위험할 때', '취사병으로 체력 채우기']].map(a => item(`<i>${im(a[0], a[0][0] === 'e' ? { flip: 1 } : {})}</i>`, a[1], a[2])).join('')}</div>`][tab]();
    open(`<div class="tabs">${T3.map((n, i) => `<button class="tab${i === tab ? ' on' : ''}">${n}</button>`).join('')}</div>${body}<button class="go">알겠어</button>`, 'help'); on('.tab', i => { Sound.play('tap'); help(back, i); }); on('.go', back);
  }
  function pause() { if (mode !== 'play') return; mode = 'pause'; pauseMenu(); }
  function pauseMenu() {
    open(`<h2>잠깐 쉬기</h2><div class="row"><button class="go">이어 하기</button><button class="alt" id="hp">도움말</button></div><div class="set"><label for="vM">음악</label><input id="vM" type="range" min="0" max="1" step=".05" value="${Sound.music}"><label for="vF">효과음</label><input id="vF" type="range" min="0" max="1" step=".05" value="${Sound.fx}"></div><div class="row"><button class="alt" id="tp">짧은 팁 ${tipsOn ? '끄기' : '켜기'}</button><button class="alt" id="st">소리 확인</button><button class="alt" id="home">처음으로</button></div><p class="sub" id="snd" role="status"></p>`);
    on('.go', resume); on('#hp', () => help(pauseMenu)); on('#st', (i, el) => soundTest(el)); on('#tp', (i, el) => { tipsOn = !tipsOn; store.set('bk-tips', tipsOn ? 1 : 0); el.textContent = '짧은 팁 ' + (tipsOn ? '끄기' : '켜기'); }); on('#home', title);
    $('vM').oninput = e => { Sound.music = +e.target.value; store.set('bk-vol', [Sound.music, Sound.fx]); }; $('vF').oninput = e => { Sound.fx = +e.target.value; store.set('bk-vol', [Sound.music, Sound.fx]); }; $('vF').onchange = () => Sound.play('good', 0, 4); $('vM').onchange = () => Sound.play('rim');
  }
  function resume() { close(); gt = (kNext - 2.6) * T; kSound = kNext - 2; mode = 'play'; say('다시 박자를 들어 봐', 1.5); }
  const cardBtn = (c, x = '') => `<button class="pick${CARDS[c.id].weak ? '' : ' strong'}"><b>${CARDS[c.id].name}${stars(c.lv)}</b><i><img src="${Art.portrait(c.id)}" alt="">${art(c.id)}</i><span>${tipOf(c)}</span>${x}</button>`;
  const foe = (b, p) => `<img src="${Art.portrait('e' + b, { flip: 1, w: 260, h: 260, s: 96, x: .5, p })}" alt="">`, boy = (face, p) => `<img src="${Art.portrait('drum', { w: 260, h: 260, s: 112, x: .5, p: Object.assign({ face }, p) })}" alt="">`;
  function tally() { run.best = Math.max(run.best, G.best); run.maxHit = Math.max(run.maxHit, G.stat.maxHit); run.sec += G.stat.beats * T; }
  function won() {
    tally(); Sound.play('win'); run.hp = Math.min(MAXHP, G.hp + 10); run.tries = 0;
    if (run.b === BATTLES.length - 1) return finish();
    let left = run.hard ? 2 : 1; const R = rng(run.seed + 7);
    const pick = () => { const o = offer(run.b, R); open(`<div class="foe">${boy('joy', { a: -1.2, w: -1.1, b: -1, w2: -1 })}</div><h2>${G.cfg.name} 물리쳤다!</h2><p class="big">카드 한 장을 골라!${run.hard ? ` (${left}장 더 고르기)` : ''}</p><div class="row">${o.map(c => cardBtn(c, CARDS[c.id].weak ? '' : '<span class="sub">틀리면 방해 줄</span>')).join('')}</div>`); on('.pick', i => { run.deck.push(o[i]); --left ? pick() : join(); }); };
    const join = () => { const p = pairs(run.deck).slice(0, 3); if (!p.length) return road(); open(`<h2>같은 카드 합치기</h2><p>두 장이 별 카드 한 장이 돼. 연속도 더 빨리 올라.</p><div class="row">${p.map(c => cardBtn({ id: c.id, lv: c.lv + 1 }, `<span class="sub">${CARDS[c.id].name}${stars(c.lv)} 2장 →</span>`)).join('')}</div><button class="alt">그냥 가기</button>`); on('.pick', i => { run.deck = merge(run.deck, p[i]); Sound.play('up'); road(); }); on('.alt', road); };
    const road = () => { const n = BATTLES[run.b + 1]; open(`<h2>어느 길로 갈까?</h2><div class="foe">${foe(run.b + 1)}</div><p>${n.place}, ${n.name}${n.news ? '<br>' + n.news : ''}<br>새 악기: ${n.add}</p><div class="row"><button class="pick"><b>편한 길</b><span>카드 상 1장</span><span class="sub">보통 빠르기</span></button><button class="pick strong"><b>험한 길</b><span>카드 상 2장</span><span class="sub">빠른 북, 센 적</span></button></div>`); on('.pick', i => begin(run.b + 1, i === 1)); };
    pick();
  }
  function lost() {
    tally(); run.hp = MAXHP; run.tries++; run.falls++; store.set('bk-run', run);
    open(`<div class="foe">${boy('hurt', { a: 1.3, w: .8, b: 1.2, w2: .6, lean: -.12 })}</div><h2>${G.why === 'top' ? '블록이 하늘에 닿았다' : '북잡이가 쓰러졌다'}</h2><p>${G.why === 'top' ? '아래 줄의 빈칸부터 메워 봐.' : '방패병과 취사병을 써 봐.'} 적도 조금 지쳤어.</p><p class="big">${G.cfg.name} 체력 ${Math.max(1, Math.round(G.ehp / G.ehpMax * 100))}% 남았다</p><div class="row"><button class="go">다시 하기</button><button class="alt">처음으로</button></div>`); on('.go', () => begin(run.b, run.hard)); on('.alt', title);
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
  { const v = store.get('bk-vol'); if (v) { Sound.music = v[0]; Sound.fx = v[1]; } }
  layout(); title(); requestAnimationFrame(frame);
})();
