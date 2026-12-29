---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/components/Info.tsx","app/components/InputLink.tsx"]
---

# 붙여넣기에서 복사까지

- **Scope:** `app/page.tsx` 전체 화면. 기존 디자인 세계를 이어받는 확장이며 DESIGN.md는 만들지 않는다.
- **Mode:** Operate
- **Audience / job:** Spotify 링크를 들고 다른 서비스에서 같은 곡을 찾으려는 사람. 데스크톱은 Ctrl+V → Enter, 모바일은 탭 두 번으로 복사가 끝난다.
- **Constraints:** 영어/한국어/일본어 동시 제공, 앨범 이미지 보호, 기록은 localStorage, 복사 형식 유지, 자동 복사 금지.
- **Out of scope:** F1, F2, F3(서버 검증), F9는 harden, F4는 colorize.

## Direction contract

- **THESIS:** 복사될 문자열이 곧 버튼이다. 음악 플레이어 카드처럼 보이는 결과 화면을 거부한다.
- **OWN-WORLD:** 기존 neo-card, Noto Sans, 앨범에서 뽑은 강조색과 블러 배경. 결과에서 강조색은 "전체" 줄에만 쓴다.
- **STORY:** 붙여넣으면 조회되고, 무엇이 복사될지 읽고, Enter 한 번으로 복사해 떠난다.
- **FIRST VIEWPORT:** 작은 제목, 검색창, 결과 세 줄(전체/곡명/아티스트), 기록 순. 검색창은 모든 상태에서 같은 자리에 있고 "전체" 줄은 390x844와 1440x900에서 스크롤 없이 보인다.
- **FORM:** 기존 화면 확장. seed: none (pinned) "문자열이 곧 버튼", "항상 맨 위, 결과는 아래"
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
