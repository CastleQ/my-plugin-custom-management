---
name: basket
description: 사용자가 "바구니", "내 프롬프트", "기본 셋팅 해줘"라고 하거나 저장한 프롬프트 이름(업데이트 소식·전체 점검·속도 점검)을 부를 때 사용.
---

사용자의 바구니를 읽고 요청대로 한다.

- 지금 리포가 `my-plugin-custom-management`면 루트의 `basket.md`를 읽는다.
- 아니면: `curl -fsSL https://raw.githubusercontent.com/CastleQ/my-plugin-custom-management/main/basket.md`
- 못 받으면 `⚠ 바구니를 가져오지 못함` 한 줄로 알리고, 내용을 추측해 채우지 않는다.

요청별로:
- **보여줘**: 이름과 내용을 표로 보여준다.
- **프롬프트 이름**: 그 내용을 사용자의 요청으로 보고 실행한다.
- **기본 셋팅**: "새 프로젝트 기본 셋팅" 항목을 지금 리포에 적용한다.
- **담아줘**: 비밀·개인정보가 없는지 먼저 보고, `CastleQ/my-plugin-custom-management`의 `basket.md`에 한 줄 추가한다. 그 리포가 세션에 없으면 `add_repo`(push)로 붙이고, 그것도 안 되면(일반 대화 등) 붙여넣을 한 줄을 만들어 주며 "진열장 리포 세션에서 담아 달라고 해주세요"라고 안내한다. 지침으로 담을 내용이면 개인 지침 원본을 바꾸는 일이므로 먼저 묻는다.
