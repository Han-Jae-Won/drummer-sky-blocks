/* 소리: 필요한 소리를 하나씩 잔향 없이 만든다. 박자 악기는 beatBus, 타격은 hitBus로 나눈다. */
(function () {
  'use strict';
  let ac, beatBus, hitBus, noiseBuf, on = true;
  const S = {
    get on() { return on; }, set on(v) { on = v; if (ac) { beatBus.gain.value = v ? .8 : 0; hitBus.gain.value = v ? .9 : 0; } },
    start() {
      if (ac) { ac.resume(); return; }
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
        const lim = ac.createDynamicsCompressor(); lim.connect(ac.destination);
        beatBus = ac.createGain(); hitBus = ac.createGain(); beatBus.connect(lim); hitBus.connect(lim);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        S.on = on; ac.resume();
      } catch (e) { ac = null; }
    },
    get lag() { return ac ? (ac.outputLatency || ac.baseLatency || 0) : 0; },
    at(dt) { return ac ? ac.currentTime + Math.max(0, dt) : 0; }
  };
  function tone(bus, t, f0, f1, len, vol, type) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * .6);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len);
  }
  function hiss(bus, t, len, vol, freq, q, type) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * .3, len);
  }
  const SND = {
    buk: (t, v = 1) => { tone(beatBus, t, 150, 52, .34, .95 * v); hiss(beatBus, t, .05, .35 * v, 900); },          // 큰북
    rim: t => { tone(beatBus, t, 620, 480, .05, .3, 'triangle'); hiss(beatBus, t, .03, .2, 2600); },               // 북 테두리(예비 박)
    sogo: (t, v = 1) => { tone(beatBus, t, 320, 190, .12, .4 * v); hiss(beatBus, t, .04, .18 * v, 1800); },         // 작은북
    kkwaeng: (t, v = 1) => [1130, 1570, 2290].forEach((f, i) => tone(beatBus, t, f, f * .97, .16, .07 * v / (1 + i * .4), 'square')), // 꽹과리
    jangDeep: t => tone(beatBus, t, 190, 110, .18, .4), jangHigh: t => { tone(beatBus, t, 520, 430, .07, .25, 'triangle'); hiss(beatBus, t, .03, .15, 3200); }, // 장구
    jing: t => [196, 294, 411].forEach((f, i) => tone(beatBus, t, f, f * .96, 1.5, .13 / (1 + i))),                                                          // 징
    piri: (t, f) => tone(beatBus, t, f, f, .26, .06, 'square'), nabal: t => { tone(beatBus, t, 147, 149, .5, .11, 'sawtooth'); },                            // 피리, 나발
    geo: (t, f) => { tone(beatBus, t, f, f * .99, .5, .3, 'triangle'); hiss(beatBus, t, .02, .12, 1500); }, tae: (t, f) => tone(beatBus, t, f, f * 1.01, .3, .05, 'sawtooth'), // 거문고, 태평소
    splash: t => hiss(hitBus, t, .2, .2, 1200, .7),
    good: (t, n) => { const f = 392 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19][Math.min(8, n)] / 12); tone(hitBus, t, f, f, .16, .3, 'triangle'); hiss(hitBus, t, .03, .25, 3000); },
    up: t => [523, 659, 784].forEach((f, i) => tone(hitBus, t + i * .05, f, f, .2, .22, 'triangle')),
    miss: t => tone(hitBus, t, 130, 90, .14, .3, 'sawtooth'),
    lock: t => { tone(hitBus, t, 180, 90, .08, .35); hiss(hitBus, t, .05, .2, 500); },
    step: t => hiss(hitBus, t, .04, .16, 420, 2),
    hit: (t, v = 1) => { tone(hitBus, t, 210, 38, .32, .8 * v, 'triangle'); hiss(hitBus, t, .2, .7 * v, 700, .5); S.duck(t); },
    arrow: t => hiss(hitBus, t, .12, .22, 3400, 3),
    warn: t => { tone(hitBus, t, 740, 740, .09, .16, 'square'); },
    hurt: t => { tone(hitBus, t, 300, 70, .3, .5, 'sawtooth'); hiss(hitBus, t, .15, .5, 300); S.duck(t); },
    block: t => { tone(hitBus, t, 880, 860, .12, .2, 'square'); hiss(hitBus, t, .05, .3, 4000); },
    heal: t => [660, 880].forEach((f, i) => tone(hitBus, t + i * .07, f, f, .18, .2)),
    win: t => [392, 494, 587, 784].forEach((f, i) => tone(hitBus, t + i * .13, f, f, .35, .28, 'triangle')),
    lose: t => [330, 262, 196].forEach((f, i) => tone(hitBus, t + i * .2, f, f * .98, .4, .28, 'triangle'))
  };
  // 큰 타격음 때는 박자 악기를 잠깐 줄인다
  S.duck = t => { const g = beatBus.gain; g.cancelScheduledValues(t); g.setValueAtTime(on ? .8 : 0, t); g.linearRampToValueAtTime(on ? .3 : 0, t + .01); g.linearRampToValueAtTime(on ? .8 : 0, t + .28); };
  S.play = (name, dt, a) => { if (ac && on && ac.state === 'running') try { SND[name](S.at(dt || 0), a); } catch (e) { } };
  // 전투마다 악기가 하나씩 더해진다
  S.beat = (b, k, dt, T) => {
    S.play('buk', dt, k % 4 === 1 ? 1 : .68);
    if (b >= 1) { S.play('sogo', dt + T * .5, .7); if (k % 4 === 0) S.play('sogo', dt + T * .75, 1); }
    if (b >= 2) { if (k % 2 === 0) S.play('kkwaeng', dt, 1); if (k % 4 === 3) { S.play('kkwaeng', dt + T / 3, .5); S.play('kkwaeng', dt + T * 2 / 3, .7); } }
    const P5 = [294, 330, 392, 440, 494, 587], mel = [0, 2, 3, -1, 4, 3, 2, -1, 5, 4, 3, 2, 3, -1, 0, -1], n = mel[k % 16];
    if (b >= 3) { S.play(k % 2 ? 'jangDeep' : 'jangHigh', dt); if (k % 4 === 2) S.play('jangHigh', dt + T * .5); }
    if (b >= 4 && k % 8 === 1) S.play('jing', dt);
    if (b >= 5 && n >= 0 && (b < 8 || k % 32 < 16)) S.play('piri', dt, P5[n] * 2);
    if (b >= 6 && k % 8 === 5) S.play('nabal', dt);
    if (b >= 7) { const g2 = mel[(k * 3 + 2) % 16]; if (g2 >= 0) S.play('geo', dt, P5[g2] / 2); if (k % 2) S.play('geo', dt + T * .5, P5[0] / 2); }
    if (b >= 8 && k % 32 >= 16 && n >= 0) { S.play('tae', dt, P5[n] * 2); S.play('tae', dt + T * .5, P5[Math.min(5, n + 1)] * 2); }
  };
  window.Sound = S;
})();
