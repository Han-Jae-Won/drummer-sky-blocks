/* 헤드리스 봇: node tools/bot.js [판 수]  — 씨앗과 입력을 남겨 그대로 다시 돌린다 */
const C = require('../src/core.js'), fs = require('fs');
const N = +process.argv[2] || 200;
const SKILL = { 처음: { acc: .6, think: .2, keep: .25, drop: .1 }, 보통: { acc: .8, think: .12, keep: .6, drop: .3 }, 잘함: { acc: .95, think: .02, keep: .95, drop: .5 } };
function battle(o, sk, R) {
  const g = new C.Game(o), log = []; let n = -1, tgt = null, lazy = 0;
  const act = (...a) => { log.push([g.stat.beats, ...a]); a[0] === 'drop' ? g.drop() : g.play(...a); };
  while (!g.over && g.stat.beats < 3000) {
    if (n !== g.count) { n = g.count; tgt = g.plan(); lazy = R() < sk.think; if (lazy && tgt) tgt = { ...tgt, x: tgt.x + (R() < .5 ? -1 : 1) }; }
    const grade = () => R() < sk.acc ? (R() < .5 ? 'perfect' : 'good') : 'miss';
    if (g.show) { const w = g.show; if (w.i >= 0) act(w.k === 'solo' ? 1 : R() < (1 + sk.acc) / 2 ? w.seq[w.i] : (w.seq[w.i] + 1) % 3, 0, grade()); if (g.over) break; g.beat(); g.beatEnd(); g.take(); continue; }
    let a = g.advise(tgt); const id = g.hand[2].id, room = g.ghost().y - g.p.y;
    if (!a && R() < sk.keep) {
      if (!C.CARDS[id].weak) { if (g.grid[6].some(Boolean) && R() < sk.acc) a = { slot: 2, dir: 0 }; }
      else a = { slot: 2, dir: 0 };
      if (id === 'wood' && g.level < 2 && a) a = null;
      if (!a && room > 3) { const dir = g.p.x > 1 ? -1 : 1; if (g.hand[0].id !== 'horse') a = { slot: 0, dir }; else if (room > 5) a = { slot: 1, dir: 0 }; }
    }
    const moved = a && (act(a.slot, a.dir, grade()), 1);
    if (g.over) break;
    if (!moved && tgt && g.p.x === tgt.x && g.p.r === tgt.r && R() < sk.drop) { act('drop'); if (g.over) break; }
    g.beat(); g.beatEnd();
    // 불변식: 블록이 벽·바닥·다른 블록에 끼지 않는다
    if (!g.over && (!g.fits(g.p) || g.hp < 0 || g.hand.some(h => !h))) { g.bug = 'stuck'; break; }
    g.take();
  }
  return { g, log, o, min: g.sec / 60 };
}
function replay(r) { const g = new C.Game(r.o); let i = 0; for (let b = 0; b <= r.g.stat.beats && !g.over; b++) { while (i < r.log.length && r.log[i][0] === b && !g.over) { const [, ...a] = r.log[i++]; a[0] === 'drop' ? g.drop() : g.play(...a); } if (b < r.g.stat.beats || i < r.log.length) { g.beat(); g.beatEnd(); } } return g.hash() === r.g.hash(); }
if (require.main === module) {
  const bad = []; let total = 0, rep = 0;
  const only = process.argv[3], HARD = process.argv[4] === 'hard', EASY = process.argv[5] !== 'normal';
  for (const [name, sk] of Object.entries(SKILL)) if (!only || only === name) for (const hard of [HARD]) {
    const S = C.BATTLES.map(() => ({ w: 0, wm: 0, n: 0, m: 0, top: 0, hit: 0, best: 0 })); let all = 0, mins = [];
    for (let i = 0; i < N; i++) {
      const R = C.rng(i * 7919 + 13); let deck = C.startDeck(), hp = C.MAXHP, sum = 0, tries = 0, falls = 0, relics = [], left = 0;
      for (let b = 0; b < C.BATTLES.length;) {
        const o = { b, deck, hp, seed: i * 1000 + b * 10 + tries, hard: hard && b > 0, tries, falls, easy: EASY, relics: relics.slice(), left }, r = battle(o, sk, R); total++;
        if (r.g.bug || !r.g.over) bad.push({ seed: o.seed, o, log: r.log, why: r.g.bug || '끝나지 않음' });
        if (i < 20) { rep++; if (!replay(r)) bad.push({ o, log: r.log, why: '재현 실패' }); }
        const s = S[b]; s.n++; s.m += r.min; s.hit += r.g.stat.maxHit; s.best += r.g.best; sum += r.min;
        if (r.g.over === 'win') {
          s.w++; s.wm += r.min; hp = Math.min(C.MAXHP, r.g.hp + 10);
          for (let k = 0; k < (o.hard ? 2 : 1); k++) deck = deck.concat(C.offer(b, R)[R() * 3 | 0]);
          const p = C.pairs(deck); if (p.length) deck = C.merge(deck, p[0]); if (b % 2) relics.push(C.relicOffer(relics, R)[0]); b++; tries = 0; left = 0;
        } else { if (r.g.why === 'top') s.top++; hp = C.MAXHP; falls++; left = r.g.ehp / r.g.ehpMax; if (++tries > 12) break; }
      }
      mins.push(sum);
    }
    mins.sort((a, b) => a - b);
    console.log(`${name} ${hard ? '험한 길' : '안전한 길'} | ` + S.map((s, i) => `${i + 1}전투 승률 ${(s.w / s.n * 100).toFixed(0)}% 이긴 판 ${(s.wm / s.w).toFixed(1)}분 ${(s.m / s.n).toFixed(1)}분 천장패 ${s.top} 최대타 ${(s.hit / s.n).toFixed(0)} 연속 ${(s.best / s.n).toFixed(0)}`).join('\n  ') + `\n  합계 중앙값 ${mins[N >> 1].toFixed(1)}분`);
  }
  console.log(`총 ${total}전투, 재현 확인 ${rep}, 문제 ${bad.length}`); if (bad.length) fs.writeFileSync('bot-fail.json', JSON.stringify(bad.slice(0, 5)));
}
module.exports = { battle, SKILL };
