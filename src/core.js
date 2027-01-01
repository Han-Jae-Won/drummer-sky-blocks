/* 북잡이와 하늘블록 — 규칙 엔진. 화면과 소리를 모르고, 봇과 게임이 같은 코드를 쓴다. */
(function (root) {
  'use strict';
  const ROWS = 12, JUNK = 4, MAXHP = 20;

  // ---------- 바꾸기 쉬운 숫자 ----------
  const RULE = {
    steps: [3, 5, 8],      // 연속 3·5·8번이면 공격 2·4·8배
    missDrop: 1,           // 약한 카드를 틀리면 연속이 이만큼 줄어든다
    restFree: 1,           // 이만큼은 쉬어도 연속이 그대로
    perfect: 0.4,          // 성공 범위의 안쪽 40%는 '딱!'
    lockAt: 0.3            // 박자 뒤 이때 블록이 굳는다(늦은 탭을 봐준다)
  };

  // slot 0 밀기 · 1 돌리기 · 2 도움
  const CARDS = {
    spear:  { name: '창병',   slot: 0, weak: 1, tip: '한 칸 밀기' },
    horse:  { name: '기병',   slot: 0, weak: 1, tip: '끝까지 밀기' },
    shield: { name: '방패병', slot: 1, weak: 1, tip: '돌리고 막기' },
    bow:    { name: '궁수',   slot: 1, weak: 1, tip: '돌리고 쏘기' },
    flag:   { name: '깃발병', slot: 2, weak: 1, tip: '약점 색으로' },
    cook:   { name: '취사병', slot: 2, weak: 1, tip: '체력 채우기' },
    runner: { name: '전령',   slot: 2, weak: 1, tip: '카드 새로 뽑기' },
    wood:   { name: '목수',   slot: 2, weak: 1, tip: '바로 굳히고 메우기' },
    zhang:  { name: '장비',   slot: 2, weak: 0, tip: '두 줄 부수기' }
  };
  const START = ['spear', 'spear', 'shield', 'shield', 'flag', 'cook'];

  const BATTLES = [
    { name: '들도적',     place: '초원 아침', bpm: 60, win: .27, W: 6, hp: 210, every: 15, dmg: 2, bag: 'OIJLTVDI', kind: .7, add: '큰북',     intro: 1 },
    { name: '산길 두목',  place: '초원 한낮', bpm: 66, win: .25, W: 7, hp: 430, every: 13, dmg: 2, bag: 'OIJLTVDI', kind: .55, add: '작은북',   size: 2.9 },
    { name: '수비대장',   place: '초원 노을', bpm: 72, win: .23, W: 7, hp: 620, every: 13, dmg: 3, bag: 'OIJLTVD', kind: .6, add: '꽹과리', size: 3.2 }
  ];

  const SHAPES = {
    O: ['11', '11'], I: ['000', '111', '000'], V: ['10', '11'], D: ['11', '00'],
    T: ['010', '111', '000'], L: ['001', '111', '000'], J: ['100', '111', '000'],
    S: ['011', '110', '000'], Z: ['110', '011', '000']
  };
  const rotCache = {};
  function cellsOf(s, r) {
    const key = s + r; if (rotCache[key]) return rotCache[key];
    let g = SHAPES[s].map(x => [...x].map(Number)); const n = g.length;
    for (let i = 0; i < r; i++) g = g.map((_, y) => g.map((__, x) => g[n - 1 - x][y]));
    const out = []; g.forEach((row, y) => row.forEach((v, x) => v && out.push([x, y])));
    return rotCache[key] = out;
  }
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(a, R) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }

  class Game {
    constructor(o) {
      const b = BATTLES[o.b], hard = !!o.hard;
      this.cfg = b; this.W = b.W; this.kind = Math.min(1, b.kind + .15 * (o.tries || 0)); this.hard = hard; this.seed = o.seed;
      this.R = rng(o.seed); this.ev = [];
      this.bpm = b.bpm * (hard ? 1.12 : 1);
      this.grid = Array.from({ length: ROWS }, () => Array(this.W).fill(0));
      this.ehpMax = this.ehp = Math.round(b.hp * (hard ? 1.25 : 1) * Math.max(.4, 1 - .2 * (o.tries || 0)));
      this.hp = o.hp; this.guard = 0; this.every = b.every - (hard ? 1 : 0); this.cd = this.every + 4; this.dmg = b.dmg + (hard ? 1 : 0);
      this.weakColor = 1 + (this.R() * 3 | 0);
      this.streak = 0; this.best = 0; this.rest = 0; this.acted = false; this.over = null; this.grounded = false;
      this.stat = { good: 0, perfect: 0, miss: 0, lines: 0, maxHit: 0, beats: 0 };
      this.deck = o.deck; this.piles = [[], [], []]; this.hand = [0, 1, 2].map(s => this.draw(s));
      this.count = 0; this.bag = []; this.script = b.intro && !o.noIntro ? [
        { s: 'O', x: 1, y: 5 }, { s: 'I', x: 0, y: 4, r: 0 }, { s: 'L', x: 1, y: 2 }] : [];
      if (this.script.length) { // 첫 줄은 두 칸만 비워 둔다 → 10초 안에 첫 돌격
        for (let x = 0; x < this.W; x++) if (x !== 3 && x !== 4) this.grid[ROWS - 1][x] = 1 + x % 3;
        this.giant = true;
      }
      this.next = this.make(); this.spawn();
    }
    emit(t, d) { this.ev.push(Object.assign({ t }, d)); }
    draw(s) {
      if (!this.piles[s].length) this.piles[s] = shuffle(this.deck.filter(c => CARDS[c.id].slot === s), this.R);
      return this.piles[s].pop();
    }
    make() {
      const c = 1 + (this.R() * 3 | 0), q = this.script.shift();
      if (q) return { s: q.s, r: q.r || 0, c, x: q.x, y: q.y };
      if (!this.bag.length) this.bag = shuffle([...this.cfg.bag], this.R);
      let i = this.bag.length - 1;                    // 첫 구역은 놓기 좋은 블록을 자주 준다
      if (this.p && this.R() < this.kind) { let top = -1e9; this.bag.forEach((s, j) => { const t = this.plan({ s, r: 0, c, x: (this.W - SHAPES[s].length) >> 1, y: 0 }); if (t && t.v > top) { top = t.v; i = j; } }); }
      const s = this.bag.splice(i, 1)[0], n = SHAPES[s].length, top = Math.min(...cellsOf(s, 0).map(p => p[1]));
      return { s, r: 0, c, x: (this.W - n) >> 1, y: -top };
    }
    spawn() {
      this.p = this.next; this.next = this.make(); this.grounded = false; this.count++;
      this.emit('spawn');
      if (!this.fits(this.p)) this.lose('top');
    }
    cells(p) { return cellsOf(p.s, p.r).map(([x, y]) => [x + p.x, y + p.y]); }
    fits(p) { return this.cells(p).every(([x, y]) => x >= 0 && x < this.W && y < ROWS && (y < 0 || !this.grid[y][x])); }
    at(d) { return Object.assign({}, this.p, d); }
    ghost(p = this.p) { const q = Object.assign({}, p); do q.y++; while (this.fits(q)); q.y--; return q; }
    get level() { return RULE.steps.filter(s => this.streak >= s).length; }
    get mult() { return 2 ** this.level; }
    lose(why) { if (!this.over) { this.over = 'lose'; this.why = why; this.emit('lose', { why }); } }

    // ---------- 박자 ----------
    beat() {
      if (this.over) return; this.stat.beats++;
      const q = this.at({ y: this.p.y + 1 });
      if (this.fits(q)) { this.p = q; this.grounded = false; } else this.grounded = true;
      this.cd--;
      if (this.cd <= 3 && this.cd > 0) this.emit('windup', { cd: this.cd });
      if (this.cd <= 0) {
        const block = Math.min(this.guard, this.dmg), d = this.dmg - block;
        this.guard -= block; this.hp = Math.max(0, this.hp - d); this.cd = this.every;
        this.emit('struck', { d, block }); if (!this.hp) this.lose('hp');
      }
    }
    beatEnd() {
      if (this.over) return;
      if (!this.acted && ++this.rest > RULE.restFree) this.streak = Math.max(0, this.streak - 1);
      if (this.acted) this.rest = 0;
      this.acted = false;
      if (this.grounded && !this.fits(this.at({ y: this.p.y + 1 }))) this.lock();
    }

    // ---------- 카드 ----------  grade: 'perfect' | 'good' | 'miss'
    play(slot, dir, grade) {
      if (this.over) return false;
      const c = this.hand[slot], k = CARDS[c.id], ok = grade !== 'miss', lv = c.lv;
      if (ok && this.acted) return false;            // 한 박자에 성공 한 번
      this.stat[grade]++; if (ok) this.acted = true;
      const before = this.level;
      if (k.weak) this.streak = ok ? this.streak + lv : Math.max(0, this.streak - RULE.missDrop);
      else this.streak = 0;
      this.best = Math.max(this.best, this.streak);
      this.emit('card', { slot, dir, id: c.id, lv, grade, ok, weak: k.weak, up: this.level > before });
      this.hand[slot] = this.draw(slot);
      this['do_' + c.id](ok, lv, dir);
      return true;
    }
    do_spear(ok, lv, dir) { this.push(dir, 1); }
    do_horse(ok, lv, dir) { this.push(dir, ok ? 9 : 1); }
    push(dir, n) { let m = 0; while (n-- && this.fits(this.at({ x: this.p.x + dir }))) { this.p = this.at({ x: this.p.x + dir }); m++; } this.emit('move', { m, dir }); }
    turn() {
      const r = (this.p.r + 1) % 4;
      for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) {
        const q = this.at({ r, x: this.p.x + dx, y: this.p.y + dy }); if (this.fits(q)) { this.p = q; this.emit('turn'); return; }
      }
      this.emit('move', { m: 0, dir: 0 });
    }
    do_shield(ok, lv) { this.turn(); if (ok) this.guard = Math.min(6, this.guard + lv); }
    do_bow(ok, lv) { this.turn(); if (ok) { this.emit('arrow', { n: lv }); this.hurt(lv * 2); } }
    do_flag(ok) { this.p = this.at({ c: this.weakColor }); this.emit('paint'); }
    do_cook(ok, lv) { const a = this.hp; this.hp = Math.min(MAXHP, this.hp + (ok ? 1 + lv : 1)); this.emit('heal', { n: this.hp - a }); }
    do_runner(ok, lv) { if (ok) this.streak += 1; this.hand = [0, 1, 2].map(s => this.draw(s)); this.emit('redraw'); }
    do_wood(ok, lv) {
      this.p = this.ghost(); let n = 0;
      if (ok) for (const [x, y] of this.cells(this.p)) for (let yy = y + 1; yy < ROWS && !this.grid[yy][x] && n < lv * 2; yy++) {
        if (this.cells(this.p).some(q => q[0] === x && q[1] === yy)) break; this.grid[yy][x] = this.p.c; n++;
      }
      this.emit('nail', { n }); this.lock();
    }
    do_zhang(ok, lv) {
      if (!ok) return this.junk(1);
      const rows = []; for (let y = ROWS - 1; y >= 0 && rows.length < 2; y--) if (this.grid[y].some(Boolean)) rows.push(y);
      if (rows.length) this.charge(rows, 1 + lv, true); else this.hurt(4 * lv);
    }
    drop() { if (this.over) return; this.p = this.ghost(); this.emit('slam'); this.lock(); }

    junk(n) {
      while (n--) { const g = this.R() * this.W | 0; if (this.grid[0].some(Boolean)) return this.lose('top'); this.grid.shift(); this.grid.push(Array.from({ length: this.W }, (_, x) => x === g ? 0 : JUNK)); }
      while (!this.fits(this.p)) this.p = this.at({ y: this.p.y - 1 });
      this.emit('junk');
    }
    lock() {
      const cs = this.cells(this.p);
      if (cs.some(c => c[1] < 0)) return this.lose('top');
      cs.forEach(([x, y]) => this.grid[y][x] = this.p.c);
      this.emit('lock', { cells: cs });
      const rows = []; this.grid.forEach((r, y) => r.every(Boolean) && rows.push(y));
      if (rows.length) this.charge(rows, this.mult, false);
      if (this.over) return;
      this.hand[2] = this.draw(2);                    // 도움 카드는 블록마다 새로 온다
      this.emit('help'); this.spawn();
    }
    charge(rows, mult, hero) {
      rows = rows.slice().sort((a, b) => a - b); let base = 0; const cells = [];
      rows.forEach(y => this.grid[y].forEach((c, x) => { if (c) { cells.push({ x, y, c }); base += c === JUNK ? .5 : c === this.weakColor ? 2 : 1; } }));
      const d = Math.ceil(base * mult * (1 + .5 * (rows.length - 1)));
      rows.forEach(y => { this.grid.splice(y, 1); this.grid.unshift(Array(this.W).fill(0)); });
      if (hero) while (!this.fits(this.p) && this.p.y > -3) this.p = this.at({ y: this.p.y - 1 });
      this.stat.lines += rows.length; this.stat.maxHit = Math.max(this.stat.maxHit, d);
      this.emit('charge', { rows, cells, d, mult, hero, giant: this.giant });
      if (!hero) this.streak = 0;                     // 모인 병사가 모두 달려 나간다
      if (this.giant) { this.giant = false; this.emit('giantOut'); } else this.hurt(d, true);
    }
    hurt(d, big) {
      if (this.giant) return;
      this.ehp = Math.max(0, this.ehp - d); if (!big) this.emit('poke', { d });
      if (!this.ehp && !this.over) { this.over = 'win'; this.emit('win'); }
    }

    // ---------- 길잡이(첫 전투 도움말과 봇이 함께 쓴다) ----------
    plan(p = this.p) {
      let best = null; const gy = this.ghost(p).y;
      for (let r = 0; r < 4; r++) for (let x = -2; x < this.W; x++) {
        const q0 = Object.assign({}, p, { r, x }); if (!this.fits(q0)) continue;
        const q = this.ghost(q0), need = Math.abs(x - p.x) + (r - p.r + 4) % 4, room = gy - p.y + 1;
        const g = this.grid.map(a => a.slice()); let bad = 0; this.cells(q).forEach(([cx, cy]) => cy < 0 ? bad++ : g[cy][cx] = 1);
        const full = g.filter(a => a.every(Boolean)).length, left = g.filter(a => !a.every(Boolean)); while (left.length < ROWS) left.unshift(Array(this.W).fill(0));
        let H = 0, holes = 0, bump = 0, prev = null;
        for (let c = 0; c < this.W; c++) { let y = 0; while (y < ROWS && !left[y][c]) y++; const h = ROWS - y; H += h; for (; y < ROWS; y++) if (!left[y][c]) holes++; if (prev !== null) bump += Math.abs(prev - h); prev = h; }
        const v = -.5 * H + 2.2 * full - 1.2 * holes - .2 * bump - bad * 50 - (need > room ? 4 * (need - room) : 0) - need * .03;
        if (!best || v > best.v) best = { v, r, x, q };
      }
      return best;
    }
    advise(t = this.plan()) { // 목표로 가까워지는 카드 하나
      if (!t) return null; const dr = (t.r - this.p.r + 4) % 4;
      if (dr) return { slot: 1, dir: 0 };
      const dx = t.x - this.p.x; if (!dx) return null; const dir = Math.sign(dx);
      if (this.hand[0].id === 'horse') { let x = this.p.x; while (this.fits(this.at({ x: x + dir }))) x += dir; if (Math.abs(t.x - x) >= Math.abs(dx)) { // 기병이 지나치면 반대로 보내고 다음 카드를 쓴다
        const room = this.ghost().y - this.p.y; return room > 3 && Math.abs(dx) < 3 ? { slot: 0, dir: this.p.x > t.x ? 1 : -1 } : null; } }
      return { slot: 0, dir };
    }
    take() { const e = this.ev; this.ev = []; return e; }
    hash() { return JSON.stringify([this.grid, this.hp, this.ehp, this.streak, this.p, this.hand, this.cd]); }
  }

  // ---------- 전투 사이 ----------
  function offer(b, R) {
    const pool = [['spear', 2], ['horse', 3], ['shield', 2], ['bow', 4], ['flag', 2], ['cook', 2], ['runner', 3], ['wood', 3], ['zhang', b ? 4 : 2]], out = [];
    while (out.length < 3) { let s = pool.reduce((a, p) => a + p[1], 0) * R(), i = 0; while ((s -= pool[i][1]) > 0) i++; out.push({ id: pool[i][0], lv: 1 }); pool.splice(i, 1); }
    return out;
  }
  function pairs(deck) { const m = {}; deck.forEach(c => { if (c.lv < 3) { const k = c.id + c.lv; (m[k] = m[k] || { id: c.id, lv: c.lv, n: 0 }).n++; } }); return Object.values(m).filter(p => p.n > 1); }
  function merge(deck, p) { const d = deck.slice(); for (let i = 0; i < 2; i++) d.splice(d.findIndex(c => c.id === p.id && c.lv === p.lv), 1); d.push({ id: p.id, lv: p.lv + 1 }); return d; }
  const startDeck = () => START.map(id => ({ id, lv: 1 }));
  function judge(err, win) { return err <= win * RULE.perfect ? 'perfect' : err <= win ? 'good' : 'miss'; }

  const api = { ROWS, JUNK, MAXHP, RULE, CARDS, BATTLES, Game, cellsOf, rng, offer, pairs, merge, startDeck, judge };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(typeof self !== 'undefined' ? self : this);
