# 머니 캐쳐 · Money Catcher

**월급이 쏟아진다! 세금도 쏟아진다.**
하트 5개로 시작해 떨어지는 현금을 모으고 세금과 빚을 피하세요. 한 판에 얼마까지 모을 수 있을까요?

[**v1.2.6 미리보기에서 플레이**](https://toss-money-catcher-git-feat-money-435ae2-jeongsunghans-projects.vercel.app/) · [운영 사이트](https://toss-money-catcher.vercel.app/) · [버그 신고 및 피드백](https://github.com/JeongSunghan/toss-MoneyCatcher/issues/new)

[![머니 캐쳐 15초 예고편 보기. 노을 대교에서 월급을 받는 직장인, 세금과 빚, 머니 캐쳐 타이틀](docs/media/preview.jpg)](docs/media/Trailer-15s.mp4?raw=true)

**영상 보기** · [15초 게임 예고편](docs/media/Trailer-15s.mp4?raw=true) · [10초 숏폼 인트로](docs/media/Intro-10s.mp4?raw=true)

두 영상은 음악과 효과음이 들어간 세로형 홍보 영상입니다. 게임을 시작할 때는 [4컷 만화 ‘월급날 아침’](assets/payday.webp)이 나옵니다.

> 이 문서는 [개발 브랜치의 v1.2.6](https://github.com/JeongSunghan/toss-MoneyCatcher/pull/2)을 기준으로 합니다. 운영 사이트와 기능이 다를 수 있습니다.

## 첫 판 시작하기

**게임 입장 → 만화 넘기기 또는 Skip → GAME START** 순서로 진행하세요. 3초 뒤 게임이 시작되고 처음 세 개는 모두 현금입니다.

| 조작 | 모바일 | PC |
| --- | --- | --- |
| 이동 | 원하는 위치를 터치하거나 드래그 | ← → 또는 A · D 키를 길게 누르기 |
| 일시정지 | Ⅱ 버튼 | Ⅱ 버튼, Space 또는 Esc |
| 자동 정지 | 앱이나 탭을 바꿔 게임이 숨겨질 때 | 게임 창이 포커스를 잃을 때 |

모바일 주소창이 움직여도 플레이는 계속됩니다. **계속하기**를 누르면 3초 후 다시 시작하며, 멈춘 동안 생존 시간과 버프·디버프의 남은 시간은 유지됩니다.

### 무엇을 잡고, 무엇을 피할까?

| 아이템 | 받으면 | 놓치면 |
| --- | --- | --- |
| 현금 | 금액 증가, 콤보 누적 | 하트 1개 감소, 콤보 종료 |
| 버프 | 아이템별 효과 발동 | 하트 1개 감소, 콤보 종료 |
| 세금·빚 | 보유액 차감, 하트 1개 감소, 콤보 종료 | 안전 |
| 고정지출 영수증 | 보유액 5% 차감, 콤보 종료 | 안전 |

기본적으로 3초 안에 다음 돈을 받으면 콤보가 이어집니다. 25·50·75·100콤보에서 배수가 각각 1.25·1.5·1.75·2배로 오릅니다. 각 구간에 도달하면 **7초간 FEVER**가 발동해 디버프가 사라지고 현금 획득액이 추가로 2배가 됩니다.

## 레벨과 스테이지

![왼쪽부터 출근길, 한강 공원, 노을 대교, 심야 금융가, 황금 새벽](docs/stages.png)

| 레벨 | 배경 | 해당 구간 진입 금액 |
| --- | --- | ---: |
| 1–2 | 출근길 | 0원 |
| 3–4 | 한강 공원 | 30,000원 |
| 5–6 | 노을 대교 | 150,000원 |
| 7–9 | 심야 금융가 | 600,000원 |
| 10 | 황금 새벽 | 3,000,000원 |

표의 각 구간에 진입하면 배경이 1.2초에 걸쳐 바뀌고 오른쪽 아래에 지명이 잠시 뜹니다. 감점돼도 이전 스테이지로 돌아가지 않습니다. 생존 30초와 70초에는 레벨과 별개로 아이템 낙하와 생성이 빨라집니다.

### 버프 5종

| 게임 속 표시 | 이름 | 효과 |
| --- | --- | --- |
| 퇴근 | 조기퇴근 | **LV 3–7 한정**. 하트 최대 2개 회복. 5개일 때 받으면 보너스 하트 1개 |
| 보호 | 안심 보험 | 8초 안에 세금이나 빚을 한 번 막고 콤보 유지 |
| 연차 | 연차 | 3초 무적 |
| 반차 | 반차 | 1.5초 무적 |
| 떡상 | 미국 주식 떡상 | 3.5초간 현금이 5만 원권으로 변환. 0.5초마다 추가되는 지폐 6장은 놓쳐도 안전 |

**LV 8부터 조기퇴근은 나오지 않습니다.** 전환 순간 떨어지던 조기퇴근은 페널티 없이 사라집니다. 기존 하트와 나머지 네 버프의 등장 확률은 그대로 유지됩니다.

![금색 연차, 하늘색 반차, 민트색 보험과 보호막 중첩 예시](docs/barriers.png)

연차와 반차는 감점, 건물 충돌, 돈이나 버프를 놓쳤을 때의 피해를 막습니다. 무적이나 FEVER 중에 세금·빚을 받아도 보험은 소모되지 않습니다.

### 디버프 대처법

- **FOMO 증후군**에 걸리면 현금처럼 보이는 세금과 빚이 잠깐씩 정체를 드러냅니다. 깜빡이는 순간을 확인하세요.
- **부동산 폭등**이 시작되면 바닥의 경고 구역을 벗어나세요. 건물에 맞으면 하트 1개를 잃고 밀려나며 0.5초간 무적이 됩니다.
- **카페인 부족** 상태에서는 4초간 이동 속도가 평소의 55%로 줄어듭니다. 미리 움직이세요.

**TUTORIAL**에서 버프 5종과 디버프 15종의 아이콘과 효과를 확인할 수 있습니다. **꾸미기 → 효과 줄이기**를 켜면 야근 모드에서도 화면이 보이고 FOMO 위장 아이템에 빨간 표시가 남습니다.

## 미션과 기록

- **오늘 미션** 3개를 하루 안에 완료하면 게임 종료 후 골드 의상이 열립니다. 미션은 한국 시간 자정에 갱신됩니다.
- **꾸미기**에서 직장인과 고양이 대리, 네이비·민트·골드 의상을 고를 수 있습니다.
- **기기 주간 랭킹**은 이 브라우저의 상위 10개 기록을 보여 줍니다. 매주 월요일 0시(한국 시간)에 새로 시작합니다. 업적 14개와 해금한 의상은 유지되지만 브라우저 데이터를 지우면 사라집니다.
- **온라인 주간 랭킹**은 서버에 Redis가 연결된 환경에서만 사용할 수 있습니다. 참여를 켜면 다음 판부터 익명 별칭과 최고 금액을 등록합니다. 서버 연결이 끊겨도 기기 기록은 계속 사용할 수 있습니다.

## 개발자 가이드

2025년 토스 HTML5 with.넵튠 공모전 연습으로 시작한 프로젝트입니다. HTML5 Canvas, CSS, JavaScript로 구현했으며 별도 빌드 없이 실행할 수 있습니다.

[버전별 변경 내역](docs/changelog.md) · [백업 및 복구](docs/versions.md) · [픽셀 게임 사례와 배경 비교](docs/pixel-2026.md)

### 로컬 실행

저장소 루트에서 다음 명령을 실행한 뒤 [로컬 게임](http://127.0.0.1:8000/)을 엽니다. 정적 서버에서는 기기 랭킹을 사용할 수 있습니다.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

| 수정할 내용 | 주요 파일 |
| --- | --- |
| 게임 진행, 충돌, 튜토리얼 | [game.js](game.js) · [index.html](index.html) · [style.css](style.css) |
| 레벨, 등장 확률, 버프·디버프 | [config.js](js/config.js) · [items.js](js/items.js) · [buffs.js](js/buffs.js) · [debuffs.js](js/debuffs.js) |
| 캐릭터, 배경, 피격 효과 | [agent.js](js/agent.js) · [render.js](js/render.js) · [fx.js](js/fx.js) · [challenges.js](js/challenges.js) |
| 기록, 미션, 랭킹 | [stats.js](js/stats.js) · [hub.js](js/hub.js) · [weekly.js](js/weekly.js) · [서버 API](api/weekly.js) |

<details>
<summary>자동 테스트 실행</summary>

Node.js로 아이템 확률과 디버프 동작을 확인합니다. 브라우저 테스트는 별도 임시 HTTP 서버를 시작하며 PC와 모바일 화면 크기에서 조작, 일시정지, 튜토리얼, 기록 복구 등을 검증합니다.

```sh
node tests/challenges.js
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install playwright==1.55.0
python3 -m playwright install chromium
python3 tests/browser.py
```

주간 랭킹 테스트에는 Docker가 필요합니다. 아래 명령은 테스트 전용 Redis 컨테이너를 만들고 테스트가 끝나면 제거합니다.

```sh
docker run --detach --name mc-redis redis:7-alpine
node tests/weekly.js
docker rm -f mc-redis
```

[GitHub Actions 테스트 구성](.github/workflows/game-test.yml)

</details>

<details>
<summary>온라인 주간 랭킹 설정과 기록 보존</summary>

정적 서버나 Redis 미설정 상태에서도 기기 기록은 동작합니다. Vercel 프로젝트에 [Upstash Redis REST](https://upstash.com/docs/redis/features/restapi)의 `UPSTASH_REDIS_REST_URL`과 `UPSTASH_REDIS_REST_TOKEN`을 서버 환경 변수로 설정한 뒤 다시 배포합니다. 토큰은 저장소와 클라이언트에 넣지 않습니다. 미리보기와 운영 환경은 별도 DB 사용을 권장합니다.

온라인 탭은 조회만 하며 참여를 켜면 다음 게임부터 시작과 결과를 전송합니다. 브라우저 쿠키는 14일간 유지되고 공개 별칭은 매주 바뀝니다. 한 별칭당 최고 점수를 보존하며 최대 100명 중 상위 10명을 표시합니다. 순위 키는 최종 등록 14일 뒤 만료됩니다. 참여를 꺼도 기존 기록은 남습니다.

3초 미만, 0점, 시작 후 2시간 초과, 주를 넘긴 게임은 온라인 등록에서 제외됩니다. 일회성 티켓과 분당 요청 제한, 시간 및 점수 범위 검사를 적용합니다. 서버가 게임 전체를 재현하지 않으므로 조작된 점수를 완전히 걸러낼 수 없습니다. 경품 제공 기준으로 사용하지 마세요.

</details>

<details>
<summary>통계와 Vercel 배포</summary>

- 이 브라우저의 페이지 로드 수는 `mc.visits`, 신규 게임 시작 수는 `mc.starts`로 집계합니다. 이어하기는 시작 수에 포함하지 않습니다. 순 방문자 수와는 다릅니다.
- 완료 기록은 `mc.stats`에 저장하며 기존 `mc.highscore`를 유지합니다. 브라우저에서 저장을 차단하면 탭을 닫거나 새로고침할 때 기록이 사라질 수 있습니다.
- 운영 도메인에 [Vercel Web Analytics](https://vercel.com/docs/analytics/quickstart)를 설정하고 전용 스크립트를 연결하면 `window.va`를 통해 `game_start`와 `game_over` 이벤트를 보냅니다. [사용자 지정 이벤트](https://vercel.com/docs/analytics/custom-events) 지원 여부와 대시보드 수신을 확인하세요.
- Vercel은 루트에서 정적 파일을 제공합니다. 배포 시 `index.html`의 CSS와 JS 쿼리 버전을 함께 변경합니다. 공유 주소는 canonical 태그에서 읽습니다. `docs/`의 홍보 영상은 게임 배포에서 제외합니다.
- 배포 후 루트와 JS의 Cache-Control, 제외된 음원 경로의 404 응답 및 카카오톡 공유 미리보기를 확인하세요. 실제 기기의 소리, 터치 및 앱 전환도 점검하세요.
- 관리자 함수는 로컬 개발 환경에서만 등록됩니다.

</details>

## 에셋 및 이용 조건

| 항목 | 출처와 조치 |
| --- | --- |
| Neo둥근모 | [공식 프로젝트](https://neodgm.dalgona.dev/)의 SIL OFL 1.1 적용. [저작권 고지와 라이선스](assets/font/OFL.txt)를 함께 배포합니다. |
| 캐릭터, 하트 | 저장소의 Canvas 캐릭터와 인라인 SVG 하트로 렌더링합니다. |
| 동전, 지폐, 세금, 빚 | [Canvas 픽셀 그래픽](js/render.js)으로 직접 그립니다. 기존 화폐 PNG와 공유 카드 v1은 배포에서 제외합니다. |
| 공유 카드 | 게임의 캐릭터 렌더러, 새 화폐 렌더러 및 Neo둥근모를 사용했습니다. |
| 효과음 | [js/sound.js](js/sound.js)에서 Web Audio로 직접 합성합니다. |
| 기존 MP3와 미사용 이미지 | 원본 출처와 재배포 조건이 확인되지 않아 [.vercelignore](.vercelignore)로 배포에서 제외합니다. 공개 GitHub 저장소와 기존 배포본에는 원본이 남아 있습니다. 다른 호스팅에 올릴 때도 같은 제외 규칙을 적용하세요. |
| 게임 배경 음악 | [Byte Lanterns Chiptune Loops](https://sheetwise.itch.io/byte-lanterns-chiptune-loops) · Sheetwise Studio · [CC0 1.0](assets/bgm/LICENSE.txt) · [제작자 문서](assets/bgm/README.txt) |
| 한강 야경과 프롤로그 | Higgsfield로 생성한 이미지입니다. 게임 속 스테이지 배경은 Canvas로 그립니다. |
| 홍보 영상 | 게임 그래픽과 Higgsfield 생성 장면을 편집했습니다. 영상용 음악과 효과음은 Sound 및 게임 효과음으로 제작했습니다. |

### 제작에 활용한 도구

- Perplexity와 Claude로 아이디어와 에셋을 조사하고 기획을 정리했습니다.
- ChatGPT 5.1, Gemini, Codex를 코딩과 테스트에 활용했습니다.
