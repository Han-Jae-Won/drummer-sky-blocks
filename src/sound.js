/* 소리: 실제 악기와 사물을 녹음한 묶음(snd/*.mp3, 출처는 ASSETS.md)을 음높이에 맞춰 골라 친다. 못 불러오면 계산해 만든 소리(build)로 대신한다. */
(function () {
  'use strict';
  let ac, beatBus, hitBus, duck, bufs = {}, on = true, vm = .65, vs = .65, rnd = 1; // 기본값은 부드럽게: 오래 들어도 귀가 피곤하지 않게
  const R = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 1073741824 - 1; }, TAU = Math.PI * 2, ex = (t, d) => Math.exp(-t / d);

  // ---------- 악기 만들기 ----------
  const jobs = [], SR0 = 44100, mkBuf = n => new AudioBuffer({ length: n, sampleRate: SR0, numberOfChannels: 1 });
  function build(SR) {
    const mk = (name, sec, fn, peak = .9) => jobs.push(() => { if (real[name]) return; const n = Math.ceil(sec * SR), b = mkBuf(n), d = b.getChannelData(0); let m = 0; for (let i = 0; i < n; i++) { const v = fn(i / SR, i); d[i] = v; m = Math.max(m, Math.abs(v)); } for (let i = 0; i < n; i++) d[i] *= peak / (m || 1) * Math.min(1, (n - i) / (SR * .01)); bufs[name] = b; });
    const lp = f => { let y = 0; const a = 1 - Math.exp(-TAU * f / SR); return x => y += a * (x - y); }, hp = f => { const l = lp(f); return x => x - l(x); };
    const reso = (f, q) => { const w = TAU * f / SR, r = Math.exp(-w / (2 * q)); let a = 0, b = 0; return x => { const y = (1 - r) * x + 2 * r * Math.cos(w) * a - r * r * b; b = a; a = y; return y; }; };
    const modes = (f0, set, bend, bd) => { const ph = set.map(() => 0); return t => { let s = 0; const k = 1 + bend * ex(t, bd); set.forEach((m, i) => { ph[i] += TAU * f0 * m[0] * k / SR; s += Math.sin(ph[i]) * m[1] * ex(t, m[2]); }); return s; }; };
    const DR = [[1, 1, .28], [1.59, .5, .15], [2.14, .35, .1], [2.3, .25, .08], [2.65, .2, .06], [2.92, .12, .05]];
    const pluck = (f, damp, bright) => { const N = Math.round(SR / f), l = new Float32Array(N), q = lp(bright); for (let i = 0; i < N; i++) l[i] = q(R()); let i = 0, last = 0; return () => { const v = l[i]; l[i] = (v * .5 + last * .5) * damp; last = v; i = (i + 1) % N; return v; }; };
    { const m = modes(66, DR, .55, .035), l = lp(1400), h = lp(260), c = modes(310, [[1, 1, .09], [1.6, .7, .06], [2.4, .5, .035]], .25, .02); mk('buk', .8, t => m(t) + c(t) * .75 + l(R()) * ex(t, .018) * 2.2 + h(R()) * ex(t, .07) * 2); }
    { const m = modes(820, [[1, 1, .03], [1.52, .7, .022], [2.4, .4, .012]], .05, .01), l = hp(900); mk('rim', .16, t => m(t) + l(R()) * ex(t, .004) * .7); }
    { const m = modes(190, DR.map(d => [d[0], d[1], d[2] * .5]), .3, .02), l = lp(3200); mk('sogo', .35, t => m(t) + l(R()) * ex(t, .014) * .9); }
    { const m = modes(92, [[1, 1, .22], [1.6, .3, .1], [2.2, .15, .07]], -.16, .07), l = lp(700); const c = modes(360, [[1, 1, .07], [1.7, .5, .04]], .1, .02); mk('gung', .6, t => m(t) + c(t) * .5 + l(R()) * ex(t, .01) * 1.5); }
    { const m = modes(430, [[1, 1, .05], [1.7, .6, .035], [2.6, .4, .02], [3.4, .2, .015]], .1, .01), l = hp(1500); mk('deok', .22, t => m(t) + l(R()) * ex(t, .016) * .8); }
    { const m = modes(760, [[1, 1, .16], [1.34, .8, .13], [1.72, .7, .11], [2.31, .55, .09], [2.9, .4, .06], [3.63, .3, .05], [4.9, .2, .03]], .03, .02), l = hp(3000); mk('kkwaeng', .5, t => m(t) + l(R()) * ex(t, .01) * .6); }
    { const m = modes(142, [[1, 1, 1.1], [1.503, .55, .8], [2.02, .5, .7], [2.74, .3, .4], [3.5, .2, .25], [1.012, .5, 1.1]], .05, .25); mk('jing', 2.6, t => m(t) * (1 - ex(t, .03)) * (1 + .15 * Math.sin(TAU * 4.2 * t))); }
    { const p = pluck(220, .9975, 5200), b = reso(330, 4), h = lp(5200); mk('gaya', 1.5, t => { const v = p(); return h(v + b(v) * 1.4) * (1 + .1 * Math.sin(TAU * 5 * t) * Math.min(1, t * 3)); }); }
    { const p = pluck(110, .995, 1500), b = reso(180, 3), l = lp(900); mk('geo', 1, t => { const v = p(); return v + b(v) * 1.2 + l(R()) * ex(t, .012) * 1.2; }); }
    { let ph = 0; const l = lp(3800), h = hp(600); mk('dae', 1.3, t => { const f = 440 * (1 + .012 * Math.sin(TAU * 5.1 * t) * Math.min(1, t * 2.5) - .05 * ex(t, .03)), e = Math.min(1, t / .07) * (t > .8 ? Math.max(0, 1 - (t - .8) / .5) : 1); ph += TAU * f / SR; return e * (Math.sin(ph) + .42 * Math.sin(2 * ph) + .2 * Math.sin(3 * ph) + .07 * Math.sin(5 * ph) + h(l(R())) * .32 * (1 + 2 * ex(t, .05))); }); }
    { let ph = 0; const a = reso(1150, 5), b = reso(2600, 6); mk('tae', .9, t => { const f = 440 * (1 + .016 * Math.sin(TAU * 6 * t) * Math.min(1, t * 4) - .07 * ex(t, .025)), e = Math.min(1, t / .025) * (t > .55 ? Math.max(0, 1 - (t - .55) / .35) : 1); ph += f / SR; const s = 2 * (ph % 1) - 1; return e * (a(s) * 3 + b(s) * 2 + s * .12); }); }
    { let ph = 0; const a = lp(900); mk('nabal', 1.2, t => { const e = Math.min(1, t / .09) * (t > .8 ? Math.max(0, 1 - (t - .8) / .4) : 1); ph += 147 * (1 - .08 * ex(t, .05)) / SR; return e * a(2 * (ph % 1) - 1) * (1 + .1 * Math.sin(TAU * 7 * t)); }); }
    { let ph = 0; const a = reso(330, 3), b = reso(820, 4), l = lp(2200), nz = reso(1900, 2); mk('ajaeng', 2.6, t => { const e = Math.min(1, t / .18) * (t > 1.9 ? Math.max(0, 1 - (t - 1.9) / .7) : 1); ph += 110 * (1 + .007 * Math.sin(TAU * 4.6 * t) * Math.min(1, t * 1.5) - .02 * ex(t, .06)) / SR; const v = 2 * (ph % 1) - 1; return e * (l(v) * .5 + a(v) * 1.4 + b(v) * .6 + nz(R()) * .12); }); } // 아쟁: 활로 긋는 낮은 줄
    { const m = modes(1318, [[1, 1, .5], [2.01, .35, .3], [3.9, .2, .12]], .004, .05); mk('bell', 1.2, t => m(t)); } // 편경
    { const a = pluck(440, .9985, 9000), b = pluck(441.6, .9985, 9000), c = reso(1400, 3); mk('yang', 1.6, t => { const v = a() + b(); return v + c(v) * .8; }); } // 양금: 쇠줄 두 가닥
    { let ph = 0; const a = reso(980, 5), b = reso(1650, 6), n = reso(3200, 3); mk('hae', 1.4, t => { const f = 440 * (1 + .014 * Math.sin(TAU * 5.6 * t) * Math.min(1, t * 2.2) - .045 * ex(t, .06)), e = Math.min(1, t / .09) * (t > .85 ? Math.max(0, 1 - (t - .85) / .5) : 1); ph += f / SR; const v = 2 * (ph % 1) - 1; return e * (a(v) * 2 + b(v) * 1.5 + v * .1 + n(R()) * .14); }); } // 해금
    { const v = Array.from({ length: 7 }, (_, i) => ({ f: 110 * (1 + (i - 3) * .006), p: Math.abs(R()) })), a = reso(430, 5), b = reso(760, 5), l = lp(1500); mk('choir', 2.8, t => { let q = 0; for (const o of v) { o.p += o.f * (1 + .006 * Math.sin(TAU * (4.3 + o.f % 1) * t)) / SR; q += 2 * (o.p % 1) - 1; } q = l(q) * .15; return (a(q) * 3 + b(q) * 1.6 + q * .2) * Math.min(1, t / .3) * (t > 2 ? Math.max(0, 1 - (t - 2) / .8) : 1); }); } // 병사들 낮은 합창
    { const h = hp(5200), m = modes(3900, [[1, 1, .05], [1.23, .8, .04], [1.61, .6, .03]], 0, 1); mk('bang', .16, t => h(R()) * ex(t, .03) * .6 + m(t) * .6); } // 방울
    { const h = hp(1600), b = reso(900, .8); mk('rise', 1.1, t => (h(R()) * .5 + b(R())) * (t / 1.1) ** 2.4); } // 돌격 직전 차오르는 바람
    { const m = modes(64, [[1, 1, .5], [1.5, .6, .35], [2.02, .5, .25], [2.9, .3, .15]], .5, .05), c = modes(240, [[1, 1, .16], [1.52, .8, .12], [2.2, .5, .08]], .3, .03), l = lp(2600); mk('daego', 1.2, t => m(t) + c(t) * .8 + l(R()) * ex(t, .02) * 1.8); } // 아주 큰 북
    // 장소 소리: 끝과 처음이 이어지는 6초 고리
    const loop = (name, fn) => jobs.push(() => { if (real[name]) return; const D = 6, X = 1, n = D * SR, b = mkBuf(n), d = b.getChannelData(0), e = X * SR | 0, tail = new Float32Array(e); let m = 0; for (let i = 0; i < n + e; i++) { const v = fn(i / SR); if (i < n) d[i] = v; else tail[i - n] = v; } for (let i = 0; i < e; i++) { const k = i / e; d[i] = d[i] * Math.sqrt(k) + tail[i] * Math.sqrt(1 - k); } for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= .9 / m; bufs[name] = b; });
    { const w = lp(500), c = [[.8, 3100], [1.05, 3500], [2.9, 2700], [3.1, 3000], [3.3, 2700], [4.7, 3600]]; loop('amb0', t => { let v = w(R()) * (.55 + .25 * Math.sin(TAU * t / 6)); for (const [a, f] of c) { const q = t - a; if (q > 0 && q < .14) v += .1 * Math.sin(TAU * (f * q + 2600 * q * q)) * Math.sin(Math.PI * q / .14); } return v; }); } // 바람과 새
    { const w = lp(900), u = hp(250), b = reso(700, 6); loop('amb1', t => u(w(R())) * (.7 + .3 * Math.sin(TAU * t / 3)) + b(R()) * .5 * Math.max(0, Math.sin(TAU * t * 1.5) * Math.sin(TAU * t * .5))); } // 흐르는 강
    { const w = reso(420, 1.5), l = hp(1500); let cr = 0; loop('amb2', t => { if (R() > .9994) cr = 1; cr *= .9965; return w(R()) * (.6 + .4 * Math.sin(TAU * t / 6)) + l(R()) * cr * .25; }); } // 성벽 바람과 불티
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
    { const m = modes(52, [[1, 1, .3], [1.7, .5, .14], [2.5, .3, .08]], 1.6, .035), l = lp(2400), b = reso(1500, 1), c = modes(280, [[1, 1, .12], [1.5, .7, .08], [2.3, .5, .05]], .6, .03); mk('boom', .8, t => m(t) * 1.4 + c(t) * .9 + l(R()) * ex(t, .045) * 1.1 + b(R()) * ex(t, .09) * .5); }
    { const m = modes(1400, [[1, 1, .1], [1.37, .9, .12], [1.93, .8, .08], [2.6, .6, .06]], 0, 1), h = hp(1800); mk('shatter', .7, t => m(t) * .6 + h(R()) * (ex(t, .03) + .5 * ex(t % .07, .01) * ex(t, .25))); }
    { let ph = 0; const l = lp(1100); mk('ouch', .4, t => { ph += (190 - 260 * Math.min(.4, t)) / SR; return l(2 * (ph % 1) - 1) * ex(t, .1) + l(R()) * ex(t, .05); }); }
    { const b = reso(1600, 2); mk('whiz', .35, t => b(R()) * Math.sin(Math.PI * t / .35) * (1 + .6 * Math.sin(TAU * 11 * t))); }
    { const l = lp(1800), h = hp(300); mk('splash', .4, t => h(l(R())) * (1 - ex(t, .02)) * ex(t, .11)); }
    { const l = lp(600); mk('step', .07, t => l(R()) * ex(t, .014)); }
  }
  // ---------- 녹음 묶음 ----------
  const real = {}, turnOf = {}, held = new Map(), MONO = /^(hae|dae|tae|ajaeng|nabal|choir)$/;
  const GAIN = { gaya: 1.35, 'gaya+': 1.35, geo: 1.25, yang: 1.15, hae: 1.05, dae: 1.15, tae: .9, nabal: 1, bell: 1, kkwaeng: .38, bang: .4, rise: .5, whiz: 1.2, shatter: .4, clop: .65 }; // 날카로운 악기(꽹과리·방울·태평소)는 특히 낮춘다
  async function loadBank(key, url) {
    const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
    const raw = await res.arrayBuffer(), dc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, SR0), all = await new Promise((ok, no) => { const p = dc.decodeAudioData(raw, ok, no); if (p && p.catch) p.catch(no); }), d = all.getChannelData(0), sr = all.sampleRate;
    let m = 0, mi = 0; for (let i = 0; i < sr * .3; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; mi = i; } } const off = mi - .1 * sr; // 표시음으로 기기마다 다른 앞 여백을 잰다
    for (const [name, at0, len, rel, grp] of window.SND_MAP[key]) { const n = len * sr | 0, b = new AudioBuffer({ length: n, sampleRate: sr, numberOfChannels: 1 }), from = Math.max(0, Math.round(at0 * sr + off)); b.copyToChannel(d.subarray(from, from + n), 0); const k = name + (grp ? '+' : ''); (real[k] = real[k] || []).push({ b, rel }); if (key === 'amb') bufs[name] = b; }
  }
  function choose(name, rate) { // 낼 음에 가장 가까운 녹음을 고르고, 같은 음의 녹음이 여럿이면 돌아가며 쓴다
    const set = real[name] || (name.endsWith('+') ? real[name.slice(0, -1)] : null); if (!set) { const b = bufs[name.replace('+', '')]; return b && [b, rate]; }
    let best = 9, pool = []; for (const q of set) { const c = Math.abs(Math.log(rate / q.rel)); if (c < best - .001) { best = c; pool = [q]; } else if (c < best + .001) pool.push(q); } const i = turnOf[name] = ((turnOf[name] || 0) + 1) % pool.length; return [pool[i].b, rate / pool[i].rel];
  }
  function hit(bus, name, when, vol = 1, rate = 1, pan = 0) {
    const c = choose(name, rate); if (!c) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = c[0]; s.playbackRate.value = c[1]; g.gain.value = vol * (real[name] ? GAIN[name] || 1 : 1); s.connect(g);
    if (MONO.test(name)) { const k = name + pan + (bus === beatBus), h = held.get(k); if (h && when > h[1] + .03) h[0].gain.setTargetAtTime(0, when, .035); held.set(k, [g, when]); } // 부는 악기와 켜는 악기는 한 번에 한 음: 다음 음이 나면 앞 음을 놓는다
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(bus); } else g.connect(bus); s.start(Math.max(0, when));
  }
  function init(ctx) {
    ac = ctx; const pre = ac.createGain(), lim = ac.createDynamicsCompressor(), soft = ac.createWaveShaper(), cu = new Float32Array(1025); lim.threshold.value = -13; lim.knee.value = 18; lim.ratio.value = 4; lim.attack.value = .006; lim.release.value = .22; pre.gain.value = 1.2;
    for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x); cu[i] = Math.sign(x) * (a < .7 ? a : .7 + .28 * Math.tanh((a - .7) / .28)); } soft.curve = cu; const lo = ac.createBiquadFilter(), hi = ac.createBiquadFilter(), warm = ac.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 140; lo.gain.value = -1.5; hi.type = 'highshelf'; hi.frequency.value = 3400; hi.gain.value = -3; warm.type = 'peaking'; warm.frequency.value = 420; warm.Q.value = .8; warm.gain.value = 1.6; pre.connect(lo).connect(warm).connect(hi).connect(lim).connect(soft).connect(ac.destination); // 고음을 깎고 중저음을 살짝 올려 따뜻하게, 꼭대기는 부드럽게 눌러 깨지지 않게 한다
    beatBus = ac.createGain(); hitBus = ac.createGain(); duck = ac.createGain(); beatBus.connect(duck).connect(pre); hitBus.connect(pre);
    const sr = ac.sampleRate, n = sr * 1.5 | 0, ir = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = sr * .012 | 0; i < n; i++) { const t = i / sr, a = .75 * Math.exp(-t * 1.6) + .05; y += a * (R() - y); d[i] = y * Math.exp(-t * 4.2) * .42; } for (const [t, v] of [[.011, .5], [.019, .42], [.027, .34], [.037, .28], [.053, .2]]) d[(t + c * .0031) * sr | 0] += v * (c ? 1 : .9); } // 마당에서 치는 듯한 울림: 가까운 벽 몇 번, 갈수록 어두워지는 꼬리
    const cv = ac.createConvolver(), wet = ac.createGain(), wet2 = ac.createGain(); cv.buffer = ir; wet.gain.value = .16; wet2.gain.value = .06; duck.connect(cv); hitBus.connect(wet2).connect(cv); cv.connect(wet).connect(pre); // 울림은 절반으로: 뭉개지지 않게
    vol();
  }
  function vol() { if (ac) { beatBus.gain.value = on ? vm * .72 : 0; hitBus.gain.value = on ? vs * 1.05 : 0; } } // 효과음이 음악을 덮지 않게

  const S = {
    init, get on() { return on; }, set on(v) { on = v; vol(); }, get music() { return vm; }, set music(v) { vm = v; vol(); }, get fx() { return vs; }, set fx(v) { vs = v; vol(); },
    start() { // 누를 때마다 부른다: 처음이면 통로를 열고, 끊겨 있으면 다시 잇는다
      try { if (!ac || ac.state === 'closed') { const c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); init(c); const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(); if (at !== null) S.place(at); }
        if (ac.state !== 'running') { const p = ac.resume(); if (p) p.catch(() => { }); } } catch (e) { if (!beatBus) ac = null; S.why = String(e && e.message || e); }
    },
    get state() { return !ac ? 'none' : ac.state; },
    get lag() { return ac ? (ac.outputLatency || ac.baseLatency || 0) : 0; }, get ready() { return !!ac && ac.state === 'running'; }
  };
  // 큰 타격음 때는 음악을 잠깐 줄인다
  const dip = (t, v, d) => { const g = duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(v, t + .012); g.linearRampToValueAtTime(1, t + d); };
  const semi = n => Math.pow(2, n / 12), h = (n, t, v, r, p) => hit(hitBus, n, t, v, r, p);
  const awake = () => ac.state !== 'suspended' || !!ac.startRendering; // 시험용 오프라인 계산도 허용
  let key = [-5, [0, 2, 5, 7, 9, 12, 14, 17]], amb = null, at = null; // 지금 가락의 으뜸음과 음계: 성공음도 이 음만 쓴다
  const inKey = (i, o = 0) => semi(key[0] + key[1][i % 8] + o + (i > 7 ? 12 : 0)), soft = () => 1 + (Math.random() - .5) * .05;
  const CARD = { spear: ['swish', .8, 1.1], horse: ['clop', .9, 1], shield: ['clank', .45, 1], bow: ['twang', .7, 1], flag: ['flap', .9, 1], cook: ['cook', .45, 1], runner: ['paper', .7, 1], wood: ['knock', .8, 1] };
  const SND = {
    good(t, n) { h('sogo', t, .5, 1.25 * soft()); hit(hitBus, 'gaya', t, .5, inKey(Math.min(7, Math.max(0, n - 1)), 12)); if (n >= 5) h('bell', t, .1 + Math.min(4, n - 5) * .03, inKey(Math.min(7, n - 3), 0), .2); },
    card(t, id) { const c = CARD[id]; if (c) { h(c[0], t, c[1], c[2] * soft(), .1); if (id === 'horse') h('neigh', t + .12, .4, 1, .1); } else { h('jing', t, .6, 1); h('crash', t, .35); h('shout', t, .5, .8); h('swish', t, .9, .7); } },
    up(t) { [0, 2, 3, 5].forEach((n, i) => { h('gaya', t + i * .055, .42, inKey(n, 12)); h('bell', t + i * .055, .12, inKey(n, 0), .2); }); h('shout', t + .05, .3, 1.25, -.3); },
    miss: t => h('thud', t, .55, .9), lock: t => h('tile', t, .5, soft()), slam: t => { h('tile', t, .6, .8); h('thud', t, .6, .7); }, step: t => h('step', t, .5, .9 + Math.random() * .3, -.1),
    shout: (t, v = 1) => h('shout', t, .22 + v * .2, .95 + Math.random() * .1, -.2), hit: (t, v = 1) => { h('boom', t, .42 + v * .26, (1.05 - v * .15) * soft(), .2); h('clank', t + .015, .1 + v * .06, .7 * soft(), .25); h('daego', t, .3 + v * .16, 1, .1); h('nabal', t, .07 + v * .07, inKey(0, 5), .15); if (v > .7) [0, 2, 4].forEach((n, i) => h('yang', t + .03 + i * .03, .15, inKey(n + 1, 0), .2)); if (v > 1) h('thud', t + .09, .4, .6, .1); if (v > .8) { h('kkwaeng', t, .12, .8, .2); h('crash', t, .16, .9, .2); } dip(t, .45, .35); },
    line: (t, n) => { for (let i = 0; i < 4 + n * 2; i++) { h('tile', t + i * .032, .42, 1.1 + i * .09, -.3 + i * .08); if (i < 6) h('yang', t + i * .045, .26, inKey(i, i > 4 ? 0 : 0), -.2 + i * .08); } h('rise', t, .5, 1.5); },
    warn: t => { h('rim', t, .4, .7, .3); h('rim', t + .12, .4, .7, .3); h('nabal', t, .18, .84, .35); h('daego', t, .32, .8, .3); }, hurt: t => { h('ouch', t, .45, 1, -.3); h('thud', t, .55, .8, -.3); h('daego', t, .4, .75, .1); h('tile', t + .05, .2, .6, -.2); dip(t, .55, .3); }, block: t => h('clank', t, .4, .85, -.3),
    heal: t => [0, 2, 4].forEach((n, i) => h('bell', t + i * .08, .2, inKey(n, 0))), arrow: t => h('whiz', t, .35, 1.5), toss: t => h('whiz', t, .4, .8, .3), splash: t => h('splash', t, .3), crack: t => { h('shatter', t, .45, 1, .2); h('boom', t, .5, 1.15, .2); h('crash', t, .25, .85, .2); h('shout', t + .1, .4, 1.1, -.2); dip(t, .35, .5); },
    roar: t => { h('choir', t, .5, .7, .3); h('nabal', t, .5, .75, .3); h('nabal', t + .18, .5, 1, .3); [0, .09, .18, .27, .36].forEach((d, i) => h('daego', t + d, .25 + i * .08, .9 + i * .04, .1)); dip(t, .4, .6); }, fire: t => { h('whiz', t, .5, 1.2, .3); h('splash', t + .15, .4, .6, .1); }, tap: t => h('rim', t, .35, .8), rim: t => hit(beatBus, 'rim', t, .8),
    win: t => { [0, .45, .9].forEach((d, i) => { h('daego', t + d, .5, 1, 0); [0, 2, 3].forEach(n => h('yang', t + d + n * .02, .22, inKey(n + i, 0), .2)); }); hit(beatBus, 'choir', t + .9, .3, semi(0)); [[0, 0], [1, 5], [2, 7], [3, 12], [5, 9], [6, 12]].forEach(([i, n]) => { hit(beatBus, 'tae', t + i * .15, .22, semi(n)); hit(beatBus, 'gaya', t + i * .15, .4, semi(n + 12)); }); hit(beatBus, 'jing', t, .45); [0, 2, 3, 5, 6].forEach(i => hit(beatBus, 'buk', t + i * .15, .45)); h('crash', t, .3); h('crash', t + .9, .5, 1); h('shout', t + .45, .7, 1.05); h('shout', t + 1.1, .6, .95, -.3); },
    lose: t => { [7, 5, 3, 0].forEach((n, i) => hit(beatBus, 'dae', t + i * .28, .45, semi(n - 2))); hit(beatBus, 'jing', t + .8, .6, .8); }
  };
  S.play = (name, dt, a) => { if (ac && on && awake()) try { SND[name](ac.currentTime + Math.max(0, dt || 0), a); } catch (e) { } };

  // ---------- 장단과 가락: 한 박을 셋으로 나눈 굿거리 느낌 ----------
  const ZONE = [ // 으뜸음, 음계, 가락 a(32박) 다음 b(32박), 바탕음(8박마다). -는 쉼
    { root: -5, sc: [0, 2, 5, 7, 9, 12, 14, 17], a: '0 2 3 - 4 3 2 - 3 4 5 4 3 2 3 - 5 - 4 3 2 - 3 - 4 2 1 0 1 - 0 -', b: '5 - 6 5 4 - 5 - 7 6 5 4 5 - - - 4 5 4 3 2 - 4 - 3 2 1 2 0 - - -', low: [0, 2, 3, 0, 3, 2, 1, 0] },
    { root: -7, sc: [0, 3, 5, 7, 10, 12, 15, 17], a: '3 - 2 3 4 - 3 - 2 1 0 - 1 2 3 - 5 - 4 3 4 - 2 - 3 2 1 - 0 - - -', b: '0 - 1 2 3 - - - 4 - 5 4 3 - 2 - 5 - 6 - 5 4 3 - 4 3 2 1 0 - - -', low: [0, 2, 3, 0, 0, 4, 3, 0] },
    { root: -5, sc: [0, 3, 5, 7, 10, 12, 15, 17], a: '5 5 4 3 4 - 3 2 3 - 5 - 6 5 4 - 7 - 6 5 4 5 3 - 2 3 4 3 2 1 0 -', b: '0 0 2 3 2 - 0 - 3 3 4 5 4 - 3 - 5 6 7 6 5 - 4 - 3 4 3 2 0 - 0 -', low: [0, 3, 2, 3, 0, 2, 4, 0] },
    { root: -5, sc: [0, 1, 5, 7, 8, 12, 13, 17], a: '0 - 0 1 0 - 3 - 4 - 3 - 1 0 - - 5 - 5 6 5 - 4 3 4 3 1 - 0 - - -', b: '7 - 6 5 6 - 5 - 4 5 4 3 4 - 3 - 3 4 5 4 3 1 0 - 1 - 3 1 0 - 0 -', low: [0, 1, 0, 3, 0, 4, 1, 0] }].map(z => { const f = x => x.split(' ').map(v => v === '-' ? -1 : +v); return Object.assign(z, { mel: f(z.a).concat(f(z.b)) }); });
  const zoneOf = b => ZONE[b === 9 ? 3 : b > 5 ? 2 : b > 2 ? 1 : 0];
  S.place = b => { // 전투가 시작되면 장소 소리를 깐다. null이면 걷는다
    at = b; if (b !== null) { const z = zoneOf(b); key = [z.root, z.sc]; } if (!ac) return; if (amb) { const [q, g] = amb; g.gain.setTargetAtTime(0, ac.currentTime, .25); q.stop(ac.currentTime + 1.2); amb = null; } if (b === null || !bufs.amb2) return;
    const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = bufs['amb' + (b > 5 ? 2 : b > 2 ? 1 : 0)]; q.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(b > 2 && b < 6 ? .11 : .09, ac.currentTime, .6); q.connect(g).connect(beatBus); q.start(); amb = [q, g];
  };
  // 한 바퀴 128박: ① 가야금이 부른다 ② 해금이 받고 양금이 받친다 ③ 대금과 해금이 함께 높인다 ④ 북 놀이 뒤 모두 함께
  S.beat = (b, k, dt, T, lv = 0, danger = 0) => {
    if (!ac || !on || !awake()) return;
    const t = ac.currentTime + Math.max(0, dt), z = zoneOf(b), all = (k - 1) % 128, sec = all >> 5, bar = all % 32, i = bar + (sec & 1 ? 32 : 0), q = (k - 1) % 4, s = T / 3, slow = T > .62, v2 = b % 3, boss = b === 9, brk = sec === 3 && bar < 16;
    const hum = () => 1 + (Math.random() - .5) * .14, M = (n, w, v, r, p) => hit(beatBus, n, w + (w > t ? Math.random() * .006 : 0), v * hum(), r, p), at_ = j => Math.max(0, Math.min(7, j)), pitch = (j, o = 0) => semi(z.root + z.sc[at_(j)] + o), low = z.low[(i >> 3) % 8], nt = z.mel[i], turn = k % 16 === 0, run = [0, 2, 3, 5, 3, 2];
    // 북: 늘 또렷한 박
    M('buk', t, q === 0 ? .85 : .55, q === 2 ? 1.03 : 1); if (q === 1) M('buk', t + 2 * s, .22, 1.08); if (q === 0 && (bar % 8 === 0 || brk)) M('daego', t, .4, 1);
    if (turn) [1, 1.5, 2, 2.5].forEach((j, n) => M(b ? 'sogo' : 'buk', t + j * s, .18 + n * .07, b ? .9 + n * .05 : 1.1, .1));
    if (q % 2 === 0) M('bang', t + 2 * s, .05, 1, .4); if (slow && q === 3) M('rim', t + 1.5 * s, .1, 1.1, .2); // 방울은 절반만: 쨍한 소리가 계속 깔리지 않게
    if (brk) { if (q < 3) M('buk', t + s, .34, 1.3, -.2); M('deok', t + 2 * s, .26, 1, .25); if (q === 3) [0, .5, 1, 1.5, 2, 2.5].forEach((j, n) => M('buk', t + j * s, .2 + n * .07, 1.3 - n * .04, .15)); } // 북 놀이: 부르고 받기
    // 바탕: 아쟁 두 소리, 낮은 가야금
    if (bar % 8 === 0) { M('ajaeng', t, b ? .2 : .15, pitch(low), .15); M('ajaeng', t, .1, pitch(low + 2), -.15); } else if (bar % 8 === 4 && slow) M('ajaeng', t, .14, pitch(low), .15);
    if (q === 0) M('gaya', t, .3, pitch(low), -.3); else if (q === 2) M('gaya', t, .2, pitch(low + 2), -.3);
    // 가락: 마디마다 부르는 악기가 바뀐다
    if (!brk && nt >= 0) {
      const lead = sec === 1 ? 'hae' : 'gaya', lv0 = lead === 'hae' ? .17 : .36, o = lead === 'hae' ? 0 : 12; if (nt > 3 && q === 0) M(lead, t - Math.min(.05, s * .25), lv0 * .35, pitch(nt - 1, o), -.2); M(lead === 'gaya' && q % 2 === 0 && z.mel[(i + 1) % 64] < 0 ? 'gaya+' : lead, t, lv0, pitch(nt, o), -.2);
      if (v2 === 0 ? k % 2 : v2 === 1 ? q !== 3 : true) M('gaya', t + 2 * s, .17, pitch(nt - 2, v2 === 2 && q === 1 ? 24 : 12), -.3); if (v2 === 2 && q === 2) M('gaya', t + s, .13, pitch(nt + 1, 12), -.3);
      if (sec >= 2) M(sec === 2 ? 'dae' : 'hae', t, sec === 2 ? .15 : .14, pitch(sec === 2 ? nt : nt + 1), .25);
    }
    if (sec) for (let j = 0; j < (slow ? 3 : 2); j++) M('yang', t + (slow ? j : j * 1.5) * s, brk ? .07 : .11, pitch(low + run[(bar * 3 + j) % 6] - (low > 2 ? 2 : 0), sec === 2 ? 12 : 0), .35); // 양금 물결
    if (nt < 0 && !brk && q % 2 === 0 && sec !== 1) [0, 1, 2].forEach(j => M('yang', t + j * s, .12, pitch(low + j + 1), .3)); // 쉬는 자리를 메우는 대답
    // 전투마다 하나씩 늘어나는 악기
    if (b >= 1) { M('sogo', t + 2 * s, .3, 1, .3); if (q === 3 && !turn) M('sogo', t + s, .36, 1.06, .3); }
    if (b >= 2) { if (q === 1) M('kkwaeng', t, .07, 1, .35); if (q === 3) M('kkwaeng', t + 2 * s, .05, .98, .35); } // 꽹과리는 가끔만 작게
    if (b >= 3) { if (q % 2 === 0) M('gung', t, .46, 1, -.2); M('deok', t + (q === 1 ? s : 2 * s), .24, 1, -.1); if (q === 3) M('deok', t, .3, 1, -.1); }
    if (b >= 4 && bar % 16 === 0) M('jing', t, .36, 1);
    if (b >= 5 && nt >= 0 && !brk && sec !== 2 && (k % 2 || nt > 3)) M('dae', t, .18, pitch(nt), .15);
    if (b >= 6 && bar % 16 === 12) { M('nabal', t, .26, semi(z.root + 5), .2); M('nabal', t + 2 * s, .2, semi(z.root + 12), .2); }
    if (b >= 7) { M('geo', t, .34, pitch(q === 0 ? low : q === 2 ? 3 : 2), -.15); M('geo', t + 2 * s, .2, pitch(0), -.15); }
    if (b >= 8 && sec % 2 && nt >= 0 && !brk) { M('tae', t, .17, pitch(nt), .1); if (nt > 3) M('tae', t + 2 * s, .1, pitch(nt - 1), .1); }
    if (boss) { M('gung', t + 2 * s, .36, .9); if (q === 3) [0, 1, 2].forEach(j => M('buk', t + j * s, .45 + j * .15, 1.15)); if (bar % 8 === 0) M('choir', t, .24, pitch(low), 0); }
    // 이어 칠수록 두꺼워진다: 2배 작은북, 4배 양금과 합창, 8배 추임새와 꽹과리
    if (lv > 0) { M('sogo', t + s, .2, .95, .3); }
    if (lv > 1) { M('yang', t + s, .12, pitch(low + 4, 0), -.35); if (q === 0 && !boss) M('choir', t, .14, pitch(low), .1); }
    if (lv > 2) { if (q === 3) { M('kkwaeng', t + 2 * s, .05, 1.03, .35); hit(beatBus, 'shout', t, .08, 1.3, -.4); } if (nt >= 0) M('tae', t, .07, pitch(nt), .2); }
    // 적 공격이 다가오면 낮은 북이 촘촘해진다
    if (danger) { const n = 6 - danger; for (let j = 0; j < n; j++) M('daego', t + j * T / n, .1 + .08 * (3 - danger) + j * .02, .7, .3); M('ajaeng', t, .1, semi(z.root + 1), .3); }
  };
  let menuAt = 0, menuK = 0; // 쉬는 화면: 가야금과 대금만 느리게
  S.menu = () => { if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime; if (menuAt < t) { menuAt = t + .1; } while (menuAt < t + .3) { const z = ZONE[0], n = z.mel[menuK % 64]; if (n >= 0) { hit(beatBus, 'gaya', menuAt, .4, semi(z.root + z.sc[n] + 12), -.2); [0, 1].forEach(j => hit(beatBus, 'yang', menuAt + .2 + j * .2, .09, semi(z.root + z.sc[Math.max(0, n - 1 - j)]), .3)); if (menuK % 8 === 0) hit(beatBus, 'ajaeng', menuAt, .16, semi(z.root), .1); if (menuK % 4 === 0) hit(beatBus, 'dae', menuAt, .12, semi(z.root + z.sc[n]), .2); } if (menuK % 4 === 0) hit(beatBus, 'gung', menuAt, .3); menuAt += .62; menuK++; } };
  // 악기는 화면이 뜨자마자 조금씩 만든다. 그래서 첫 터치 때 멈칫하지 않는다
  const pump = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 12) jobs.shift()(); if (jobs.length) setTimeout(pump, 4); else if (at !== null && ac && !amb) S.place(at); }; let made = false; const synth = () => { if (!made) { made = true; build(SR0); pump(); } };
  S.loaded = (async () => { const slow = setTimeout(synth, 3500); let bad = 0; for (const k of ['drum', 'fx', 'tune', 'amb']) try { await loadBank(k, 'snd/' + k + '.mp3'); if (k === 'amb' && at !== null && ac && !amb) S.place(at); } catch (e) { bad++; S.why = String(e && e.message || e); } if (bad) synth(); else clearTimeout(slow); S.real = 4 - bad; return S.real; })();
  // 화면 어디를 눌러도 소리 통로를 열거나 다시 잇는다(전화, 화면 꺼짐, 다른 앱에 다녀온 뒤에도)
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (S.on && S.state !== 'running') S.start(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') S.start(); });
  window.Sound = S;
})();
