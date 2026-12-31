# 머니 캐쳐 (Money Catcher)

[웹에서 플레이하기](https://toss-money-catcher.vercel.app/) · [버그 신고 및 피드백](https://github.com/JeongSunghan/toss-MoneyCatcher/issues/new)

2025년 토스 HTML5 with.넵튠 공모전 연습으로 시작한 픽셀 아케이드 게임입니다. 떨어지는 돈을 모으고 세금과 빚을 피하며 최고 금액에 도전하세요.

![머니 캐쳐 게임 소개](assets/share-v1.png)

## 게임 방법

- 화면을 누르거나 드래그하세요. 키보드는 ← → 또는 A, D를 누르고 있으면 이동합니다.
- 첫 세 개는 현금입니다. 돈이나 버프를 놓치면 하트가 줄고, 세금과 빚은 보유 금액을 깎습니다.
- 기본 3초 이내에 돈을 연속으로 받으면 콤보가 쌓입니다. 25, 50, 75, 100콤보에서 7초간 FEVER가 발동합니다.
- 모바일에서는 Ⅱ 버튼으로 멈춥니다. 플레이 중에는 페이지 스크롤을 막고 주소창이 움직이거나 잠시 포커스를 잃어도 게임을 계속합니다. 다른 앱이나 탭으로 전환해 페이지가 숨겨지면 자동으로 멈춥니다.
- PC에서는 Ⅱ 버튼, Space 또는 Esc로 멈출 수 있고 창이 포커스를 잃으면 자동으로 멈춥니다. 계속하기를 누르면 3초 후 재개합니다.
- 미국 주식 떡상은 3.5초 동안 현금을 5만원권으로 바꾸며 0.5초 간격으로 추가 지폐 6장을 생성합니다. 추가 지폐는 놓쳐도 하트가 줄지 않습니다.

## 로컬 실행과 검증

저장소 루트에서 다음 명령을 실행하고 [로컬 게임](http://localhost:8000/)을 엽니다.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

테스트는 별도의 임시 HTTP 서버와 Chromium 브라우저를 사용합니다. Python 가상 환경에서 실행할 수 있습니다.

```sh
python3 -m pip install playwright==1.55.0
python3 -m playwright install chromium
python3 tests/browser.py
```

- PC와 모바일 크기의 Chromium에서 튜토리얼, 시작, 조작, 일시정지, 주식 버프, 게임오버, 저장 실패와 재시작을 확인합니다.
- 월드 크기, 이동 속도, 초반 아이템 수, 레벨과 콤보 설정은 [js/config.js](js/config.js)에서 조정합니다.
- 관리자 함수는 localhost, 127.0.0.1, [::1]에서만 등록됩니다. 온라인 기록 검증에는 사용할 수 없습니다.

## 통계와 배포

- 이 브라우저의 페이지 로드 수는 `mc.visits`, 신규 게임 시작 수는 `mc.starts`로 집계합니다. 이어하기는 시작 수에 포함하지 않습니다. 순 방문자 수와는 다릅니다.
- 완료 기록은 `mc.stats`에 저장하며 기존 `mc.highscore`를 유지합니다. 브라우저에서 저장을 차단하면 탭을 닫거나 새로고침할 때 기록이 사라질 수 있습니다.
- 전체 방문자 집계는 미연결 상태입니다. 운영 도메인에 [Vercel Web Analytics](https://vercel.com/docs/analytics/quickstart)를 설정하고 전용 스크립트를 연결하면 `window.va`를 통해 `game_start`와 `game_over` 이벤트를 보냅니다. [사용자 지정 이벤트](https://vercel.com/docs/analytics/custom-events) 지원 여부와 대시보드 수신을 확인하세요.
- Vercel은 루트에서 정적 파일을 제공합니다. 배포 시 `index.html`의 CSS와 JS 쿼리 버전을 함께 변경합니다. 공유 주소는 canonical 태그에서 읽습니다.
- 배포 후 루트와 JS의 Cache-Control, 제외된 음원 경로의 404 응답 및 카카오톡 공유 미리보기를 확인하세요. 실제 기기의 소리, 터치 및 앱 전환도 점검하세요.

## 에셋 및 이용 조건

| 항목 | 출처와 조치 |
| --- | --- |
| Neo둥근모 | [공식 프로젝트](https://neodgm.dalgona.dev/)의 SIL OFL 1.1 적용. [저작권 고지와 라이선스](assets/font/OFL.txt)를 함께 배포합니다. |
| 캐릭터, 하트 | 저장소의 Canvas 캐릭터와 인라인 SVG 하트로 렌더링합니다. |
| 동전, 지폐, 세금, 빚 | 저장소의 [이미지 생성 도구](moneyAssets.html)와 대응하는 assets/money/ PNG 10개입니다. 원본 제작 경위와 별도 권리 조건은 상업 출시 전 확인이 필요합니다. |
| 공유 카드 | 게임의 캐릭터 렌더러, 화폐 이미지 및 Neo둥근모를 사용했습니다. |
| 효과음 | [js/sound.js](js/sound.js)에서 Web Audio로 직접 합성합니다. 배경 음악은 재생하지 않습니다. |
| 기존 MP3와 미사용 이미지 | 원본 출처와 재배포 조건이 확인되지 않아 [.vercelignore](.vercelignore)로 배포에서 제외합니다. 공개 GitHub 저장소와 기존 배포본에는 원본이 남아 있습니다. 다른 호스팅에 올릴 때도 같은 제외 규칙을 적용하세요. |

## 출시 후 검토

주간 랭킹, 일일 미션과 업적 화면, 스킨과 스테이지, 추가 버프와 디버프, 수익화는 추후 검토합니다.

## 👨‍💻 개발
게임은 순수 JavaScript, HTML5 Canvas, CSS로 제작되었습니다.

# 이용한 AI
- Perplexity : 아이디어 구상 및 기획, 에셋 검색 활용
- Claude : 구체적인 기획 방안 작성 및 피드백 내용 정리
- Chat GPT 5.1 / Gemini : 기본적인 코딩
