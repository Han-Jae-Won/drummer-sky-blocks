/* 음성 조작: 브라우저의 말 알아듣기를 쓴다. 알아들은 말을 명령 하나씩으로 바꿔 넘긴다. 소리를 저장하거나 따로 보내지 않는다(알아듣기는 브라우저가 한다) */
(function () {
  'use strict';
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const WORDS = {
    left: '왼쪽|왼|좌측|left', right: '오른쪽|오른|우측|right|write', turn: '돌려|돌리|돌아|회전|turn|rotate|spin', drop: '내려|내리|떨어|놓아|놔|drop|down', card: '카드|도움|도와|card|help',
    pause: '멈춰|멈추|쉬어|쉬자|그만|pause|stop|wait', go: '시작|이어|계속|좋아|다음|확인|알겠|start|continue|next|okay|ok|go', one: '첫|하나|일번|1번|first|one', two: '가운데|둘|두번|이번|2번|middle|second|two', three: '셋|세번|삼번|3번|third|three', hit: '둥|쳐|boom|hit|drum'
  };
  const RE = new RegExp(Object.entries(WORDS).map(([k, v]) => `(?<${k}>${v})`).join('|'), 'g');
  function parse(s) { // '왼쪽 왼쪽 돌려' → ['left', 'left', 'turn']
    const out = []; for (const m of s.toLowerCase().replace(/\s+/g, '').matchAll(RE)) out.push(Object.keys(m.groups).find(k => m.groups[k])); return out;
  }
  let rec = null, on = false, cb = null, state = null, used = [], fails = 0;
  function make() {
    rec = new SR(); const droid = /Android/i.test(navigator.userAgent); rec.lang = Lang.en ? 'en-US' : 'ko-KR'; rec.interimResults = true; rec.continuous = !droid; rec.maxAlternatives = 1; used = [];
    const t0 = Date.now();
    rec.onstart = () => { state('on'); };
    rec.onresult = e => { fails = 0; for (let i = e.resultIndex; i < e.results.length; i++) { const c = parse(e.results[i][0].transcript), n = used[i] || 0; for (let j = n; j < c.length; j++) cb(c[j]); used[i] = Math.max(n, c.length); } };
    rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { on = false; state('no'); } else if (e.error === 'audio-capture') { on = false; state('nomic'); } else if (e.error === 'language-not-supported' || e.error === 'network') { on = false; state('net'); } };
    rec.onend = () => { if (!on) return; if (Date.now() - t0 < 400 && ++fails > 6) { on = false; state('no'); return; } setTimeout(() => { if (on) try { make(); rec.start(); } catch (_) { on = false; state('no'); } }, 60); };
  }
  window.Voice = {
    parse, get on() { return on; }, can: !!SR,
    start(command, change) { cb = command; state = change; if (!SR) { state('none'); return; } on = true; fails = 0; try { make(); rec.start(); } catch (_) { on = false; state('no'); } },
    stop() { on = false; if (rec) { try { rec.abort(); } catch (_) {} } if (state) state('off'); }
  };
})();
