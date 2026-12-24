# 이 리포 작업 규칙

## main 병합(실제 적용)은 매번 허락받고 (사용자 결정 2026-12-23)
개인 지침을 모든 프로젝트에 똑같이 적용하기로 해서, 이 리포만 묻지 않고 병합하던 예외(2026-11-09)를 없앴다.
main이 곧 모든 세션·모든 리포에 적용되는 실제 설정이라, 잘못되면 다음 세션부터 전부 영향을 받는다.
- 병합 전에 아래 검사를 모두 통과시킨다.
  - `claude plugin validate .`
  - `claude plugin validate plugins/common/session-briefing`
  - `node plugins/common/session-briefing/scripts/briefing.mjs --selftest`

## 외부 도구 업데이트 ("○○ 업데이트해줘"라고 하면)
1. 고정한 sha와 최신 sha(`git ls-remote <주소> HEAD`) 사이에서 바뀐 내용을 훑는다. 특히 자동 실행(훅), 외부 전송, 새 기본값을 본다.
2. 바뀐 점을 쉬운 말로 장단점과 함께 보여주고, 올릴지 묻는다.
3. 플러그인은 `.claude-plugin/marketplace.json`의 `sha`와 `expected.json`의 `version`을, 꺼내 쓰는 도구는 `plugins/optional/catalog.md`의 sha를 고친다.
4. 위 검사를 통과시키고, 허락받아 병합한 뒤 플러그인이면 아래 "앱에 새 버전 받기"를 안내한다.

claude-md-management는 고정하지 않으므로 앱에서 업데이트만 누르면 된다.

## 알아둘 함정
- 계정 연동 플러그인은 claude.ai 일반 대화(폰·웹)에도 따라오지만, 거기선 **명령을 실행할 때만** 실행 환경이 켜져 SessionStart 훅(브리핑)이 돈다. "안녕"엔 브리핑이 안 나오는 게 정상.
- 일반 대화에도 `CLAUDE_CODE_REMOTE=true`가 있다 → 클라우드 세션 판별에 못 씀. 준비 스크립트가 쓰는 `~/.claude/settings.json`(언어) 유무로 판별.
- `CLAUDE_CODE_PLUGIN_DIRS` 같은 예약 환경 변수는 세션에서 못 바꿈(update_environment 거부) → 사용자에게 웹 환경 설정에서 지우게 안내.
- 자동 승인 모드에서 `npx 외부패키지`와 내려받은 스크립트 실행은 막힌다. k-skill은 `SKILL.md`(npx 껍데기) 말고 sha 고정 `instruction.md`를 읽고 curl로 처리.
- `codeload.github.com` 압축 파일은 403. 특정 sha 일부만 필요하면 `raw.githubusercontent.com/<소유자>/<리포>/<sha>/<경로>` 또는 `git fetch --depth 1 --filter=blob:none <url> <sha>` + sparse-checkout.
- 상시 토큰은 한국어 설명이 비싸다(입구 스킬 설명 한 줄 ≈ 180토큰) → 스킬 설명은 짧게, 바꾼 뒤 브리핑 숫자로 확인.
- 저장소 이름은 2026-12-23에 `my-plugin-custom-management` → `sunggyu_ai_setup`으로 바뀜. `marketplace.json`의 `name`은 옛 이름 그대로 둘 것(바꾸면 켜 둔 플러그인 연결이 끊길 수 있음). 옛 이름으로 시작한 세션은 `gh api`에도 옛 이름을 써야 통한다.
- 저장소를 비공개로 돌리거나 이름을 바꾸면 raw 주소를 쓰는 곳(클라우드 환경 준비 스크립트, `basket`·`optional-tools` 스킬)이 깨진다 → 같이 고친다. 저장소 설정 변경(이름 등)은 세션에서 막혀 있어 사용자가 GitHub에서 직접 한다.
- PC 데스크톱 앱(Code 탭)은 계정 플러그인을 대화에 직접 넣어 `claude plugin list`에 안 나온다 → 브리핑이 플러그인 폴더 옆 `manifest.json`의 `plugins[].id`(폴더 이름)를 따라 읽는다. 클라우드에도 `manifest.json`이 있지만 `id` 대신 `pluginId`를 쓰고 `claude plugin list`에 다 나오므로 영향 없다.
- **앱에 새 버전 받기**: claude.ai → 플러그인 → 추가 → 마켓플레이스 관리 → 점 세 개 메뉴 → "업데이트 확인"(알림에 main의 커밋 번호가 나오면 성공). 플러그인 화면의 "업데이트"만 누르면 옛 버전인데도 "변경사항이 없습니다"라고 나온 적이 있다. 같은 메뉴의 "자동으로 동기화"는 계정·조직마다 따로 켜야 할 수 있고, 이름이 바뀐 이 저장소에서 실제로 되는지는 확인 못 함. 새 세션에서는 `~/.claude/plugins/synced/*/`로 버전을 확인한다.
- 동기화 창의 superpowers `powershell` 경고는 Copilot용 항목이라 무시해도 된다(7.1.0에도 있음).
- 옛 저장소 주소는 GitHub가 새 저장소로 연결해 준다 → `my-plugin-custom-management`라는 이름으로 새 저장소를 만들면 연결이 끊긴다.
- 지침·스킬을 바꾸면 임시 폴더에서 `claude -p "<요청>" --setting-sources project --plugin-dir <이 리포>/plugins/common/session-briefing --allowedTools Read Skill --output-format stream-json --verbose </dev/null`로 실제 답을 시험한다. 단, 바구니·도구 목록은 main의 raw 주소에서 읽힐 수 있어 병합 전 내용이 시험에 안 들어갈 수 있다.
- 새 스킬에는 `allowed-tools`를 적지 않는다(`claude -p` 시험에서 허가에 막힌 적이 있음). 단, `plugin-list`는 스킬을 열 때 명령을 실행하므로 `allowed-tools`를 빼면 고장 난다(2026-12-24 시험). `optional-tools`의 것도 지금 문제가 없어 그대로 둔다.
- 일반 대화가 지침을 받는 유일한 길은 `my-guidelines`(플러그인 안의 지침 사본)다. `~/.claude/CLAUDE.md`는 클라우드 세션에만 있다.
- 클라우드 준비 스크립트의 결과는 며칠 저장돼 재사용된다(스크립트가 새 대화마다 돌지 않음) → 매번 최신이어야 하는 것은 SessionStart 훅에서 받는다. 훅 출력은 1만 자를 넘으면 잘릴 수 있으니 개인 지침을 그 아래로 유지.
- 규칙끼리의 우선순위는 말로만 적으면 AI가 놓친다(시험 3번 모두) → 우선할 내용을 훅 출력의 맨 뒤에 다시 싣는다(PC 전용 규칙이 이 방식).
- 브리핑의 인터넷 끊김을 시험할 때 `NO_PROXY`를 덮어쓰지 말고 기존 값 뒤에 덧붙인다(덮어쓰면 10초 넘게 걸림). 저장소 주소는 `BRIEFING_REPO_URL`로 바꿔 시험한다.
- `create_session`으로 보낸 첫 메시지는 "사용자가 쓴 글 아님"으로 전달돼, 사용자가 직접 말한 것처럼 시험할 수 없다.
