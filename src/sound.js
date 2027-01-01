/* 소리: 악기와 효과음을 하나씩 잔향 없이 계산해 만들고(build), 음악 통로에만 작은 방 울림을 섞는다. */
(function () {
  'use strict';
  let ac, beatBus, hitBus, duck, bufs = {}, on = true, vm = .8, vs = .9, rnd = 1;
  const R = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 1073741824 - 1; }, TAU = Math.PI * 2, ex = (t, d) => Math.exp(-t / d);

  // ---------- 악기 만들기 ----------
  function build(SR) {
    const mk = (name, sec, fn, peak = .9) => { const n = Math.ceil(sec * SR), b = ac.createBuffer(1, n, SR), d = b.getChannelData(0); let m = 0; for (let i = 0; i < n; i++) { const v = fn(i / SR, i); d[i] = v; m = Math.max(m, Math.abs(v)); } for (let i = 0; i < n; i++) d[i] *= peak / (m || 1) * Math.min(1, (n - i) / (SR * .01)); bufs[name] = b; };
    const lp = f => { let y = 0; const a = 1 - Math.exp(-TAU * f / SR); return x => y += a * (x - y); }, hp = f => { const l = lp(f); return x => x - l(x); };
    const reso = (f, q) => { const w = TAU * f / SR, r = Math.exp(-w / (2 * q)); let a = 0, b = 0; return x => { const y = (1 - r) * x + 2 * r * Math.cos(w) * a - r * r * b; b = a; a = y; return y; }; };
    const modes = (f0, set, bend, bd) => { const ph = set.map(() => 0); return t => { let s = 0; const k = 1 + bend * ex(t, bd); set.forEach((m, i) => { ph[i] += TAU * f0 * m[0] * k / SR; s += Math.sin(ph[i]) * m[1] * ex(t, m[2]); }); return s; }; };
    const DR = [[1, 1, .28], [1.59, .5, .15], [2.14, .35, .1], [2.3, .25, .08], [2.65, .2, .06], [2.92, .12, .05]];
    const pluck = (f, damp, bright) => { const N = Math.round(SR / f), l = new Float32Array(N), q = lp(bright); for (let i = 0; i < N; i++) l[i] = q(R()); let i = 0, last = 0; return () => { const v = l[i]; l[i] = (v * .5 + last * .5) * damp; last = v; i = (i + 1) % N; return v; }; };
    { const m = modes(66, DR, .55, .035), l = lp(1400), h = lp(260); mk('buk', .8, t => m(t) + l(R()) * ex(t, .012) * 1.6 + h(R()) * ex(t, .07) * 2); }
    { const m = modes(820, [[1, 1, .03], [1.52, .7, .022], [2.4, .4, .012]], .05, .01), l = hp(900); mk('rim', .16, t => m(t) + l(R()) * ex(t, .004) * .7); }
    { const m = modes(190, DR.map(d => [d[0], d[1], d[2] * .5]), .3, .02), l = lp(3200); mk('sogo', .35, t => m(t) + l(R()) * ex(t, .014) * .9); }
    { const m = modes(92, [[1, 1, .22], [1.6, .3, .1], [2.2, .15, .07]], -.16, .07), l = lp(700); mk('gung', .6, t => m(t) + l(R()) * ex(t, .01) * 1.5); }
    { const m = modes(430, [[1, 1, .05], [1.7, .6, .035], [2.6, .4, .02], [3.4, .2, .015]], .1, .01), l = hp(1500); mk('deok', .22, t => m(t) + l(R()) * ex(t, .016) * .8); }
    { const m = modes(760, [[1, 1, .16], [1.34, .8, .13], [1.72, .7, .11], [2.31, .55, .09], [2.9, .4, .06], [3.63, .3, .05], [4.9, .2, .03]], .03, .02), l = hp(3000); mk('kkwaeng', .5, t => m(t) + l(R()) * ex(t, .01) * .6); }
    { const m = modes(142, [[1, 1, 1.1], [1.503, .55, .8], [2.02, .5, .7], [2.74, .3, .4], [3.5, .2, .25], [1.012, .5, 1.1]], .05, .25); mk('jing', 2.6, t => m(t) * (1 - ex(t, .03)) * (1 + .15 * Math.sin(TAU * 4.2 * t))); }
    { const p = pluck(220, .9975, 5200), b = reso(330, 4), h = lp(5200); mk('gaya', 1.5, t => { const v = p(); return h(v + b(v) * 1.4) * (1 + .1 * Math.sin(TAU * 5 * t) * Math.min(1, t * 3)); }); }
    { const p = pluck(110, .995, 1500), b = reso(180, 3), l = lp(900); mk('geo', 1, t => { const v = p(); return v + b(v) * 1.2 + l(R()) * ex(t, .012) * 1.2; }); }
    { let ph = 0; const l = lp(3800), h = hp(600); mk('dae', 1.3, t => { const f = 440 * (1 + .012 * Math.sin(TAU * 5.1 * t) * Math.min(1, t * 2.5) - .05 * ex(t, .03)), e = Math.min(1, t / .07) * (t > .8 ? Math.max(0, 1 - (t - .8) / .5) : 1); ph += TAU * f / SR; return e * (Math.sin(ph) + .42 * Math.sin(2 * ph) + .2 * Math.sin(3 * ph) + .07 * Math.sin(5 * ph) + h(l(R())) * .32 * (1 + 2 * ex(t, .05))); }); }
    { let ph = 0; const a = reso(1150, 5), b = reso(2600, 6); mk('tae', .9, t => { const f = 440 * (1 + .016 * Math.sin(TAU * 6 * t) * Math.min(1, t * 4) - .07 * ex(t, .025)), e = Math.min(1, t / .025) * (t > .55 ? Math.max(0, 1 - (t - .55) / .35) : 1); ph += f / SR; const s = 2 * (ph % 1) - 1; return e * (a(s) * 3 + b(s) * 2 + s * .12); }); }
    { let ph = 0; const a = lp(900); mk('nabal', 1.2, t => { const e = Math.min(1, t / .09) * (t > .8 ? Math.max(0, 1 - (t - .8) / .4) : 1); ph += 147 * (1 - .08 * ex(t, .05)) / SR; return e * a(2 * (ph % 1) - 1) * (1 + .1 * Math.sin(TAU * 7 * t)); }); }
    // 효과음
    { const b = reso(900, 1.2); mk('swish', .2, t => b(R()) * Math.sin(Math.PI * Math.min(1, t / .18)) ** 2); }
    { const m = [0, .08, .16].map(() => modes(520, [[1, 1, .018], [1.8, .5, .012]], .3, .01)); mk('clop', .3, t => m.reduce((s, f, i) => t >= i * .08 ? s + f(t - i * .08) * (1 - i * .15) : s, 0)); }
    { const m = modes(610, [[1, 1, .12], [2.76, .7, .09], [5.4, .4, .05], [1.48, .5, .1]], 0, 1), h = hp(2500); mk('clank', .4, t => m(t) + h(R()) * ex(t, .008)); }
    { const p = pluck(165, .985, 3000), b = reso(2200, 2); mk('twang', .35, t => p() * 1.2 * ex(t, .12) + b(R()) * ex(Math.abs(t - .09), .03) * .7); }
    { const b = reso(480, 1); mk('flap', .32, t => b(R()) * (.5 + .5 * Math.sin(TAU * 15 * t)) ** 2 * ex(t, .14)); }
    { const m = modes(1180, [[1, 1, .2], [2.7, .4, .1]], 0, 1), h = hp(4000); mk('cook', .5, t => m(t) * .8 + h(R()) * ex(t, .18) * .5 * (.6 + .4 * Math.sin(TAU * 23 * t))); }
    { const h = hp(2500); mk('paper', .24, t => h(R()) * (ex(t % .08, .016)) * ex(t, .2)); }
    { const mm = [0, .09].map(() => modes(350, [[1, 1, .04], [2.3, .6, .02], [3.9, .3, .01]], .1, .01)); mk('knock', .24, t => mm.reduce((s, f, i) => t >= i * .09 ? s + f(t - i * .09) : s, 0)); }
    { const m = modes(240, [[1, 1, .035], [2.4, .7, .025], [3.8, .5, .014]], .15, .01), h = hp(1200); mk('tile', .14, t => m(t) + h(R()) * ex(t, .005) * .6); }
    { const l = lp(420); mk('thud', .2, t => l(R()) * ex(t, .05) * 2 + Math.sin(TAU * 95 * t) * ex(t, .05)); }
    { const v = Array.from({ length: 9 }, (_, i) => ({ f: 150 + i * 17 + R() * 9, p: R(), d: .02 * Math.abs(R()) })), a = reso(760, 5), b = reso(1180, 6), c = reso(2600, 6), h = hp(900); mk('shout', .95, t => { let s = 0; for (const q of v) { q.p += q.f * (1 + .22 * Math.min(1, t * 5) - .2 * Math.max(0, t - .5)) / SR; s += 2 * (((q.p % 1) + 1) % 1) - 1; } s = s * .12 + h(R()) * .12; return (a(s) * 3 + b(s) * 2.2 + c(s)) * Math.min(1, t / .06) * ex(Math.max(0, t - .3), .22); }); }
    { const m = modes(52, [[1, 1, .3], [1.7, .5, .14], [2.5, .3, .08]], 1.6, .035), l = lp(2400), b = reso(1500, 1); mk('boom', .8, t => m(t) * 1.4 + l(R()) * ex(t, .045) * 1.1 + b(R()) * ex(t, .09) * .5); }
    { const m = modes(1400, [[1, 1, .1], [1.37, .9, .12], [1.93, .8, .08], [2.6, .6, .06]], 0, 1), h = hp(1800); mk('shatter', .7, t => m(t) * .6 + h(R()) * (ex(t, .03) + .5 * ex(t % .07, .01) * ex(t, .25))); }
    { let ph = 0; const l = lp(1100); mk('ouch', .4, t => { ph += (190 - 260 * Math.min(.4, t)) / SR; return l(2 * (ph % 1) - 1) * ex(t, .1) + l(R()) * ex(t, .05); }); }
    { const b = reso(1600, 2); mk('whiz', .35, t => b(R()) * Math.sin(Math.PI * t / .35) * (1 + .6 * Math.sin(TAU * 11 * t))); }
    { const l = lp(1800), h = hp(300); mk('splash', .4, t => h(l(R())) * (1 - ex(t, .02)) * ex(t, .11)); }
    { const l = lp(600); mk('step', .07, t => l(R()) * ex(t, .014)); }
  }
  function hit(bus, name, when, vol = 1, rate = 1, pan = 0) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[name]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(bus); } else g.connect(bus); s.start(when); }
  function init(ctx) {
    ac = ctx; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .12; const out = ac.createGain(); out.gain.value = .67; lim.connect(out).connect(ac.destination);
    beatBus = ac.createGain(); hitBus = ac.createGain(); duck = ac.createGain(); beatBus.connect(duck).connect(lim); hitBus.connect(lim);
    const n = ac.sampleRate * .8 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = R() * Math.exp(-i / n * 6) * .5; } const cv = ac.createConvolver(), wet = ac.createGain(); cv.buffer = ir; wet.gain.value = .16; duck.connect(cv).connect(wet).connect(lim);
    build(ac.sampleRate); vol();
  }
  function vol() { if (ac) { beatBus.gain.value = on ? vm * .8 : 0; hitBus.gain.value = on ? vs * 1.7 : 0; } }

  const S = {
    init, get on() { return on; }, set on(v) { on = v; vol(); }, get music() { return vm; }, set music(v) { vm = v; vol(); }, get fx() { return vs; }, set fx(v) { vs = v; vol(); },
    start() { if (ac) { ac.resume(); return; } try { init(new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })); ac.resume(); } catch (e) { ac = null; } },
    get lag() { return ac ? (ac.outputLatency || ac.baseLatency || 0) : 0; }, get ready() { return !!ac && ac.state === 'running'; }
  };
  // 큰 타격음 때는 음악을 잠깐 줄인다
  const dip = (t, v, d) => { const g = duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(v, t + .012); g.linearRampToValueAtTime(1, t + d); };
  const semi = n => Math.pow(2, n / 12), h = (n, t, v, r, p) => hit(hitBus, n, t, v, r, p);
  const awake = () => ac.state !== 'suspended' || !!ac.startRendering; // 시험용 오프라인 계산도 허용
  const CARD = { spear: ['swish', .8, 1.1], horse: ['clop', .8, 1], shield: ['clank', .45, 1], bow: ['twang', .7, 1], flag: ['flap', .9, 1], cook: ['cook', .45, 1], runner: ['paper', .7, 1], wood: ['knock', .8, 1] };
  const SND = {
    good(t, n) { h('sogo', t, .5, 1.25); hit(hitBus, 'gaya', t, .55, semi([0, 2, 5, 7, 9, 12, 14, 17, 19][Math.min(8, n)] + 5)); },
    card(t, id) { const c = CARD[id]; if (c) h(c[0], t, c[1], c[2], .1); else { h('jing', t, .6, 1.3); h('shout', t, .5, .8); h('swish', t, .9, .7); } },
    up(t) { [0, 5, 9].forEach((n, i) => h('gaya', t + i * .06, .5, semi(n + 12))); h('shout', t + .05, .3, 1.25, -.3); },
    miss: t => h('thud', t, .55, .9), lock: t => h('tile', t, .5), slam: t => { h('tile', t, .6, .8); h('thud', t, .6, .7); }, step: t => h('step', t, .5, .9 + Math.random() * .3, -.1),
    shout: (t, v = 1) => h('shout', t, .35 + v * .3, .95 + Math.random() * .1, -.2), hit: (t, v = 1) => { h('boom', t, .55 + v * .35, 1.1 - v * .15, .2); if (v > .8) h('kkwaeng', t, .25, .8, .2); dip(t, .3, .35); },
    line: (t, n) => [0, 2, 5, 9].slice(0, n + 1).forEach((q, i) => h('tile', t + i * .035, .5, 1.2 + i * .2)),
    warn: t => { h('rim', t, .6, .7, .3); h('rim', t + .12, .6, .7, .3); }, hurt: t => { h('ouch', t, .7, 1, -.3); h('thud', t, .8, .8, -.3); dip(t, .45, .3); }, block: t => h('clank', t, .6, .85, -.3),
    heal: t => [0, 4, 7].forEach((n, i) => h('gaya', t + i * .07, .4, semi(n + 14))), arrow: t => h('whiz', t, .5, 1.5), toss: t => h('whiz', t, .6, .8, .3), splash: t => h('splash', t, .4), crack: t => { h('shatter', t, .8, 1, .2); h('boom', t, .7, 1.2, .2); h('shout', t + .1, .6, 1.1, -.2); dip(t, .2, .5); },
    fire: t => { h('whiz', t, .5, 1.2, .3); h('splash', t + .15, .4, .6, .1); }, tap: t => h('rim', t, .35, .8), rim: t => hit(beatBus, 'rim', t, .8),
    win: t => { [[0, 0], [1, 5], [2, 7], [3, 12], [5, 9], [6, 12]].forEach(([i, n]) => { hit(beatBus, 'tae', t + i * .15, .22, semi(n)); hit(beatBus, 'gaya', t + i * .15, .4, semi(n + 12)); }); hit(beatBus, 'jing', t, .45); [0, 2, 3, 5, 6].forEach(i => hit(beatBus, 'buk', t + i * .15, .45)); h('shout', t + .45, .7, 1.05); },
    lose: t => { [7, 5, 3, 0].forEach((n, i) => hit(beatBus, 'dae', t + i * .28, .45, semi(n - 2))); hit(beatBus, 'jing', t + .8, .6, .8); }
  };
  S.play = (name, dt, a) => { if (ac && on && awake()) try { SND[name](ac.currentTime + Math.max(0, dt || 0), a); } catch (e) { } };

  // ---------- 장단과 가락: 한 박을 셋으로 나눈 굿거리 느낌 ----------
  const ZONE = [ // 으뜸음, 음계, 가락(16박, -는 쉼)
    { root: -5, sc: [0, 2, 5, 7, 9, 12, 14, 17], mel: '0 2 3 - 4 3 2 - 3 4 5 4 3 2 3 - 5 - 4 3 2 - 3 - 4 2 1 0 1 - 0 -' },
    { root: -7, sc: [0, 3, 5, 7, 10, 12, 15, 17], mel: '3 - 2 3 4 - 3 - 2 1 0 - 1 2 3 - 5 - 4 3 4 - 2 - 3 2 1 - 0 - - -' },
    { root: -5, sc: [0, 3, 5, 7, 10, 12, 15, 17], mel: '5 5 4 3 4 - 3 2 3 - 5 - 6 5 4 - 7 - 6 5 4 5 3 - 2 3 4 3 2 1 0 -' }].map(z => Object.assign(z, { mel: z.mel.split(' ').map(x => x === '-' ? -1 : +x) }));
  S.beat = (b, k, dt, T, lv = 0) => {
    if (!ac || !on || !awake()) return; const t = ac.currentTime + Math.max(0, dt), z = ZONE[b > 5 ? 2 : b > 2 ? 1 : 0], i = (k - 1) % 32, q = (k - 1) % 4, s = T / 3, M = (n, w, v, r, p) => hit(beatBus, n, w, v, r, p), nt = z.mel[i], pitch = (j, o = 0) => semi(z.root + z.sc[Math.max(0, Math.min(7, j))] + o), boss = b === 9;
    M('buk', t, q === 0 ? 1 : .72, q === 2 ? 1.06 : 1); if (q === 1) M('buk', t + 2 * s, .35, 1.12);                 // 큰북: 늘 또렷한 박
    if (nt >= 0) { M('gaya', t, .42, pitch(nt, 12), -.25); if (k % 2) M('gaya', t + 2 * s, .2, pitch(Math.max(0, nt - 2), 12), -.25); } if (q === 0) M('gaya', t, .35, pitch(0), -.3); // 바탕 가락
    if (b >= 1) { M('sogo', t + 2 * s, .34, 1, .3); if (q === 3) M('sogo', t + s, .4, 1.06, .3); if (lv > 1) M('sogo', t + s, .3, .95, .3); }
    if (b >= 2) { if (q % 2) M('kkwaeng', t, .2, 1, .35); if (q === 3) { M('kkwaeng', t + s, .1, 1.02, .35); M('kkwaeng', t + 2 * s, .15, .98, .35); } if (lv > 2) M('kkwaeng', t + 2 * s, .12, 1.03, .35); }
    if (b >= 3) { if (q % 2 === 0) M('gung', t, .5, 1, -.2); M('deok', t + (q === 1 ? s : 2 * s), .28, 1, -.1); if (q === 3) M('deok', t, .34, 1, -.1); }
    if (b >= 4 && i % 8 === 0) M('jing', t, .38, 1);
    if (b >= 5 && nt >= 0 && (i < 16 || b < 8) && (k % 2 || nt > 3)) M('dae', t, .2, pitch(nt) * Math.pow(2, 0), .15);
    if (b >= 6 && i % 16 === 12) M('nabal', t, .28, semi(z.root + 5), .2);
    if (b >= 7) { M('geo', t, .36, pitch(q === 0 ? 0 : q === 2 ? 3 : 2), -.15); M('geo', t + 2 * s, .24, pitch(0), -.15); }
    if (b >= 8 && i >= 16 && nt >= 0) { M('tae', t, .19, pitch(nt), .1); if (nt > 3) M('tae', t + 2 * s, .11, pitch(nt - 1), .1); }
    if (boss) { M('gung', t + 2 * s, .4, .9); if (q === 3) [0, 1, 2].forEach(j => M('buk', t + j * s, .5 + j * .15, 1.15)); }
    if (lv > 2 && q === 3) hit(beatBus, 'shout', t, .1, 1.3, -.4);                                                        // 8배일 때 병사들이 추임새
  };
  let menuAt = 0, menuK = 0; // 쉬는 화면: 가야금과 대금만 느리게
  S.menu = () => { if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime; if (menuAt < t) { menuAt = t + .1; } while (menuAt < t + .3) { const z = ZONE[0], n = z.mel[menuK % 32]; if (n >= 0) { hit(beatBus, 'gaya', menuAt, .4, semi(z.root + z.sc[n] + 12), -.2); if (menuK % 4 === 0) hit(beatBus, 'dae', menuAt, .12, semi(z.root + z.sc[n]), .2); } if (menuK % 4 === 0) hit(beatBus, 'gung', menuAt, .3); menuAt += .62; menuK++; } };
  window.Sound = S;
})();
