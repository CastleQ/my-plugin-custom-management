# my-plugin-custom-management

CastleQ 개인용 **Claude 플러그인·스킬 공통 관리 리포**입니다.

## 이 리포는 왜 있나

- 어떤 작업(바이브코딩 리포, 일반 대화)을 하든 **항상 공통으로 쓰는 플러그인과 스킬**을 한 곳에서 관리하기 위해 만들었습니다.
- 작업은 전부 **Claude Code 클라우드 세션**(GitHub 리포 연결)에서 하고, 여러 PC와 폰을 오가며 이어서 합니다. 로컬 세션은 쓰지 않습니다.
- 클라우드 세션은 **각 작업 리포의 `.claude/settings.json`에 적어둔 플러그인을 설치하지 않습니다.** 그래서 리포마다 설정하는 대신, 이 리포를 **개인 플러그인 마켓(진열장)** 으로 만들어 **claude.ai 계정에 연결**하는 방식으로 관리합니다. 계정에서 켠 플러그인은 `이름@synced`로 일반 대화와 Claude Code 양쪽에 따라옵니다.

## 구성

```
my-plugin-custom-management/
├── .claude-plugin/
│   └── marketplace.json        # 진열장 목록: 이 리포가 제공하는 플러그인 목록
├── basket.md                   # 내 바구니: 기본 셋팅과 자주 쓰는 프롬프트
├── plugins/
│   ├── common/                 # 항상 켜두는 공통 플러그인 (모든 세션에 적용)
│   │   └── session-briefing/   # 세션 시작 시 적용된 플러그인 목록을 첫 답변에 표로 보여주는 플러그인
│   └── optional/
│       └── catalog.md          # 꺼내 쓰는 도구 목록과 규칙 (평소엔 꺼짐, 필요할 때만 Claude가 꺼내 씀)
├── docs/
│   └── handoff-2026-11-09.md   # 이 리포를 만든 배경과 다음 할 일 (작업 인계 문서)
└── README.md
```

- **common / optional 분리 이유**: 항상 켜지는 플러그인은 매 세션 토큰을 소모하므로, 정말 공통인 것만 `common`에 둡니다.
- 남이 만든 플러그인도 `marketplace.json`에 GitHub 주소로 적어 함께 묶을 수 있습니다.

## 세션 시작 브리핑 (session-briefing)

목표: 어느 기기·어느 리포에서든 **같은 도구 세트**인지, 신경 쓰지 않아도 눈에 들어오게 하기.

- **평소**: 첫 답변 맨 위에 한 줄 — `🧰 공통 도구 5개 정상 · 개인 지침 ✓ · 상시 약 2011토큰`
- **기준과 다를 때만** 문제 줄 + 표를 펼침: ⚠ 빠짐 / ⏸ 꺼짐 / 🔁 중복 / 🔄 버전 다름 / ➕ 기준에 없음 / 📄 개인 지침 다름·없음
- **요청할 때**: "설치된 플러그인 보여줘" 또는 `/session-briefing:plugin-list` → 하는 일까지 들어간 전체 표
- 기준 목록: `plugins/common/session-briefing/expected.json` (플러그인을 추가·삭제·버전 변경할 때 같이 고침)
- 개인 지침 원본: `plugins/common/session-briefing/guidelines/CLAUDE.md` (실제 `~/.claude/CLAUDE.md`와 같은지 확인). 일반 대화(claude.ai)엔 이 파일이 없으므로 "개인 지침 대화 설정"으로 표시하고 문제로 치지 않음(준비 스크립트가 쓰는 `~/.claude/settings.json` 언어 설정이 없으면 일반 대화로 판단) — 그쪽 지침은 `my-guidelines` 스킬이 담당
- 앱 기본 내장 플러그인(`@builtin`)은 비교와 표에서 제외
- 출처 표시: 계정 연동(`synced`) / 환경 자동설치(`session`) / 이 리포 전용(`project`) / 이 리포(나만)(`local`) / 내 PC 설정(`user`) / 관리자 지정(`managed`)
- 상시 토큰: `claude plugin details`의 Always-on 추정치. 세션 시작 훅이 끼워 넣는 글은 포함되지 않아 실제 부담은 더 큼.
- 세션 **처음 시작할 때만** 실행(이어하기 제외). 실패하면 "플러그인 목록을 가져오지 못함" 한 줄.
- 일반 대화(claude.ai·폰)에서는 **명령을 실행하는 대화에서만** 나옴(실행 환경이 켜질 때 돌기 때문). "안녕" 같은 대화엔 안 나오는 게 정상.

## 맥락 이어받기 (어디서 무엇이 적용되나)

| | 클라우드 작업 세션 | 일반 대화(폰·웹) |
| :- | :- | :- |
| 답변 규칙 | 개인 지침 원본을 준비 스크립트가 자동으로 받아 씀 | session-briefing의 `my-guidelines` 스킬이 플러그인과 함께 따라가 적용(설정 불필요) |
| 지난 작업 | 시작 훅이 그 리포의 `sessions/`·`docs/sessions/` 최근 기록을 알려주고, 이어지는 요청이면 Claude가 먼저 읽음 → `📒 이어받음: 파일이름` | claude.ai의 메모리·지난 대화 검색 기능이 담당 |

- `my-guidelines`는 핵심 규칙을 스킬 설명(항상 보이는 글)에 넣고, 전체 지침은 원본 파일을 읽게 한다. 원본만 고치면 됨(설명의 핵심 규칙이 바뀔 때만 스킬도 수정). 폰 대화에서 동작 확인(2026-12-23). 잘 안 지켜지면 claude.ai 설정의 Instructions가 더 확실한 대안.
- 기록을 다른 리포에 두는 프로젝트(PG+ → BOTC-project-note)는 자동으로 못 찾음. 바구니의 프로젝트 지도에 위치를 적어 둠.
- 기록은 "작업 종료"라고 해야 생김. 그냥 닫은 세션은 이어받을 기록이 없음.
- 이 리포는 공개 → 개인 사정·비밀은 지침이나 기록에 쓰지 않음.

## 내 바구니 (basket.md)

지침·새 프로젝트 기본 셋팅·자주 쓰는 프롬프트·내 프로젝트 지도를 모아 둔 파일. main에 병합하면 모든 세션에 바로 반영.

- "바구니 보여줘" / "기본 셋팅 해줘" / "업데이트 소식"처럼 프롬프트 이름 / "바구니에 담아줘: …"
- 입구: session-briefing의 `basket` 스킬. 프롬프트를 추가하면 스킬 설명의 이름 목록에도 넣어야 이름만으로 불림(안 넣으면 "바구니에서 …"라고 부르면 됨)

## 꺼내 쓰는 도구 (optional)

평소엔 토큰을 쓰지 않다가, 작업에 맞을 때만 Claude가 꺼내 쓰는 도구.

- 목록·규칙: `plugins/optional/catalog.md` (main에 병합하면 모든 세션에 바로 반영)
- 입구: session-briefing의 `optional-tools` 스킬(상시 약 70토큰)이 관련 요청 때 목록을 읽게 함
- 스킬만 있는 것은 고정 시점(sha)의 안내서를 읽고 따름. 훅·MCP가 있는 것은 "켜고 새 세션 열어주세요"라고 추천만
- 꺼내 쓸 때 답변 첫 줄에 `📦 꺼내 씀: 스킬이름`이 붙음
- 현재: frontend-design(화면 디자인, Anthropic 제작)과 k-skill 13개 (주차장·혼잡도·고속도로·법령·사업자·주식·쓰레기·우편번호·공공시설·영화관·글 다듬기·글자 수)

## 공통 도구 세트 (어디서 켜나)

| 플러그인 | 켜는 곳 | 버전 |
| :- | :- | :- |
| session-briefing, superpowers, ponytail | 이 진열장 → 웹 claude.ai에서 켬 | 진열장에 커밋(sha)으로 고정 |
| all-about-botc | 이 진열장 → 웹 claude.ai에서 켬 | 고정 안 함 — 내 리포(CastleQ/All_about_BOTC)라 main 최신판을 따라감 |
| claude-md-management | 웹 claude.ai "탐색"(Anthropic 공식 목록)에서 켬 — 공식 이름이라 개인 진열장에 못 올림 | 고정 불가, 바뀌면 브리핑이 알림 |
| cowork-plugin-management | 계정 기본 제공 | 따지지 않음 |
| manager-report-pdf | claude.ai 계정에 직접 올린 스킬 | 따지지 않음 |
| 개인 지침(CLAUDE.md) | 클라우드 환경 준비 스크립트가 이 리포의 원본을 받아 씀 | main 기준 |

## 연결 방법

**웹 claude.ai**(데스크톱 앱 설정 말고) → 설정 → 플러그인 → "+ 추가" → 마켓플레이스 추가 → `CastleQ/my-plugin-custom-management` → `session-briefing` 켜기 → "내 항목"에 보이면 완료. 새 플러그인은 진열장에 추가·병합한 뒤 같은 화면에서 켠다.

## 플러그인 추가 방법

`.claude-plugin/marketplace.json`의 `plugins` 목록에 한 항목을 추가하고 커밋·푸시 → claude.ai에서 해당 플러그인 켜기.

- 직접 만든 것: 폴더를 `plugins/common/이름/` 또는 `plugins/optional/이름/`에 두고 `"source": "./plugins/common/이름"`
- 남이 만든 것(GitHub): `"source": { "source": "github", "repo": "소유자/리포" }` — 보통은 Claude에게 GitHub 주소만 주면 리포 구조를 확인해 알맞은 형태로 넣음
  - 리포 맨 위에 플러그인이 있으면 위 형태, 한 리포에 여러 플러그인이 든 "진열장형" 리포면 그 안의 하위 폴더를 지정
  - 갑작스러운 변경을 막기 위해 특정 시점(커밋, `sha`)으로 고정
- 추가 후 `expected.json`(기준 목록)에도 넣기
- 추가 후 `claude plugin validate .` 로 검사

## 상태

- 2026-11-09: 리포 생성, README 작성. 이후 작업은 `docs/handoff-2026-11-09.md` 참고.
- 2026-11-09: 진열장(`marketplace.json`)과 `session-briefing` 0.1.0 작성. `claude plugin validate` 통과. 클라우드 세션 안에서 `--plugin-dir`로 띄운 시험 세션에서 첫 답변 맨 위에 표가 나오는 것 확인. **다음: claude.ai 계정 연결 후 새 세션에서 확인.**
- 2026-11-09: 주문형 보기 스킬(`plugin-list`) 추가. 시험 세션에서 "설치된 플러그인 보여줘"로 표가 나오는 것 확인.
- 2026-11-09: claude.ai 계정 연결 완료(공개 리포 OK). 새 클라우드 세션 첫 답변 표와 "설치된 플러그인 보여줘" 모두 동작 확인. **1차 목표 완료.**
- 2026-11-09: 0.3.0 — 표에 플러그인별 상시 토큰과 합계 추가. headroom은 클라우드 세션에서 효과가 없어 보류(필요하면 재검토).
- 2026-11-09: 0.4.0 — 기준 목록 비교(평소 한 줄, 다를 때만 펼침), 요청 시 "하는 일" 칸, 개인 지침 점검. superpowers·ponytail을 sha 고정으로 진열장에 등록.
- 2026-11-09 (점검): 계정 연동 5개(session-briefing 0.4.0, superpowers 7.0.2, ponytail 5.3.3, claude-md-management 1.0.0, cowork-plugin-management 0.2.2) 모두 켜짐·기준과 일치. 단, 환경 변수 `CLAUDE_CODE_PLUGIN_DIRS`가 Default 환경에 **아직 남아** 있어 빈 경로 3개(`inline[0~2]`, 꺼짐)가 생기고 브리핑이 펼쳐짐. 세션 안에서는 지울 수 없는 예약 변수 → **웹 claude.ai 환경 설정에서 직접 지우고 저장**해야 함.
- 2026-11-09: 0.5.0 — "꺼내 쓰는 도구" 구조(`plugins/optional/catalog.md` + 입구 스킬 `optional-tools`). k-skill 13개 등록(sha 고정). 주차장 스킬로 중계 서버 조회 실제 동작 확인. **main 병합 후 새 세션에서 "서울시청 근처 공영주차장"으로 확인 필요.**
- 2026-11-09: 0.5.1 — 일반 대화(폰)에서 꺼내 쓰기 동작 확인(주차장). 일반 대화에선 지침 파일이 없는 게 정상이라 문제로 표시하지 않음. 입구 스킬 설명 축약(상시 토큰이 예상 70이 아니라 약 180 늘었음).
- 2026-11-09: 0.5.2 — 폰 대화에서 seoul-density 꺼내 쓰기 확인, 상시 토큰 264→201로 축소 확인. 0.5.1의 일반 대화 판별(`CLAUDE_CODE_REMOTE`)은 대화에서도 true라 실패 → 준비 스크립트가 쓰는 settings.json 유무로 판별.
- 2026-11-09: 폰 일반 대화에서 0.5.2 브리핑 한 줄(개인 지침 대화 설정) 확인. 명령 실행 없는 대화엔 브리핑이 안 나오는 것 확인(정상). **이번 작업 완료.**
- 2026-11-12: 개인 지침 — "작업 종료/끝" 명령이면 작업 기록·CLAUDE.md 정리를 묻지 않고 바로 실행, Claude가 스스로 판단할 때만 묻기.
- 2026-11-18: all-about-botc(내 리포 CastleQ/All_about_BOTC의 플러그인)를 공통으로 등록. 일반 대화에서도 botc-homebrew-design 등 시계피 스킬을 쓰기 위함. 상시 약 148토큰. 내 리포라 sha 고정 없이 최신판 추종. **웹 claude.ai에서 켜고 새 세션에서 확인 필요.**
- 2026-12-23: 0.6.0 — 꺼내 쓰는 목록에 frontend-design 추가(sha 고정), 지난 작업 이어받기(`sessions/` 최근 기록 안내)와 내 바구니(`basket.md` + `basket` 스킬) 추가, 일반 대화용 `my-guidelines` 스킬 추가, 개인 지침에 '개발 용어는 결과로 바꿔 말하기'·'설정을 시키기 전에 자동 방법 찾기'·'선택지마다 장단점' 추가, 기본 내장 플러그인 7개를 비교에서 제외, manager-report-pdf를 기준에 추가. `botc-script-analysis` 단독판은 all-about-botc 안의 것과 겹치는 이전 판이라 계속 "기준에 없음"으로 표시됨 → **웹 claude.ai에서 끄기 필요.** 새 세션에서 이어받기 확인 필요.
- 2026-12-23: 0.6.1 — 폰 일반 대화에서 `my-guidelines` 동작 확인. 일반 대화 목록에 안 나오는 manager-report-pdf를 "빠짐"으로 잘못 알리던 것과 답변 첫머리 중복을 고침. 지침을 읽느라 실행 환경이 켜지므로 이제 가벼운 대화에도 브리핑 한 줄이 나올 수 있음.
