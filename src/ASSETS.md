# 소리 출처 (Sound sources)

게임에 쓴 소리는 모두 **CC0 1.0(퍼블릭 도메인)** 으로 공개된 녹음이다. 표시 의무는 없지만 고마운 마음으로 적는다.
자르고, 음높이와 크기를 맞추고, 몇 개는 겹쳐서 `snd/*.mp3` 네 묶음으로 만들었다(`tools/mksnd.py`).
우리 국악기를 그대로 녹음한 CC0 자료는 찾지 못했다. 그래서 가장 가까운 악기를 골라 썼다.

| 게임 속 자리 | 실제로 녹음된 악기·사물 | 출처 | 허락 |
|---|---|---|---|
| 가야금, 거문고 | 단짜인(베트남 가야금) | VCSL | CC0 |
| 해금 | 얼후(두 줄 현악기) | aliexpress-erhu (sfzinstruments) | CC0 |
| 양금 | 뜯는 프살테리움(쇠줄) | VCSL | CC0 |
| 아쟁 | 첼로 여러 대 | VSCO 2 CE | CC0 |
| 대금 | 테너 리코더 | VCSL | CC0 |
| 태평소 | 색셀로 | VCSL | CC0 |
| 나발, 낮은 울림 | 트롬본, 호른 | VSCO 2 CE | CC0 |
| 편경 | 핸드차임 | VCSL | CC0 |
| 북, 큰북, 작은북 | 손틀북, 통북, 큰북 | VCSL | CC0 |
| 장구 | 다르부카와 손틀북 | VCSL | CC0 |
| 징, 꽹과리, 바라, 방울 | 징, 브레이크 드럼, 심벌, 썰매 방울 | VCSL | CC0 |
| 병사 함성, 말, 화살, 새, 강물, 바람, 모닥불, 물 튀는 소리 | 실제 녹음 | OpenGameArt의 CC0 작가들 | CC0 |
| 밥 짓는 소리, 그릇 깨지는 소리 | 실제 녹음 | Freesound의 CC0 작가들(FSD50K) | CC0 |
| 돌, 나무, 주먹, 발소리, 천, 칼 | 실제 녹음 | Kenney | CC0 |
| 창 휘두르는 소리 | 실제 녹음 | Ben Burnes | CC0 |

- VCSL, VSCO 2 CE: Versilian Studios / Sam Gossner, https://github.com/sgossner/vcsl , https://github.com/sgossner/VSCO-2-CE (npm `@minicut/music-samples-1`, `-2` 1.0.0에서 받음)
- 얼후: https://github.com/sfzinstruments/aliexpress-erhu (npm `@kition/resource-instruments-fiddle`에서 받음)
- OpenGameArt, Freesound, Kenney: npm `game-sound-effects` 0.2.6에서 받음. 파일마다의 출처는 https://github.com/ChrisWu132/game-sfx 의 `more-sounds.json`
- Ben Burnes: npm `media-cut-workbench-sounds-sfx`에서 받음

녹음을 불러오지 못하면 `sound.js`가 계산해 만든 소리로 대신한다. 그림은 모두 `art.js`가 직접 그린다(가져온 그림 없음).
