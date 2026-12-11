# 로비·대기실 축소 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 로비와 대기실을 PC 최대 1.25배, 휴대폰 0.85배로 줄이고, 구석 버튼은 구석에, 나머지는 가운데 덩어리로 모은다.

**Architecture:** 자리 계산은 순수 함수 `src/ui/lobbyLayout.js`에만 있다. `fitScreen`이 배율과 "가운데 덩어리 폭(CL~CR)"을 돌려주고, `lobbyLayout`·`roomLayout`이 구석 요소는 L/R/T/B에, 가운데 요소는 CL/CR 안에 놓는다. 화면 컴포넌트는 바꾸지 않는다.

**Tech Stack:** React, Vitest

**Spec:** `docs/superpowers/specs/2026-12-11-lobby-shrink-design.md`

## Global Constraints

- 게임 플레이 화면(`gameLayout.js`, `GameScreen.jsx`)은 건드리지 않는다.
- 배율 = 기존 배율 × 0.85, 최대 1.25. 기존 기준 `BASE {844×390}`, `MIN {667×331}`은 유지.
- 구석: 로비 name·login·village, 대기실 leave·start. 가운데: 로비 logo·art·buttons, 대기실 title·code·seats·hint.
- 코드 주석은 한국어.

## Review Focus

- 작은 휴대폰(568×320, 노치 있는 844×340)에서 겹침·화면 밖 없음 → 기존 VIEWS 검사가 지킨다.
- 휴대폰에서 나가기·마을로 버튼이 44px 미만으로 작아짐 → 기존 44px 검사에 room.leave가 이미 있고, village도 추가한다.
- 아주 넓은 창(2560×1080)에서 가운데 덩어리가 퍼짐 → Task 1 검사에 넣는다.
- 세로로 긴 PC 창(800×900) → 기존 VIEWS에 있다.

---

### Task 1: 배율과 가운데 덩어리 (lobbyLayout.js)

**Files:**
- Modify: `src/ui/lobbyLayout.js` (fitScreen, lobbyLayout, roomLayout)
- Test: `src/ui/__tests__/lobby.test.jsx`

**Interfaces:**
- Produces: `fitScreen(viewport) → { scale, W, H, L, T, R, B, CL, CR, CH }` — CL/CR: 가운데 덩어리 좌우 끝, CH: 가운데 덩어리 최대 높이(= 390/0.85 ≈ 459).
- `lobbyLayout(fit, opts)`, `roomLayout(fit)`은 이름·반환 모양 그대로.

- [ ] **Step 1: 실패하는 검사 쓰기** (VIEWS에 `[2560, 1080, undefined]` 추가)
  - `'844×390: 휴대폰은 0.85배'`: `fitScreen({width:844,height:390}).scale` ≈ 0.85
  - `'1920×1080: PC는 1.25배까지만'`: scale === 1.25
  - `test.each(VIEWS)('가운데 덩어리는 폭 993 안에, 구석 버튼은 구석에')`: lobby.logo/art/buttons, room.title/code/seats/hint가 모두 `[f.CL, f.CR]` 안, `f.CR - f.CL <= 993`; `lobby.name.left === f.L`(village 없을 때), `lobby.login` 오른쪽 끝 === f.R, `room.leave.left === f.L`, `room.start` 오른쪽 끝 === f.R, 아래 끝 === f.B
  - `'휴대폰 대기실 카드는 쓸 수 있는 높이의 80%'`: 844×390에서 seat 높이 <= (f.B - (f.T+58) - 76) × 0.8 + 1
  - 44px 검사에 `layout.village`(village: true) 추가
- [ ] **Step 2: 실행해서 실패 확인** — `npx vitest run src/ui/__tests__/lobby.test.jsx` → 새 검사 FAIL
- [ ] **Step 3: 구현**
  - fitScreen: 기존 배율 계산 뒤 `scale = Math.min(1.25, old * 0.85)`; `CW = 844/0.85`, `CL = max(L, floor((W-CW)/2)+14)`, `CR = min(R, ceil((W+CW)/2)-14)`, `CH = 390/0.85`.
  - lobbyLayout: 가운데 요소는 CL/CR 기준, 높이 `area = min(B-top, CH-70)`를 위아래 가운데에.
  - roomLayout: seats·title·code·hint는 CL/CR 기준, `seatH = min(round(room*0.8), CH-150)`를 위아래 가운데에, title·code는 카드 바로 위(seatY-58), hint는 카드 바로 아래.
  - 나가기·마을로 버튼 높이: `Math.max(44, Math.ceil(44 / scale))`.
- [ ] **Step 4: 전체 검사 통과 확인** — `npx vitest run` → 모두 PASS
- [ ] **Step 5: 실제 화면 확인** — 1600×900, 844×390에서 로비·대기실 스크린샷이 확인받은 미리보기와 같은지
- [ ] **Step 6: 커밋**
