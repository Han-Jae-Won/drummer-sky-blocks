# 실제 녹음을 다듬어 소리 묶음(MP3) 네 개와 자리표(snd/map.js)를 만든다. 실행: python3 -I tools/mksnd.py <출력 폴더>
import subprocess, sys, json, glob, os, numpy as np
SR = 44100; OUT = sys.argv[1]
V = '/home/user/sgossner/vcsl/'; P = '/tmp/smp/p*/package/**/'; G = '/tmp/smp/sfx/game-sound-effects/package/public/sounds/'; M = '/tmp/smp/sfx/media-cut-workbench-sounds-sfx/package/audio/'; ER = '/tmp/smp/fid/package/instruments/fiddle/'
used = set(); cache = {}
def find(p):
    if p.startswith('/'): r = glob.glob(glob.escape(p) if '**' not in p else p, recursive=True)
    elif p[:2] in ('g:', 'm:'): r = glob.glob({'g': G, 'm': M}[p[0]] + p[2:] + '.*')
    elif p.startswith('p:'): r = glob.glob(P + p[2:] + '.wav', recursive=True)
    else: r = glob.glob(V + '*/*/' + p + '.*')
    assert r, p; return sorted(r)[0]
def load(p):
    p = find(p); used.add(p)
    if p not in cache: cache[p] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(np.float64)
    return cache[p]
def onset(x, k=.06):  # 소리가 시작하는 곳(앞 무음 제거)
    a = np.abs(x); i = int(np.argmax(a > a.max() * k)); return max(0, i - 40)
def filt(x, hp=0, lp=0):
    if not hp and not lp: return x
    n = len(x); X = np.fft.rfft(x, n + 4096); f = np.fft.rfftfreq(n + 4096, 1 / SR); g = np.ones_like(f)
    if hp: g *= 1 / np.sqrt(1 + (hp / np.maximum(f, 1)) ** 6)
    if lp: g *= 1 / np.sqrt(1 + (f / lp) ** 6)
    return np.fft.irfft(X * g)[:n]
def L(p, dur, rate=1, gain=1, at=0, start=None, hp=0, lp=0, fade=.35, fin=0, cut=.06):  # 한 겹: 잘라서 빠르기를 바꾸고 끝을 서서히 줄인다
    x = load(p); s = onset(x, cut) if start is None else int(start * SR); x = x[s:s + int(dur * rate * SR) + 2]
    if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    x = filt(x, hp, lp)[:int(dur * SR)]; x = x / (np.abs(x).max() or 1) * gain; n = len(x); k = int(n * fade); x[n - k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    if fin: m = int(fin * SR); x[:m] *= np.linspace(0, 1, m) ** 1.5
    return np.concatenate([np.zeros(int(at * SR)), x])
def mix(*ls, drive=0, peak=.9):
    y = np.zeros(max(map(len, ls)))
    for l in ls: y[:len(l)] += l
    if drive: y = np.tanh(y / np.abs(y).max() * drive)
    return y / np.abs(y).max() * peak
def f0(x, guess):  # 이름에 적힌 음 둘레에서 실제 높이를 잰다(자기상관, 세 곳의 가운데 값)
    r = []
    for t in (.12, .3, .5):
        q = x[int(t * SR):int(t * SR) + 16384]; q = q - q.mean(); a = np.fft.irfft(np.abs(np.fft.rfft(q, 65536)) ** 1.2); lo, hi = SR / guess / 1.16, SR / guess * 1.16; j = int(lo) + int(a[int(lo):int(hi) + 2].argmax()); u, v, w = a[j - 1:j + 2]; r.append(SR / (j + .5 * (u - w) / (u - 2 * v + w)))
    return float(np.median(r))
N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
mid = lambda s, o=0: 440 * 2 ** ((N[s[:-1]] + 12 * (int(s[-1]) + 1 + o) - 69) / 12)
BK = {'tune': [], 'drum': [], 'fx': [], 'amb': []}
add = lambda bank, name, x, rel=1, grp='': BK[bank].append((name, x, rel, grp))
def rms(x, t=.07): # 같은 악기 안에서 크기를 맞춘다
    n = min(len(x), int(.35 * SR)); return x * (t / np.sqrt((x[:n] ** 2).mean()))
def lev(x, t): x = rms(x, t); p = np.abs(x).max(); return x if p < .95 else x * .95 / p

# ---------- 가락 악기 ----------
DT = 'Dan Tranh/'
for n in 'B1 D#2 F#2 G#2 B2 D#3 F#3 G#3 B3 C#4 D#4 F#4 G#4 B4'.split():
    p = DT + f'Normal/{n}_f_1'; x = load(p); s = onset(x); add('tune', 'gaya', lev(L(p, 1.7, fade=.5), .13), f0(x[s:], mid(n, 1)) / 220)
for n in 'B1 F#2 B2 F#3 G#3 B3 D#4 F#4'.split():
    p = DT + f'Vibrato/{n}_vib_ff_1'; x = load(p); s = onset(x); add('tune', 'gaya', lev(L(p, 2.1, fade=.45), .13), f0(x[s:], mid(n, 1)) / 220, 'v')
for n in 'B1 D#2 F#2'.split():
    p = DT + f'Normal/{n}_ff_1'; x = load(p); s = onset(x); add('tune', 'geo', lev(mix(L(p, 1.6, .5 if n == 'B1' else .5, fade=.5, lp=2600), L('Frame Drum/HDrumS_HitMuted_v3_rr1_Sum', .12, .9, .18)), .15), f0(x[s:], mid(n, 1)) * .5 / 110)
for n in 'A#3 C4 E4 G#4 A#4 D5 F#5'.split():
    p = glob.glob(V + f'*/*/Psaltery*/Pluck/*_{n}_*')[0]; x = load(p); s = onset(x); add('tune', 'yang', lev(L(p, 1.5, fade=.5), .1), f0(x[s:], mid(n, 1)) / 440)
Z = json.load(open(ER + 'fiddle.json'))['zones']; er = ER + 'fiddle.opus'; seen = set()
for z in Z:
    r = int(z['root'])
    if r % 2 == 0 and r not in seen and 60 < r < 84:
        seen.add(r); k = SR / 48000; x = L(er, 1.55, start=z['start'] / 48000, fade=.35); add('tune', 'hae', lev(x, .12), f0(load(er)[int(z['start'] * k):], 440 * 2 ** ((r - 69) / 12)) / 440)
for n in 'C1 E1 G1 B1 D2'.split(): # 첼로 여러 대: 아쟁 자리
    p = f'/tmp/smp/p2/package/'; q = [f for f in glob.glob(P + f'susvib_{n}_v3_1.wav', recursive=True)][0]; x = load(q); s = onset(x); add('tune', 'ajaeng', lev(L(q, 3.0, fade=.35, fin=.03), .13), f0(x[s + 8000:], mid(n, 1)) / 110)
for n in 'D3 F#3 A3 C4 E4 G4 A4'.split():
    p = f'Baroque Tenor Recorder/SusVib/TenRecorder_SusVib_{n}_rr1_Main'; x = load(p); s = onset(x); add('tune', 'dae', lev(L(p, 1.5, fade=.3), .11), f0(x[s:], mid(n, 1)) / 440)
for n in 'D3 F#3 A#3 D4 F#4 A#4'.split():
    p = f'Saxello/Vibrato/BrettSaxello_SusVB_MainSpirit_{n}_vl2_rr1'; x = load(p); s = onset(x); add('tune', 'tae', lev(L(p, 1.1, fade=.35, hp=350), .13), f0(x[s:], mid(n, 1)) / 440)
for n in 'A#1 D2 F2'.split(): # 트롬본: 나발 자리
    q = glob.glob(P + f'tenortbn_sus_{n}_v3_1.wav', recursive=True)[0]; x = load(q); s = onset(x); add('tune', 'nabal', lev(L(q, 1.3, fade=.35), .15), f0(x[s + 4000:], mid(n, 1)) / 147)
for n in 'G1 C2 F2'.split(): # 호른: 낮게 깔리는 소리
    c = glob.glob(P + f'MOHorn_sus_{n}_v2_1.wav', recursive=True) or glob.glob(P + f'MOHorn_sus_{dict(C2="D2").get(n, n)}_v2_1.wav', recursive=True); n = os.path.basename(c[0]).split('_')[2]; x = load(c[0]); s = onset(x); add('tune', 'choir', lev(L(c[0], 2.8, fade=.35, fin=.06), .12), f0(x[s + 8000:], mid(n, 1)) / 110)
for n in 'C5 E5 G#5 C6'.split():
    p = f'Hand Chimes/sus_{n}_r01_main'; x = load(p); s = onset(x); add('tune', 'bell', lev(L(p, 1.2, fade=.5), .12), f0(x[s:], mid(n, 1)) / 1318)
# ---------- 북과 쇠 ----------
for i, (a, b) in enumerate([('v3_rr1', 'v4_rr1'), ('v3_rr2', 'v4_rr2')]):
    add('drum', 'buk', mix(L(f'Frame Drum/HDrumL_Hit_{a}_Sum', .9, 1.05, 1, fade=.6), L(f'Tom 2/Mallet/TomL_HitM_{b}_Mid', .6, 1.1, .7, fade=.6), L('Darbuka/Darbuka_2_hit_vl2_rr1', .1, .7, .22), drive=1.6))
    r = i + 1; add('drum', 'daego', mix(L(f'Bass Drum 1/BDrumNew_hit_v7_rr{r}_Sum', 1.7, .95, 1, fade=.6), L(f'Frame Drum/HDrumL_Hit_{a}_Sum', 1.2, .72, .6, fade=.6), L(f'Tom 2/Mallet/TomL_HitM_{b}_Mid', .8, .8, .5), drive=1.5))
    add('drum', 'sogo', mix(L(f'Frame Drum/HDrumS_Hit_{a}_Sum', .5, 1.35, 1, fade=.6), L(f'Frame Drum/HDrumS_HitMuted_{a}_Sum', .15, 1.3, .3)))
    add('drum', 'gung', mix(L(f'Darbuka/Darbuka_1_hit_vl2_rr{r}', .6, .72, 1, fade=.5), L(f'Frame Drum/HDrumL_HitMuted_{a}_Sum', .4, .9, .6)))
    add('drum', 'deok', mix(L(f'Darbuka/Darbuka_2_hit_vl2_rr{r}', .3, 1.1, 1), L(f'Darbuka/Darbuka_4_hit_vl2_rr{r}', .25, 1.2, .5)))
    add('drum', 'rim', mix(L(glob.glob(V + f'*/*/Tom 2/**/TomL_rimS_v4_rr{r}_Mid.wav', recursive=True)[0], .22, 1.25, 1), L('p:wood_click_f_rr%d' % r, .12, .8, .6)))
    add('drum', 'kkwaeng', mix(L(glob.glob(V + '*/*/Brake Drum/BrakeDrum1_Hammer_v3*')[0], .3, .75 + i * .02, .35), L('Gong 1/gong_fff', .8, 2.7 + i * .06, 1, hp=500, fade=.7)))
    add('drum', 'bang', L(f'Sleigh Bells/Sleighbells_Hit_rr{r}_Mid', .35, 1, .9, fade=.7))
add('drum', 'jing', mix(L('Gong 1/gong_f', 4.2, 1, 1, fade=.6)))
add('drum', 'crash', mix(L('Clash Cymbals 1/cymbal_crash1_mf1', 2, 1, 1, fade=.7)))
add('drum', 'rise', mix(L('Suspended Cymbal 1/susCymb1_cresc_1.5s', 1.5, 1.15, 1, start=.1, fade=.06, fin=.2)))
# ---------- 효과음 ----------
add('fx', 'swish', mix(L('m:001*', .34, 1, 1), L('g:rpg-audio/knifeSlice', .3, 1, .35, at=.06)))
add('fx', 'swish', mix(L('m:002*', .42, 1.1, 1), L('g:rpg-audio/knifeSlice2', .3, 1, .35, at=.08)))
add('fx', 'clop', mix(*[L('p:wood_click_f_rr%d' % (1 + i % 2), .09, .5 + .05 * (i % 2), g, at=t) for i, (t, g) in enumerate([(0, 1), (.09, .7), (.2, .9), (.29, .6)])], *[L(f'g:impact-sounds/footstep_grass_00{i}', .1, 1, .35, at=t) for i, t in enumerate([0, .09, .2, .29])]))
add('fx', 'neigh', mix(L('g:opengameart/horse-1', 1.0, 1.05, 1, start=.2, fade=.4, fin=.05)))
add('fx', 'clank', mix(L('g:opengameart/clang-4', .22, 1, .8), L(glob.glob(V + '*/*/Anvil/Anvil_Hit3_v3*')[0], .55, .8, .6, fade=.7), L('g:rpg-audio/drawKnife2', .4, 1, .45)))
add('fx', 'clank', mix(L('g:opengameart/clang-4', .22, .9, .8), L(glob.glob(V + '*/*/Anvil/Anvil_Hit2_v3*')[0], .5, .85, .5, fade=.7), L('g:rpg-audio/drawKnife3', .4, 1, .45)))
add('fx', 'twang', mix(L(DT + 'Normal/G#2_ff_1', .22, .8, .8, fade=.8, lp=1800), L('g:opengameart/arrow-1', .55, 1, 1, at=.03, fade=.6)))
add('fx', 'flap', mix(L('g:rpg-audio/cloth1', .4, 1, .8), L('g:rpg-audio/cloth4', .38, .9, 1, at=.14), L('g:rpg-audio/cloth2', .3, 1, .6, at=.32)))
add('fx', 'cook', mix(L('g:freesound/frying_sizzle-2', .95, 1, .6, fade=.6, fin=.05), L('g:rpg-audio/metalPot1', .6, 1.1, 1)))
add('fx', 'paper', mix(L('g:opengameart/page_turn-1', .5, 1.2, 1)))
add('fx', 'knock', mix(L('g:opengameart/wood_chop-2', .19, 1, 1), L('g:opengameart/wood_chop-4', .24, .9, 1, at=.13)))
for i in (0, 1, 3): add('fx', 'tile', mix(L(f'g:impact-sounds/impactMining_00{i}', .3, 1.5, 1, fade=.6), L('g:freesound/porcelain-1', .1, .7, .2), L(f'g:impact-sounds/impactPlank_medium_00{i}', .2, 1.2, .5), drive=1.3))
add('fx', 'thud', mix(L('g:impact-sounds/impactSoft_heavy_000', .4, 1, .8), L('g:impact-sounds/impactPunch_medium_003', .3, .9, 1)))
cr = 'g:opengameart/crowd-1'
def crowd(st, r, d=1.25): # 병사들 함성: 실제 군중 소리를 셋 겹쳐 터지듯 올렸다 내린다
    t = np.linspace(0, d, int(d * SR)); e = np.minimum(1, t / .07) * np.exp(-np.maximum(0, t - .45) / .3); y = mix(L(cr, d, r, 1, start=st, hp=220, fade=.05), L(cr, d, r * .84, .9, start=st + 3.1, hp=180, fade=.05), L(cr, d, r * 1.12, .6, start=st + 6.3, hp=250, fade=.05)); n = min(len(y), len(e)); return mix(y[:n] * e[:n], drive=1.5)
for st, r in ((1.2, .95), (3.9, 1.02), (6.0, .9)): add('fx', 'shout', crowd(st, r))
for i in (1, 5): add('fx', 'boom', mix(L(f'g:opengameart/ground_slam-{i}', .45, .95, .9, fade=.6), L('Bass Drum 1/BDrumNew_hit_v7_rr1_Sum', .9, 1.05, .9, fade=.7), L('g:impact-sounds/impactPunch_heavy_001', .4, 1, .7), drive=1.8))
add('fx', 'shatter', mix(L('g:impact-sounds/impactMining_000', .9, .9, 1, fade=.6), L('g:impact-sounds/impactMining_003', .8, 1.1, .8, at=.06), L('g:freesound/porcelain-2', .7, .8, .5, at=.03), L('g:freesound/porcelain-4', .7, .9, .5, at=.14), L('g:impact-sounds/impactMining_004', .6, 1.4, .5, at=.24), drive=1.4))
add('fx', 'ouch', mix(L('g:impact-sounds/impactPunch_heavy_001', .5, 1, 1), L('g:opengameart/clang-4', .15, .7, .25)))
add('fx', 'ouch', mix(L('g:impact-sounds/impactPunch_heavy_003', .45, 1, 1), L('g:rpg-audio/cloth1', .3, 1, .3)))
add('fx', 'whiz', mix(L('g:opengameart/arrow-1', .7, 1, 1, fade=.6)))
for i in (2, 5): add('fx', 'splash', mix(L(f'g:opengameart/splash-{i}', .6, .9, 1)))
for i in range(5): add('fx', 'step', L(f'g:impact-sounds/footstep_grass_00{i}', .16, 1, .8, fade=.6))
# ---------- 장소 소리: 끝과 처음이 이어지는 8초 고리 ----------
def loop(*ls):
    D = 8; X = 1; y = np.zeros(int((D + X) * SR))
    for p, g, st, r in ls:
        x = load(p); x = np.tile(x[int(st * SR):], 6)[:int((D + X) * r * SR) + 2]; x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)[:len(y)]; x = x / np.sqrt((x ** 2).mean()) * g; y[:len(x)] += x
    n = D * SR; e = X * SR; k = np.linspace(0, 1, e); z = y[:n].copy(); z[:e] = z[:e] * np.sqrt(k) + y[n:n + e] * np.sqrt(1 - k); return z / np.abs(z).max() * .9
add('amb', 'amb0', loop(('g:opengameart/forest-1', 1, .5, 1), ('g:opengameart/wind-4', .5, 2, 1)))
add('amb', 'amb1', loop(('g:opengameart/water_flow-2', 1, 0, .9), ('g:opengameart/wind-4', .35, 4, 1)))
add('amb', 'amb2', loop(('g:opengameart/wind-4', 1, 5, .85), ('g:opengameart/campfire-1', .8, 1, 1)))
# ---------- 묶기: 맨 앞 0.1초에 짧은 표시음을 두어 기기마다 다른 MP3 앞 여백을 잰다 ----------
mp = {}
for b, it in BK.items():
    parts = [np.zeros(int(.4 * SR))]; parts[0][int(.1 * SR)] = .9; parts[0][int(.1 * SR) + 1] = -.9; pos = len(parts[0]); rows = []
    for name, x, rel, g in it:
        x = np.clip(x, -.98, .98); rows.append([name, round(pos / SR, 5), round(len(x) / SR, 4), round(float(rel), 5)] + ([g] if g else [])); gap = np.zeros(int(.06 * SR)); parts += [x, gap]; pos += len(x) + len(gap)
    y = np.concatenate(parts + [np.zeros(SR // 10)]).astype(np.float32); f = f'{OUT}/{b}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', {'tune': '80k', 'drum': '112k', 'fx': '96k', 'amb': '64k'}[b], f], input=y.tobytes(), check=True); mp[b] = rows; print(b, len(it), '개', round(len(y) / SR, 1), '초', os.path.getsize(f) // 1024, 'KB')
    if b == 'tune': print(' '.join(f'{r[0]}:{r[3]:.3f}' for r in rows))
open(OUT + '/map.js', 'w').write('/* 소리 자리표: 이름, 시작(초), 길이(초), 기준 높이에 견준 비율, 갈래. tools/mksnd.py가 만든다 */\nwindow.SND_MAP = ' + json.dumps(mp, ensure_ascii=False).replace('], [', '],\n[') + ';\n')
open('/tmp/an/used.txt', 'w').write('\n'.join(sorted(used)))
