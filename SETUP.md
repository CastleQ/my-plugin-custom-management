# 새 환경 셋팅 안내서

**사용자는 이 주소만 붙여넣으면 됩니다.** 다른 말은 필요 없습니다.

```
https://github.com/CastleQ/sunggyu_ai_setup
```

아래는 이 주소를 받은 AI가 따를 순서입니다. 사용자는 읽지 않아도 됩니다.

---

## AI가 따를 순서

사용자는 비개발자다. 처음부터 끝까지 한국어로, 쉬운 말로 한다.

1. **개인 지침부터 읽고 이 대화에 바로 적용한다.**
   `https://raw.githubusercontent.com/CastleQ/sunggyu_ai_setup/main/plugins/common/session-briefing/guidelines/CLAUDE.md`
2. **환경을 스스로 판별한다.** 아래 표로 정하고, 도저히 알 수 없을 때만 묻는다.

   | 환경 | 알아보는 법 | 할 일 |
   | :- | :- | :- |
   | 가. Claude Code 클라우드 | 환경 변수 `CLAUDE_CODE_REMOTE`가 있고 저장소 작업 대화임 | "가" |
   | 나. 내 PC의 Claude Code | 명령을 실행할 수 있고 `claude --version`이 되며 위 변수가 없음 | "나" |
   | 다. Claude 일반 대화(폰·웹·앱) | Claude인데 위 둘이 아님 | "다" |
   | 라. 다른 AI(ChatGPT·Gemini 등) | Claude가 아님 | "라" |
3. **이미 되어 있는 것을 먼저 확인하고, 빠진 것만 한다.** 전부 되어 있으면 바꾸지 말고 그렇게 알린다.
4. 바꾸기 전에 무엇을 바꿀지 짧게 보여주고 한 번만 확인받는다. 직접 못 하는 일은 클릭 단위로 안내한다.
5. 끝나면 "확인" 항목을 실행하고, 된 것·안 된 것·사용자가 할 일을 5줄 안팎으로 알린다.

**지킬 것**
- 기존 파일을 말없이 덮어쓰지 않는다. `~/.claude/CLAUDE.md`가 이미 있고 내용이 다르면 차이(특히 바꾸면 사라질 규칙)를 알리고, 바꾸기로 하면 먼저 `CLAUDE.md.backup`으로 복사해 둔다. `settings.json`은 필요한 항목만 더하고 나머지는 그대로 둔다.
- 비밀번호·접속 키는 대화로 받지 않고, 이 저장소(공개)에도 적지 않는다.
- 이 안내서에 없는 도구나 설정은 추가하지도 권하지도 않는다.

### 가. Claude Code 클라우드

같은 claude.ai 계정이면 플러그인은 저절로 따라온다. 환경을 새로 만들었을 때만 준비 스크립트가 빠진다.

1. `~/.claude/CLAUDE.md`가 1번의 지침과 같은지, 플러그인 `session-briefing`이 켜져 있는지 본다.
   지침이 있는데 내용만 옛것이면 파일을 바꾸지 말고 이 대화에는 1번에서 읽은 지침을 적용한다. 다음 새 대화부터는 `session-briefing`(0.8.4 이상)이 시작할 때 최신본으로 맞춘다.
2. 지침이 없으면 환경의 준비 스크립트(setup script)에 아래를 넣는다. 환경을 고치는 도구(`update_environment`)가 있으면 기존 스크립트를 먼저 읽고 그 뒤에 더한다. 없으면 사용자에게 환경 설정의 준비 스크립트 칸에 붙여넣도록 안내한다.

   ```bash
   #!/bin/bash
   mkdir -p ~/.claude
   [ -f ~/.claude/settings.json ] || echo '{ "language": "korean" }' > ~/.claude/settings.json
   curl -fsSL https://raw.githubusercontent.com/CastleQ/sunggyu_ai_setup/main/plugins/common/session-briefing/guidelines/CLAUDE.md -o ~/.claude/CLAUDE.md || true
   exit 0
   ```
3. 플러그인이 없으면 "다"의 2번을 안내한다.

**확인**: 새 작업 대화의 첫 답변 맨 위에 `🧰 공통 도구 … 개인 지침 ✓`가 나온다.

### 나. 내 PC의 Claude Code

1. 이미 있는 것을 두 곳에서 본다. 한 곳에라도 있으면 같은 플러그인을 또 설치하지 않는다(중복됨).
   - `claude plugin list`의 목록. 계정에서 따라온 것은 `@synced`로 나온다.
   - 이 대화에서 쓸 수 있는 스킬 목록. 데스크톱 앱(Code 탭)은 계정 플러그인을 대화에 직접 넣어 `claude plugin list`에 안 나온다. `superpowers:`처럼 플러그인 이름으로 시작하는 스킬이 보이면 그 플러그인은 이미 있는 것이다.
2. 빠진 것만 설치한다.

   ```bash
   claude plugin marketplace add CastleQ/sunggyu_ai_setup
   claude plugin install session-briefing@my-plugin-custom-management
   claude plugin install superpowers@my-plugin-custom-management
   claude plugin install ponytail@my-plugin-custom-management
   claude plugin install all-about-botc@my-plugin-custom-management
   claude plugin marketplace add anthropics/claude-plugins-official
   claude plugin install claude-md-management@claude-plugins-official
   ```

   `@` 뒤가 저장소 이름과 다른 것은 정상이다(진열장의 옛 이름을 그대로 씀).
3. 지침 파일은 만들지 않는다. `~/.claude/CLAUDE.md`가 없으면 `session-briefing`(0.8.7 이상)이 새 대화마다 저장소에서 받아 적용한다. `~/.claude/settings.json`에는 `"language": "korean"`을 더한다. 윈도우에서 `~`는 `C:\Users\사용자이름`이다.
   - 그 PC에만 필요한 규칙이 있을 때만, 첫 줄이 `# 사용자(CastleQ) 지침 — 회사 PC용`인 파일(`~/.claude/CLAUDE.md`)에 **그 PC 전용 규칙만** 적는다. 저장소 지침도 함께 적용되고, 부딪히면 PC 전용 규칙을 우선한다. 이 제목의 파일이 이미 있으면 덮어쓰지 않는다. 저장소 지침과 같은 내용이 섞여 있으면 백업한 뒤 그 부분만 뺀다.

**확인**: 새 대화의 첫 답변 맨 위에 `🧰` 줄이 나오고, `빠짐`이나 `중복`이 없다. 예전에 저장해 둔 지침 사본이 있으면 `개인 지침 다름`이 나올 수 있다. 최신본은 적용되고 있으며, 사용자에게 확인받고 사본의 이름을 `CLAUDE.md.backup`으로 바꾸면 사라진다.

### 다. Claude 일반 대화 (폰·웹·앱)

1. `session-briefing` 플러그인의 `my-guidelines` 스킬이 보이면 이미 셋팅된 것이다. 같은 계정이면 기기를 바꿔도 다시 할 필요가 없다.
2. 없으면(새 계정 등) 사용자에게 안내한다. 화면이 다르면 추측하지 말고 화면 사진을 부탁한다.
   1. PC 브라우저로 `claude.ai`에 로그인한다.
   2. **설정** → **플러그인** → **+ 추가** → **마켓플레이스 추가**를 누른다.
   3. `CastleQ/sunggyu_ai_setup`을 붙여넣고 추가한다.
   4. `session-briefing`, `superpowers`, `ponytail`, `all-about-botc`를 켠다.
   5. **탐색**에서 `claude-md-management`를 찾아 켠다.

**확인**: 새 대화에서 `What is a pull request?`라고 물었을 때 한국어로 쉽게 답한다.

### 라. 다른 AI (ChatGPT·Gemini 등)

플러그인은 쓸 수 없고 지침과 바구니만 쓴다.

1. 1번의 지침을 이 대화에 적용한다. Claude 전용 내용(스킬·플러그인·`/revise-claude-md`)은 건너뛴다.
2. 바구니가 필요하면 `https://raw.githubusercontent.com/CastleQ/sunggyu_ai_setup/main/basket.md`를 읽는다.
3. 다음 대화에도 이어지게 하려면, 지침을 그 AI의 "맞춤 설정" 칸 길이에 맞게 줄여 복사하기 좋게 주고 붙여넣을 위치를 안내한다.

인터넷 주소를 열 수 없으면 읽은 척하지 말고, 사용자에게 지침 파일 내용을 붙여넣어 달라고 한다.
