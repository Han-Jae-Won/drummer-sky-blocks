/* 개발용 조절판과 시험 손잡이. 완성판에는 넣지 않는다.
   쓰는 법: 시험 도구가 app.js보다 먼저 이 파일을 넣는다. 화면에서는 백틱(`) 키로 연다. */
(function () {
  const SL = [['speed', '박자 빠르기', .6, 1.6, .05], ['win', '성공 범위', .5, 1.6, .05], ['shake', '화면 흔들림', 0, 2, .1], ['stop', '멈칫(프레임)', 0, 8, 1], ['lag', '탭 늦음 보정', -.1, .25, .01], ['bounce', '바닥 빛', 0, 1, 1]], WA = [['depth', '물 깊이 색'], ['mirror', '물 반사'], ['caustic', '물결빛'], ['foam', '물 거품']];
  window.__dev = A => {
    window.__game = A; let keep = null; const d = document.createElement('div'); document.body.append(d);
    d.style.cssText = 'position:fixed;right:8px;top:8px;width:min(310px,calc(100vw - 16px));background:#26282a;color:#f4f4f1;border-radius:10px;padding:12px;display:none;font-size:14px;gap:7px;z-index:5';
    const use = v => { Object.assign(A.tune, v); A.store.set('bk-tune', A.tune); const o = A.T; A.setTempo(); A.gt *= A.T / o; };
    const draw = () => {
      const f = A.fps, ms = f.reduce((a, x) => a + x[0], 0) / f.length, w = f.map(x => x[1]).sort((a, b) => a - b)[f.length * .95 | 0];
      d.innerHTML = `<b>조절판 · ${(1 / ms).toFixed(0)}프레임, 그리기 ${w.toFixed(1)}ms</b>` + SL.map(([k, n, a, b, s]) => `<label style="display:grid;grid-template-columns:7.5em 1fr 3em">${n}<input data-k="${k}" type="range" min="${a}" max="${b}" step="${s}" value="${A.tune[k]}"><span>${A.tune[k]}</span></label>`).join('') + WA.map(([k, n]) => `<label><input data-w="${k}" type="checkbox"${Art.WATER[k] ? ' checked' : ''}> ${n}</label>`).join('') + `<button id="ab">${keep ? '내 값으로' : '처음 값과 비교'}</button><button id="sv">저장 1</button><button id="ld">불러오기 1</button>`;
      d.querySelectorAll('[data-k]').forEach(e => e.oninput = () => { use({ [e.dataset.k]: +e.value }); e.nextElementSibling.textContent = e.value; });
      d.querySelectorAll('[data-w]').forEach(e => e.onchange = () => { Art.WATER[e.dataset.w] = +e.checked; A.redraw(); });
      d.querySelector('#ab').onclick = () => { const k = keep; keep = k ? null : Object.assign({}, A.tune); use(k || A.BASE); draw(); }; d.querySelector('#sv').onclick = () => A.store.set('bk-pre', A.tune); d.querySelector('#ld').onclick = () => { use(A.store.get('bk-pre') || {}); draw(); };
    };
    addEventListener('keydown', e => { if (e.key === '`' && A.G) { const on = d.style.display === 'none'; d.style.display = on ? 'grid' : 'none'; if (on) draw(); } });
  };
})();
