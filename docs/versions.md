# 머니 캐쳐 버전별 복구 지점

각 브랜치는 해당 버전의 코드와 에셋을 그대로 가리킵니다. 운영 배포 여부와는 별개입니다. 브랜치가 나중에 이동하더라도 아래 커밋 ID로 원본을 확인할 수 있습니다.

| 백업 브랜치 | 커밋 | 주요 내용 |
| --- | --- | --- |
| [backup/main-before-v1](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/main-before-v1) | [44ed5fac](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/44ed5facb9050c2a81a96ef76e906fa294296551) | 출시 수정 전 main |
| [backup/v1.0](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/v1.0) | [427dabad](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/427dabad32ec6b4a14a30d2199541d6fb557eaa5) | 시작·종료, 저장 및 모바일 일시정지 수정 |
| [backup/v1.1](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/v1.1) | [93999cf7](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/93999cf71a111835165fad9809b241b993ee015e) | 미션, 업적, 스테이지, 주간 랭킹 |
| [backup/v1.2](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/v1.2) | [422722b2](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/422722b2c23e7ce24d229f49a01b6914753a2b7f) | 디버프 개편, 연차·반차와 픽셀 그래픽 |
| [backup/v1.2.1](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/v1.2.1) | [3f1a8d09](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/3f1a8d09a23bca4ac07d08d1e66a277f82ed3bf0) | Byte Lanterns 배경 음악 |
| [backup/v1.2.2](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/v1.2.2) | [c80fd2fb](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/c80fd2fb5f56458c921b97370fe5c4010eb0303c) | 카페인 감속, 버프 표시 간소화, 한강 로딩 화면 |
| [backup/v1.2.3](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/v1.2.3) | [b95bc906](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/b95bc9060fb137532e868759cd45b892bf4f2d06) | 보호막과 배경 전환 개선, 세금·빚 피격 시 하트 차감 |
| [backup/v1.2.4](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/v1.2.4) | [65efa246](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/65efa246c504a79c44964f1fa5e44271ad2a41ae) | 월급날 아침 4컷 프롤로그 |
| [backup/v1.2.5](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/v1.2.5) | [d8eca924](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/d8eca92449f345cdbe936412d26ef6975dcda9b8) | 레벨별 배경과 오른쪽 하단 지명 표시 |
| [backup/v1.2.6](https://github.com/JeongSunghan/toss-MoneyCatcher/tree/backup/v1.2.6) | [5a0e6beb](https://github.com/JeongSunghan/toss-MoneyCatcher/commit/5a0e6beb6af7ded7e85d63844d362141c1d04526) | 조기퇴근 등장 레벨 제한, 튜토리얼 아이콘 |

## 이전 버전 확인

예를 들어 v1.2.2를 별도 폴더에서 실행하려면 저장소 루트에서 다음 명령을 사용합니다. 현재 작업 폴더와 백업 브랜치는 변경되지 않습니다.

```sh
git fetch origin
git worktree add -b restore/v1.2.2 ../money-catcher-v1.2.2 c80fd2fb5f56458c921b97370fe5c4010eb0303c
cd ../money-catcher-v1.2.2
python3 -m http.server 8000 --bind 127.0.0.1
```

[로컬 게임](http://127.0.0.1:8000/)을 열어 확인합니다. 기록이 섞이지 않도록 별도 브라우저 프로필을 권장합니다. 정적 서버에서는 온라인 순위 API가 실행되지 않습니다.

## 다음 버전 보관

작업 브랜치의 변경을 커밋하고 푸시한 뒤 테스트가 통과한 커밋에서 새 백업 브랜치를 만듭니다. 다음은 v1.2.7을 보관할 때 사용하는 예시입니다.

```sh
git push origin HEAD:refs/heads/backup/v1.2.7
git ls-remote origin refs/heads/backup/v1.2.7
```

기존 백업에는 강제 푸시하지 않습니다. 이 저장소의 백업 브랜치에는 브라우저 기록, Redis 데이터, Vercel 환경 변수는 포함되지 않습니다. 저장소 자체의 삭제에 대비하려면 별도 위치에도 백업해야 합니다.
