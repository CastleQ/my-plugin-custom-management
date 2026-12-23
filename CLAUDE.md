# 이 리포 작업 규칙

## main 병합(실제 적용)은 매번 허락받고 (사용자 결정 2026-12-23)
개인 지침을 모든 프로젝트에 똑같이 적용하기로 해서, 이 리포만 묻지 않고 병합하던 예외(2026-11-09)를 없앴다.
main이 곧 모든 세션·모든 리포에 적용되는 실제 설정이라, 잘못되면 다음 세션부터 전부 영향을 받는다.
- 병합 전에 아래 검사를 모두 통과시킨다.
  - `claude plugin validate .`
  - `claude plugin validate plugins/common/session-briefing`
  - `node plugins/common/session-briefing/scripts/briefing.mjs --selftest`

## 알아둘 함정
- 계정 연동 플러그인은 claude.ai 일반 대화(폰·웹)에도 따라오지만, 거기선 **명령을 실행할 때만** 실행 환경이 켜져 SessionStart 훅(브리핑)이 돈다. "안녕"엔 브리핑이 안 나오는 게 정상.
- 일반 대화에도 `CLAUDE_CODE_REMOTE=true`가 있다 → 클라우드 세션 판별에 못 씀. 준비 스크립트가 쓰는 `~/.claude/settings.json`(언어) 유무로 판별.
- `CLAUDE_CODE_PLUGIN_DIRS` 같은 예약 환경 변수는 세션에서 못 바꿈(update_environment 거부) → 사용자에게 웹 환경 설정에서 지우게 안내.
- 자동 승인 모드에서 `npx 외부패키지`와 내려받은 스크립트 실행은 막힌다. k-skill은 `SKILL.md`(npx 껍데기) 말고 sha 고정 `instruction.md`를 읽고 curl로 처리.
- `codeload.github.com` 압축 파일은 403. 특정 sha 일부만 필요하면 `raw.githubusercontent.com/<소유자>/<리포>/<sha>/<경로>` 또는 `git fetch --depth 1 --filter=blob:none <url> <sha>` + sparse-checkout.
- 상시 토큰은 한국어 설명이 비싸다(입구 스킬 설명 한 줄 ≈ 180토큰) → 스킬 설명은 짧게, 바꾼 뒤 브리핑 숫자로 확인.
- 저장소 이름은 2026-12-23에 `my-plugin-custom-management` → `sunggyu_ai_setup`으로 바뀜. `marketplace.json`의 `name`은 옛 이름 그대로 둘 것(바꾸면 켜 둔 플러그인 연결이 끊길 수 있음). 옛 이름으로 시작한 세션은 `gh api`에도 옛 이름을 써야 통한다.
- 저장소를 비공개로 돌리거나 이름을 바꾸면 raw 주소를 쓰는 곳(클라우드 환경 준비 스크립트, `basket`·`optional-tools` 스킬)이 깨진다 → 같이 고친다. 저장소 설정 변경(이름 등)은 세션에서 막혀 있어 사용자가 GitHub에서 직접 한다.
- 병합 후 플러그인이 새 버전인지는 새 세션의 `~/.claude/plugins/synced/*/`에서 확인. 안 바뀌었으면 사용자가 앱 설정 → 플러그인 → Session briefing → "업데이트"를 누른다.
- 지침·스킬을 바꾸면 임시 폴더에서 `claude -p "<요청>" --setting-sources project --plugin-dir <이 리포>/plugins/common/session-briefing --allowedTools Read Skill --output-format stream-json --verbose </dev/null`로 실제 답을 시험한다. 단, 바구니·도구 목록은 main의 raw 주소에서 읽힐 수 있어 병합 전 내용이 시험에 안 들어갈 수 있다.
- 스킬에 `allowed-tools`를 적으면 `claude -p` 시험에서 허가에 막힌다 → 적지 않는다.
- 일반 대화가 지침을 받는 유일한 길은 `my-guidelines`(플러그인 안의 지침 사본)다. `~/.claude/CLAUDE.md`는 클라우드 세션에만 있다.
