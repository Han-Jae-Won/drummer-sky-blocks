/* 북잡이와 하늘블록 — 규칙 엔진. 화면과 소리를 모르고, 봇과 게임이 같은 코드를 쓴다. */
(function (root) {
  'use strict';
  const ROWS = 12, JUNK = 4, CHEST = 5, BOMB = 6, MAXHP = 20;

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
    flag:   { name: '깃발병', slot: 2, weak: 1, tip: '약점 색 칠하기' },
    cook:   { name: '취사병', slot: 2, weak: 1, tip: '체력 채우기' },
    runner: { name: '전령',   slot: 2, weak: 1, tip: '카드 새로 뽑기' },
    wood:   { name: '목수',   slot: 2, weak: 1, tip: '놓고 빈칸 메우기' },
    zhang:  { name: '장비',   slot: 2, weak: 0, tip: '아래 두 줄 부수기' },
    guan:   { name: '관우',   slot: 2, weak: 0, tip: '가장 찬 두 줄' },
    zhao:   { name: '조운',   slot: 2, weak: 0, tip: '위 두 줄, 연속 지킴' },
    huang:  { name: '황충',   slot: 2, weak: 0, tip: '부수고 적 늦추기' }
  };
  const START = ['spear', 'spear', 'shield', 'shield', 'flag', 'cook'];

  // 보물: 두 전투마다 하나씩 골라 끝까지 지닌다
  const RELICS = {
    stick:  { name: '금 북채',    tip: '딱! 치면 연속이 1 더' },
    pot:    { name: '무쇠 솥',    tip: '줄을 채우면 체력 +1' },
    mail:   { name: '비늘 갑옷',  tip: '방패 3개로 시작, 맞으면 1개' },
    bell:   { name: '말방울',     tip: '돌격한 뒤에도 연속 2 남음' },
    tea:    { name: '찻주전자',   tip: '쉬어도 연속이 안 줄어' },
    hammer: { name: '쇠망치',     tip: '방해 블록이 2배로 아파' },
    seal:   { name: '장수 도장',  tip: '장수를 써도 연속이 반 남아' },
    powder: { name: '화약 상자',  tip: '화약통으로 시작, 폭발 2배' },
    spy:    { name: '약점 지도',  tip: '약점 색이 3배로 아파' }
  };
  // 전투 중간 사건: 적 체력이 이만큼 남으면 벌어진다
  const SHOWS = [[[.55, 'gift']], [[.7, 'solo'], [.35, 'gift']], [[.7, 'duel'], [.35, 'solo']], [[.75, 'bomb'], [.45, 'gift'], [.2, 'duel']], [[.75, 'solo'], [.45, 'bomb'], [.2, 'duel']], [[.75, 'gift'], [.5, 'duel'], [.25, 'solo']], [[.75, 'bomb'], [.5, 'solo'], [.25, 'duel']], [[.75, 'duel'], [.5, 'gift'], [.25, 'solo']], [[.75, 'solo'], [.5, 'bomb'], [.25, 'duel']], [[.85, 'solo'], [.55, 'duel'], [.45, 'bomb'], [.2, 'solo']]];

  // every: 적 공격 사이 박자(여러 개면 차례로) · atk: 공격 방식 · tire: 이 박자가 지나면 적이 지친다
  const BATTLES = [
    { zone: 0, name: '들도적',      place: '초원 아침', bpm: 60, win: .28, W: 6, hp: 340, every: [16], dmg: 2, bag: 'OIJLTVDI', kind: 0.9, add: '큰북', intro: 1, tire: 1.5, save: 3 },
    { zone: 0, name: '산길 두목',   place: '초원 한낮', bpm: 66, win: .27, W: 7, hp: 740, every: [14], dmg: 2, bag: 'OIJLTVDI', kind: 0.85, add: '작은북', size: 2.9, tire: 2, save: 3 },
    { zone: 0, name: '수비대장',    place: '초원 노을', bpm: 72, win: .26, W: 7, hp: 1180, every: [13], dmg: 3, bag: 'OIJLTVD', kind: 0.85, add: '꽹과리', size: 3.2, save: 3 },
    { zone: 1, name: '뱃사공 장수', place: '강가 안개', bpm: 76, win: .25, W: 7, hp: 1380, every: [13], dmg: 3, bag: 'OIJLTVD', kind: 0.8, add: '장구', size: 2.8, flow: 4, news: '물살이 블록을 옆으로 밀어', save: 2 },
    { zone: 1, name: '물길 쌍둥이', place: '강가 비',   bpm: 80, win: .25, W: 8, hp: 1700, every: [10], dmg: 2, bag: 'OIJLTVD', kind: 0.8, add: '징', size: 2.7, atk: ['toss', 'hit'], news: '적이 방해 블록을 던져', save: 2 },
    { zone: 1, name: '다리 지킴이', place: '강가 밤',   bpm: 84, win: .25, W: 7, hp: 1700, every: [18], dmg: 3, bag: 'OIJLTVDSZ', kind: 0.9, add: '피리', size: 3.3, flow: 6, atk: ['hit', 'row'], news: '아래에서 방해 줄이 솟아', save: 3 },
    { zone: 2, name: '성문 돌격대', place: '성벽 새벽', bpm: 90, win: .25, W: 6, hp: 2180, every: [8], dmg: 2, bag: 'OIJLTVDSZ', kind: 0.85, add: '나발', size: 2.7, news: '좁은 보드, 잦은 공격', save: 2 },
    { zone: 2, name: '불화살 부대', place: '성벽 한낮', bpm: 96, win: .25, W: 6, hp: 2050, every: [11], dmg: 3, bag: 'OIJLTVDSZ', kind: 0.85, add: '거문고', size: 2.9, atk: ['fire', 'hit', 'fire', 'big'], news: '불화살이 블록 색을 태워', save: 2 },
    { zone: 2, name: '쌍창 장수',   place: '성벽 노을', bpm: 102, win: .25, W: 5, hp: 2450, every: [12, 4, 8], dmg: 2, bag: 'OIJLTVDV', kind: 0.9, add: '태평소', size: 3.3, atk: ['hit', 'hit', 'pillar'], news: '엇박 공격과 기둥 블록', save: 3 },
    { zone: 2, name: '최강 장수',   place: '성벽 꼭대기', bpm: 90, rise: [90, 99, 108], win: .26, W: 7, hp: 3100, every: [12, 8], dmg: 3, bag: 'OIJLTVDSZ', kind: 0.85, add: '모든 악기', size: 4.1, atk: ['hit', 'toss', 'big', 'row'], armor: 1, news: '약한 카드 5연속으로 방패를 깨!', save: 3 }
  ];

  const SHAPES = {
    O: ['11', '11'], I: ['000', '111', '000'], V: ['10', '11'], D: ['11', '00'],
    T: ['010', '111', '000'], L: ['001', '111', '000'], J: ['100', '111', '000'],
    B: ['1'],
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
      const b = BATTLES[o.b], hard = !!o.hard, help = Math.min(1, (o.falls || 0) * .2) * (hard ? .5 : 1); this.help = help;
      this.cfg = b; this.W = b.W; this.kind = Math.min(1, b.kind + .15 * (o.tries || 0) + .1 * help); this.hard = hard; this.seed = o.seed;
      this.R = rng(o.seed); this.ev = [];
      this.easy = !!o.easy; this.pace = (hard ? 1.12 : 1) * (this.easy ? .88 : 1); this.bpm = b.bpm * this.pace; // 쉬운 조작: 북이 느리고, 박자를 놓쳐도 벌이 없다
      this.slow = Math.min(5, (o.tries || 0) + Math.round(help * 3)); // 질수록 적이 뜸하게 때린다
      this.grid = Array.from({ length: ROWS }, () => Array(this.W).fill(0));
      this.ehpMax = this.ehp = Math.round(b.hp * (hard ? 1.25 : 1) * Math.max(.3, 1 - .25 * (o.tries || 0) - .35 * help));
      if (o.left) this.ehp = Math.max(1, Math.ceil(this.ehpMax * Math.min(1, o.left + .1))); // 다시 도전하면 지난번에 깎은 만큼은 그대로다
      this.relics = new Set(o.relics || []); this.shows = o.noShow ? [] : SHOWS[o.b].filter(a => this.ehp / this.ehpMax > a[0]); this.pend = []; this.show = null;
      this.hp = o.hp; this.guard = this.relics.has('mail') ? 3 : 0; this.turnNo = 0; this.cd = this.wait(0) + 4; this.saves = (b.save || 0) + 2 * Math.min(4, o.tries || 0) + Math.round(help * 2); this.armor = !!b.armor; this.phase = 0; this.flowDir = 1; this.sec = 0; this.tired = 0; this.tire = Math.round(((b.tire || 2.6) - help) * this.bpm); this.dmg = b.dmg + (hard && b.every[0] > 8 ? 1 : 0);
      this.weakColor = 1 + (this.R() * 3 | 0);
      this.streak = 0; this.best = 0; this.rest = 0; this.acted = false; this.over = null; this.grounded = false;
      this.stat = { good: 0, perfect: 0, miss: 0, soft: 0, lines: 0, maxHit: 0, beats: 0 };
      this.deck = o.deck; this.piles = [[], [], []]; this.hand = [0, 1, 2].map(s => this.draw(s));
      this.count = 0; this.bag = []; this.script = b.intro && !o.noIntro ? [
        { s: 'O', x: 1, y: 5 }, { s: 'I', x: 0, y: 4, r: 0 }, { s: 'L', x: 1, y: 2 }] : [];
      if (this.script.length) { // 첫 줄은 두 칸만 비워 둔다 → 10초 안에 첫 돌격
        for (let x = 0; x < this.W; x++) if (x !== 3 && x !== 4) this.grid[ROWS - 1][x] = 1 + x % 3;
        this.giant = true;
      }
      this.next = this.make(); this.spawn(); if (this.relics.has('powder')) this.bomb();
    }
    has(r) { return this.relics.has(r); }
    wait(i) { const e = this.cfg.every; return e[i % e.length] - (this.hard && e[i % e.length] > 5 ? 1 : 0) + this.slow; }
    get nextAtk() { const a = this.cfg.atk || ['hit']; return a[this.turnNo % a.length]; }
    emit(t, d) { const e = Object.assign({ t }, d); this.ev.push(e); return e; }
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
      this.p = this.next; this.next = this.make(); this.grounded = false; this.count++; this.flowDir = -this.flowDir;
      this.emit('spawn');
      if (!this.fits(this.p)) this.roof();
      if (this.pend.length && !this.show && !this.over) this.open(this.pend.shift());
    }

    // ---------- 중간 사건 ----------
    bomb() { this.next = { s: 'B', r: 0, c: BOMB, x: this.W >> 1, y: 0 }; }
    open(k) {
      if (k === 'gift') { // 쌓인 블록 하나가 보물 상자로 바뀐다
        const a = []; this.grid.forEach((r, y) => r.forEach((c, x) => c && c < CHEST && a.push([x, y]))); const top = a.slice(0, Math.max(1, Math.ceil(a.length * .6))); const [x, y] = top.length ? top[this.R() * top.length | 0] : [this.R() * this.W | 0, ROWS - 1];
        this.grid[y][x] = CHEST; while (!this.fits(this.p)) this.p = this.at({ y: this.p.y - 1 }); this.emit('gift', { x, y });
      } else if (k === 'bomb') { this.bomb(); this.emit('bomb'); }
      else { const n = k === 'solo' ? 8 : 6; this.show = { k, i: -2, n, hit: 0, got: Array(n).fill(0), seq: Array.from({ length: n }, () => this.R() * 3 | 0) }; if (k === 'duel') this.show.seq.forEach((v, i, a) => { if (i && v === a[i - 1]) a[i] = (v + 1 + (this.R() * 2 | 0)) % 3; }); this.emit('show', { k }); }
    }
    showPlay(slot, grade) { // 북 놀이: 아무 카드나 박자에. 일기토: 불 켜진 자리의 카드를 박자에
      const w = this.show, ok = grade !== 'miss' && (w.k === 'solo' || w.seq[w.i] === slot); if (w.i < 0 || this.acted) return false;
      this.acted = true; this.stat[ok ? grade : 'miss']++; if (!ok) { w.got[w.i] = -1; this.emit('showHit', { ok, slot, i: w.i, k: w.k, grade }); return true; }
      w.hit++; w.got[w.i] = grade === 'perfect' ? 2 : 1; const before = this.level; if (w.k === 'solo' && grade !== 'soft') { this.streak++; this.best = Math.max(this.best, this.streak); if (this.armor && this.streak >= 5) { this.armor = false; this.emit('crack'); } }
      const d = Math.ceil(this.ehpMax * (w.k === 'solo' ? .009 : .016) * (grade === 'perfect' ? 1.4 : grade === 'soft' ? .6 : 1)); this.emit('showHit', { ok, slot, i: w.i, k: w.k, grade, d, up: this.level > before }); this.hurt(d); return true;
    }
    showEnd() { const w = this.show, all = w.hit === w.n; this.show = null; this.rest = 0; const d = all ? Math.ceil(this.ehpMax * .04) : 0; this.emit('showEnd', { k: w.k, hit: w.hit, n: w.n, d }); if (d) this.hurt(d); if (w.hit >= w.n - 1 && w.k === 'duel') this.cd += 4; }
    boom() { // 화약통: 둘레 세 칸을 날린다
      const { x, y } = this.p, cells = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const r = this.grid[y + j]; if (r && r[x + i]) { cells.push({ x: x + i, y: y + j, c: r[x + i] }); r[x + i] = 0; } }
      const d = Math.ceil(Math.max(this.ehpMax * .03, cells.length * 2 * this.mult) * (this.has('powder') ? 2 : 1)); this.emit('boom', { x, y, cells, d: this.armor ? 0 : d }); this.hurt(d); this.loot(cells);
    }
    loot(cells) { for (const c of cells) if (c.c === CHEST) { const k = this.hp < 11 ? 'hp' : ['guard', 'streak', 'hp'][this.R() * 3 | 0]; if (k === 'hp') this.hp = Math.min(MAXHP, this.hp + 5); else if (k === 'guard') this.guard = Math.min(6, this.guard + 3); else this.keep = 5; this.emit('loot', { k, x: c.x, y: c.y }); } }
    roof() { // 전투마다 정해진 횟수만큼 살려 준다
      if (this.saves-- > 0 && this.hp > 1) {
        this.hp = Math.max(1, this.hp - 2); this.grid.splice(-6, 6); while (this.grid.length < ROWS) this.grid.unshift(Array(this.W).fill(0));
        this.p.y = Math.min(0, this.p.y); while (!this.fits(this.p) && this.p.y > -3) this.p.y--;
        this.emit('saved'); return true;
      }
      this.lose('top'); return false;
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
      if (this.over) return; this.stat.beats++; this.sec += 60 / this.bpm; if (this.show) { this.tire++; return; }
      const late = this.stat.beats - this.tire; if (late >= 0 && late % 16 === 0) { this.tired += .4; this.emit('tired', { n: this.tired }); }
      const q = this.at({ y: this.p.y + 1 });
      if (this.fits(q)) { this.p = q; this.grounded = false; } else this.grounded = true;
      if (this.cfg.flow && !this.grounded && this.stat.beats % this.cfg.flow === 0 && this.fits(this.at({ x: this.p.x + this.flowDir }))) { this.p = this.at({ x: this.p.x + this.flowDir }); this.emit('flow'); }
      this.cd--;
      if (this.cd <= 3 && this.cd > 0) this.emit('windup', { cd: this.cd });
      if (this.cd <= 0) this.strike();
    }
    strike() {
      const kind = this.nextAtk; this.turnNo++; this.cd = this.wait(this.turnNo);
      let full = kind === 'big' ? this.dmg * 2 : kind === 'hit' ? this.dmg : 1; const block = Math.min(this.guard, full), d = full - block;
      this.guard -= block; this.hp = Math.max(0, this.hp - d); if (d && this.has('mail')) this.guard++; this.emit('struck', { d, block, kind }); if (!this.hp) return this.lose('hp');
      if (kind === 'toss') { const n = Math.max(0, 2 - Math.min(2, this.guard)); this.guard = Math.max(0, this.guard - 2); this.toss(n, 1); }
      if (kind === 'pillar') this.toss(1, 2);
      if (kind === 'row') this.junk(1, true);
      if (kind === 'fire') { const a = []; this.grid.forEach((r, y) => r.forEach((c, x) => c === this.weakColor && a.push([x, y]))); const hit = shuffle(a, this.R).slice(0, 5); hit.forEach(([x, y]) => this.grid[y][x] = 1 + this.weakColor % 3); this.emit('burn', { cells: hit }); }
    }
    toss(n, tall) {
      const me = this.cells(this.p), cols = shuffle([...Array(this.W).keys()], this.R);
      for (const x of cols) { if (!n) break; let y = 0; while (y < ROWS && !this.grid[y][x]) y++; y--;
        if (y - tall < 4 || me.some(c => c[0] === x)) continue;
        const ys = Array.from({ length: tall }, (_, i) => y - i); if (ys.some(v => this.grid[v].filter(Boolean).length >= this.W - 1)) continue;
        ys.forEach(v => this.grid[v][x] = JUNK); this.emit('toss', { x, ys }); n--; }
    }
    beatEnd() {
      if (this.over) return;
      if (this.show) { this.acted = false; if (++this.show.i >= this.show.n) this.showEnd(); return; }
      if (!this.acted && !this.has('tea') && ++this.rest > RULE.restFree) this.streak = Math.max(0, this.streak - 1);
      if (this.acted) this.rest = 0;
      this.acted = false;
      if (this.grounded && !this.fits(this.at({ y: this.p.y + 1 }))) this.lock();
    }

    // ---------- 카드 ----------  grade: 'perfect' | 'good' | 'miss' | 'soft'(쉬운 조작에서 박자를 놓친 것: 카드는 그대로 먹고 연속만 안 오른다)
    play(slot, dir, grade) {
      if (this.easy && grade === 'miss') grade = 'soft';
      if (this.over) return false; if (this.show) return this.showPlay(slot, grade);
      const c = this.hand[slot], k = CARDS[c.id], ok = grade !== 'miss', lv = c.lv;
      if (ok && this.acted) return false;            // 한 박자에 성공 한 번
      this.stat[grade]++; if (ok) this.acted = true;
      const before = this.level;
      if (grade === 'soft') { if (!k.weak && c.id !== 'zhao') this.streak = 0; } else if (k.weak) this.streak = ok ? this.streak + lv + (grade === 'perfect' && this.has('stick') ? 1 : 0) : Math.max(0, this.streak - RULE.missDrop);
      else if (c.id !== 'zhao' || !ok) this.streak = ok && this.has('seal') ? this.streak >> 1 : 0;
      this.best = Math.max(this.best, this.streak);
      if (this.armor && k.weak && ok && this.streak >= 5) { this.armor = false; this.emit('crack'); }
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
    do_flag(ok) { if (this.p.s !== 'B') this.p = this.at({ c: this.weakColor }); this.emit('paint'); }
    do_cook(ok, lv) { const a = this.hp; this.hp = Math.min(MAXHP, this.hp + (ok ? 1 + lv : 1)); this.emit('heal', { n: this.hp - a }); }
    do_runner(ok, lv) { if (ok) this.streak += 1; this.hand = [0, 1, 2].map(s => this.draw(s)); this.emit('redraw'); }
    do_wood(ok, lv) {
      this.p = this.ghost(); let n = 0;
      if (ok && this.p.s !== 'B') for (const [x, y] of this.cells(this.p)) for (let yy = y + 1; yy < ROWS && !this.grid[yy][x] && n < lv * 2; yy++) {
        if (this.cells(this.p).some(q => q[0] === x && q[1] === yy)) break; this.grid[yy][x] = this.p.c; n++;
      }
      this.emit('nail', { n }); this.lock();
    }
    hero(ok, rows, k, miss) { if (!ok) return this.junk(miss); if (rows.length) this.charge(rows.slice(0, 2), k, true); else this.hurt(4 * k); }
    get used() { return this.grid.map((r, y) => [y, r.filter(Boolean).length]).filter(a => a[1]); }
    do_zhang(ok, lv) { this.hero(ok, this.used.reverse().map(a => a[0]), 1 + lv, 1); }
    do_guan(ok, lv) { this.hero(ok, this.used.sort((a, b) => b[1] - a[1]).map(a => a[0]), 2 + lv, 2); }
    do_zhao(ok, lv) { this.hero(ok, this.used.map(a => a[0]), lv, 1); }
    do_huang(ok, lv) { if (ok) this.cd += 4 + 2 * lv; this.hero(ok, this.used.sort((a, b) => b[1] - a[1]).map(a => a[0]), lv, 1); }
    drop() { if (this.over || this.show) return; this.p = this.ghost(); this.emit('slam'); this.lock(); }

    junk(n) {
      while (n--) { const g = this.R() * this.W | 0; if (this.grid[0].some(Boolean) && !this.roof()) return; this.grid.shift(); this.grid.push(Array.from({ length: this.W }, (_, x) => x === g ? 0 : JUNK)); }
      while (!this.fits(this.p)) this.p = this.at({ y: this.p.y - 1 });
      this.emit('junk');
    }
    lock() {
      const cs = this.cells(this.p);
      if (cs.some(c => c[1] < 0)) { if (this.roof()) this.spawn(); return; }
      if (this.p.s === 'B') { this.boom(); if (this.over) return; this.hand[2] = this.draw(2); this.emit('help'); this.spawn(); return; }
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
      rows.forEach(y => this.grid[y].forEach((c, x) => { if (c) { cells.push({ x, y, c }); base += c === JUNK ? (this.has('hammer') ? 2 : .5) : c === this.weakColor ? (this.has('spy') ? 3 : 2) : 1; } }));
      const d = this.armor ? 0 : Math.ceil(base * mult * (mult > 7 ? 1.6 : 1) * (1 + .5 * (rows.length - 1)) * (1 + this.tired));
      rows.forEach(y => { this.grid.splice(y, 1); this.grid.unshift(Array(this.W).fill(0)); });
      if (hero) while (!this.fits(this.p) && this.p.y > -3) this.p = this.at({ y: this.p.y - 1 });
      this.stat.lines += rows.length; this.stat.maxHit = Math.max(this.stat.maxHit, d);
      const ev = this.emit('charge', { rows, cells, d, mult, hero, giant: this.giant });
      if (!hero) this.streak = this.has('bell') ? 2 : 0; // 모인 병사가 모두 달려 나간다
      if (this.has('pot') && !hero) { this.hp = Math.min(MAXHP, this.hp + rows.length); this.emit('heal', { n: rows.length }); }
      this.loot(cells); if (this.keep) { this.streak = Math.max(this.streak, this.keep); this.keep = 0; }
      if (this.giant) { this.giant = false; this.emit('giantOut'); } else this.hurt(d, true);
      ev.hp = this.ehp;
    }
    hurt(d, big) {
      if (this.giant) return;
      if (this.armor) { if (!big) this.emit('poke', { d: 0, hp: this.ehp }); return; }
      this.ehp = Math.max(0, this.ehp - d);
      if (this.cfg.armor && this.phase < 2 && this.ehp <= this.ehpMax * (2 - this.phase) / 3) { // 3분의 1마다 방패를 다시 들고 북이 빨라진다
        this.ehp = Math.ceil(this.ehpMax * (2 - this.phase) / 3); this.phase++; this.armor = true; this.bpm = this.cfg.rise[this.phase] * this.pace; this.emit('tempo'); }
      if (!big) this.emit('poke', { d, hp: this.ehp });
      while (this.shows.length && this.ehp <= this.ehpMax * this.shows[0][0]) { const k = this.shows.shift()[1]; if (this.ehp > 0) this.pend.push(k); }
      if (!this.ehp && !this.over) { this.over = 'win'; this.emit('win'); }
    }

    // ---------- 길잡이(첫 전투 도움말과 봇이 함께 쓴다) ----------
    plan(p = this.p) {
      if (p.s === 'B') { let best = null; for (let x = 0; x < this.W; x++) { const q = this.ghost(Object.assign({}, p, { x })); let v = -Math.abs(x - p.x) * .05; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const r = this.grid[q.y + j], c = r && r[x + i]; if (c) v += c === JUNK ? 1.6 : c === CHEST ? 3 : 1; } v += (ROWS - q.y) * .5; if (!best || v > best.v) best = { v, r: 0, x, q }; } return best; }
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
    hash() { return JSON.stringify([this.grid, this.hp, this.ehp, this.streak, this.p, this.hand, this.cd, this.show]); }
  }

  // ---------- 전투 사이 ----------
  // 길에서 만나는 일: 둘 중 하나를 고른다. use(run, R)가 결과 글을 돌려준다
  const upOne = (d, R) => { const a = d.map((c, i) => [c, i]).filter(x => x[0].lv < 3); if (!a.length) return null; const [c, i] = a[R() * a.length | 0]; d[i] = { id: c.id, lv: c.lv + 1 }; return d[i]; };
  const CAMPS = { 2: { who: 'runner', title: '떠돌이 상인', text: '카드를 바꿔 줄게. 어때?', a: ['장수와 바꾸기', '약한 카드 1장이 장수가 돼', (r, R) => { const i = r.deck.findIndex((c, i) => CARDS[c.id].weak && c.lv === 1 && r.deck.filter(q => CARDS[q.id].slot === CARDS[c.id].slot).length > 1); const id = ['guan', 'zhao', 'huang'][R() * 3 | 0]; if (i >= 0) r.deck.splice(i, 1); r.deck.push({ id, lv: 1 }); return id; }], b: ['밥 얻어먹기', '체력이 가득 차', r => { r.hp = MAXHP; return ''; }] },
    4: { who: 'shield', title: '훈련장', text: '병사들이 땀을 흘리고 있어.', a: ['함께 훈련', '카드 2장에 별 하나씩', (r, R) => { upOne(r.deck, R); const c = upOne(r.deck, R); return c ? c.id : ''; }], b: ['푹 쉬기', '체력이 가득 차', r => { r.hp = MAXHP; return ''; }] },
    6: { who: 'cook', title: '불난 마을', text: '마을에 불이 났어! 도와줄까?', a: ['불 끄러 가기', '체력 5를 쓰고 보물을 받아', (r, R) => { r.hp = Math.max(1, r.hp - 5); const k = relicOffer(r.relics, R)[0]; if (k) r.relics.push(k); return k || ''; }], b: ['서둘러 가기', '체력 +5', r => { r.hp = Math.min(MAXHP, r.hp + 5); return ''; }] } };
  function offer(b, R) {
    const pool = [['spear', 2], ['horse', 3], ['shield', 2], ['bow', 4], ['flag', 2], ['cook', 2], ['runner', 3], ['wood', 3], ['zhang', b ? 3 : 2], ...(b > 1 ? [['guan', 2], ['zhao', 2], ['huang', 2]] : [])], out = [];
    while (out.length < 3) { let s = pool.reduce((a, p) => a + p[1], 0) * R(), i = 0; while ((s -= pool[i][1]) > 0) i++; out.push({ id: pool[i][0], lv: 1 }); pool.splice(i, 1); }
    return out;
  }
  function relicOffer(has, R) { return shuffle(Object.keys(RELICS).filter(k => !has.includes(k)), R).slice(0, 3); }
  function pairs(deck) { const m = {}; deck.forEach(c => { if (c.lv < 3) { const k = c.id + c.lv; (m[k] = m[k] || { id: c.id, lv: c.lv, n: 0 }).n++; } }); return Object.values(m).filter(p => p.n > 1); }
  function merge(deck, p) { const d = deck.slice(); for (let i = 0; i < 2; i++) d.splice(d.findIndex(c => c.id === p.id && c.lv === p.lv), 1); d.push({ id: p.id, lv: p.lv + 1 }); return d; }
  const startDeck = () => START.map(id => ({ id, lv: 1 }));
  function judge(err, win) { return err <= win * RULE.perfect ? 'perfect' : err <= win ? 'good' : 'miss'; }

  const api = { ROWS, JUNK, MAXHP, CHEST, BOMB, RULE, CARDS, RELICS, BATTLES, CAMPS, Game, relicOffer, cellsOf, rng, offer, pairs, merge, startDeck, judge };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(typeof self !== 'undefined' ? self : this);
