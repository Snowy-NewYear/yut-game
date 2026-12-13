# 말 개수 고르기 (3개 / 4개) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 방장이 대기실에서 말 개수(3개/4개, 기본 3개)를 고르고, 게임이 그 개수로 진행된다.

**Architecture:** 방(server/rooms.js)이 개수를 기억하고, 시작할 때 match → createGame으로 넘겨 게임 상태 `state.piecesPerPlayer`에 담는다. 화면은 `pieceCount(state)`로 읽는다. 규칙 코드와 화면 코드는 계속 분리한다.

**Tech Stack:** React 19, Vite, Vitest, Node + socket.io

**Spec:** `docs/superpowers/specs/2026-12-13-piece-count-design.md`

## Global Constraints

- 고를 수 있는 값은 3과 4뿐. 그 밖의 값은 무시(방) 또는 4로 본다(규칙).
- 방을 만들면 기본 3개. 빠른 대전 방도 3개.
- 상태에 개수가 없는 옛 게임은 4개로 본다.
- 화면 글자: 버튼 "3개" "4개", 제목 "말 개수", 방장이 아닌 사람 "말 3개로 해요", 시작 버튼 아래 "2명이서 · 말 3개",
  플레이어 바 "완주 0/3", 우승 화면 "말 3개를 가장 먼저 모두 완주시켰습니다".
- 코드에 한국어 주석. 동작하는 단계마다 커밋.

## Review Focus

- 시작한 뒤에 바꾸기 요청이 와도 무시 (Task 2 테스트)
- 방장이 아닌 사람의 바꾸기 요청은 무시 (Task 2 테스트)
- 3, 4가 아닌 값(문자열 "3", 5, null)은 무시 (Task 2 테스트)
- 3개 판에서 상대 말 번호가 3부터 시작해도 잡기·업기·승리가 맞게 동작 (Task 1 테스트)
- 이어하기로 받은 옛 상태(개수 없음)는 4개로 보여 줌 (Task 1 `pieceCount` 테스트)

---

### Task 1: 규칙 — 말 개수를 게임 상태에 담기

**Files:**
- Modify: `src/rules/game.js`
- Test: `src/rules/__tests__/game.test.js`

**Interfaces:**
- Produces: `createGame(names, looks = [], { pieces = 4 } = {})` — `state.piecesPerPlayer`(3 또는 4)를 담는다. 3·4가 아니면 4.
- Produces: `pieceCount(state) => number` — `state.piecesPerPlayer ?? PIECES_PER_PLAYER`(4).
- 기존 `PIECES_PER_PLAYER = 4`는 "기본값"으로 남긴다.

- [ ] **Step 1: 실패하는 테스트**
  - `'말 3개 게임은 플레이어마다 말 3개'`: `createGame(['가','나'], [], { pieces: 3 })` → `pieces.length === 6`, `pieces[3].owner === 1`, `pieceCount(s) === 3`.
  - `'이상한 개수는 4개로'`: `{ pieces: 5 }` → `pieceCount === 4`, `pieces.length === 8`.
  - `'개수가 없는 옛 상태는 4개로 본다'`: `pieceCount({ ...createGame(['가','나']), piecesPerPlayer: undefined }) === 4`.
  - `'말 3개 게임: 3개를 모두 완주하면 우승'`: 0번 플레이어 말 0·1을 `done`, 말 2를 `waiting`(pos 0, history `[0,19,0]`)으로 두고 `withPool(s,['do'])`에서 말 2 완주 이동 → `phase === 'over'`, `winner === 0`.
- [ ] **Step 2:** `npx vitest run src/rules/__tests__/game.test.js` → 새 테스트 FAIL
- [ ] **Step 3:** `createGame`에 세 번째 인자 추가, `pieceCount` 내보내기. 승리 판정은 지금처럼 "내 말 모두 done"이라 그대로 둔다(주석의 "4개"만 고침).
- [ ] **Step 4:** `npm test` → 모두 PASS
- [ ] **Step 5:** 커밋 `말 개수(3/4)를 게임 상태에 담기: createGame의 pieces 옵션과 pieceCount`

### Task 2: 서버 — 방이 개수를 기억하고 게임에 넘기기

**Files:**
- Modify: `server/rooms.js`, `server/match.js`, `server/hub.js`
- Test: `server/__tests__/rooms.test.js`, `server/__tests__/match.test.js`

**Interfaces:**
- Consumes: `createGame(names, looks, { pieces })` (Task 1)
- Produces: 방 상태 `room.pieces`(기본 3). `rooms.setPieces(playerId, n) => boolean` — 방장이고, 시작 전이고, `n`이 숫자 3 또는 4일 때만 바꾸고 `true`.
- Produces: `rooms.view(code).pieces`
- Produces: `startMatch(code, seats, { pieces })`; `createMatch({ seats, pieces = 4, ... })`
- Produces: socket 이벤트 `room:pieces` `{ pieces }` (방장이 보냄, 바뀌면 방 정보를 다시 보냄)
- Produces: `game:over` 결과에 `pieces` 추가: `{ winner, pieces }`

- [ ] **Step 1: 실패하는 테스트 (rooms)**
  - `'새 방은 말 3개'`: create 후 `view(code).pieces === 3`. 빠른 대전으로 만든 방도 3.
  - `'방장은 말 개수를 4개로 바꿀 수 있다'`: `setPieces(host, 4) === true`, `view.pieces === 4`.
  - `'방장이 아니면 못 바꾼다'`, `'시작한 뒤에는 못 바꾼다'`, `'3·4가 아닌 값은 무시'`(`'3'`, `5`, `null` 모두 `false`, 값 그대로).
  - `'시작하면 고른 개수를 넘긴다'`: 가짜 `startMatch`가 받은 세 번째 인자 `{ pieces: 4 }`.
- [ ] **Step 2: 실패하는 테스트 (match)**: `'말 개수를 받아 게임을 만든다'`: `createMatch({ seats, pieces: 3 })`의 `view().state` → `pieceCount === 3`.
- [ ] **Step 3:** `npx vitest run server` → 새 테스트 FAIL
- [ ] **Step 4:** 구현. hub.js: `createRooms({ startMatch: (code, seats, opts) => beginMatch(seats, code, opts) })`로 넘기고 `createMatch`에 `pieces` 전달, `on('room:pieces', ({ pieces }) => …)`는 `room:bot`과 같은 모양, `endMatch`의 결과에 `pieces: pieceCount(state)`.
- [ ] **Step 5:** `npm test` → 모두 PASS
- [ ] **Step 6:** 커밋 `방장이 말 개수를 고르면 서버가 기억해서 게임에 넘기기 (기본 3개)`

### Task 3: 게임 화면 — 고른 개수 따르기

**Files:**
- Modify: `src/ui/HomeDock.jsx`, `src/ui/PlayerBar.jsx`, `src/ui/ResultScreen.jsx`, `src/App.jsx`, `src/App.css`
- Test: `src/ui/__tests__/gameParts.test.jsx` (결과 화면 테스트가 없으면 여기에 추가)

**Interfaces:**
- Consumes: `pieceCount(state)` (Task 1), `game:over`의 `pieces` (Task 2)
- Produces: `ResultScreen({ winner, pieces = 4, onBack })`

- [ ] **Step 1: 실패하는 테스트**
  - `'출발 대기: 말 3개 게임은 칸 3개'`: `createGame(['가','나'], [], { pieces: 3 })` → `dock-cell` 3개, 클래스 `dock-grid three` 포함.
  - `'플레이어 바: 말 3개 게임은 완주 0/3'`.
  - `'우승 화면: 고른 개수로 문구'`: `pieces={3}` → `'말 3개를 가장 먼저 모두 완주시켰습니다'`.
- [ ] **Step 2:** 해당 파일 vitest → FAIL
- [ ] **Step 3:** 구현. HomeDock은 `pieceCount(state)`만큼 칸을 그리고 3개면 `dock-grid three`(위 2, 아래 가운데 1: CSS grid에서 셋째 칸 `grid-column: 1 / span 2; justify-self: center`). App은 `<ResultScreen winner=… pieces={server.gameOver.pieces} …>`.
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** 커밋 `게임 화면이 고른 말 개수를 따르게: 출발 대기 칸, 완주 n/3, 우승 문구`

### Task 4: 대기실 — 말 개수 고르기 버튼

**Files:**
- Modify: `src/ui/RoomScreen.jsx`, `src/ui/lobbyLayout.js`, `src/App.jsx`, `src/App.css`
- Test: 대기실 화면 테스트 파일(`src/ui/__tests__/` 안의 room 관련 파일, 없으면 `room.test.jsx` 생성)

**Interfaces:**
- Consumes: `view.pieces` (Task 2), 이벤트 `room:pieces`
- Produces: `RoomScreen`의 새 prop `onPieces(n)`; `roomLayout(fit).pieces` (안내 말풍선 오른쪽 ~ 시작 버튼 왼쪽, 시작 버튼과 같은 높이 줄)

- [ ] **Step 1: 실패하는 테스트**
  - `'방장에게는 말 개수 버튼 두 개, 고른 쪽이 눌린 모양'`: `view.pieces = 3`, 방장 → `aria-pressed="true"`인 "3개" 버튼, `aria-pressed="false"`인 "4개" 버튼.
  - `'방장이 아니면 글자로만 보인다'`: "말 3개로 해요" 포함, "4개" 버튼 없음.
  - `'시작 버튼 아래: 2명이서 · 말 3개'`.
- [ ] **Step 2:** vitest → FAIL
- [ ] **Step 3:** 구현. 버튼 그림은 `RoomFrame name="bot-button"`(대기실 작은 버튼)을 재사용. App: `onPieces={(pieces) => send('room:pieces', { pieces })}`. 안내 말풍선 폭은 버튼 자리만큼 줄인다.
- [ ] **Step 4:** `npm test` → PASS. 브라우저로 대기실을 띄워 PC(1280×720)와 휴대폰 가로 크기에서 겹치지 않는지 스크린샷으로 확인. 3개로 시작해 출발 대기 칸 3개, "완주 0/3"인지 확인.
- [ ] **Step 5:** CLAUDE.md 게임 규칙의 "말 4개" 줄을 "방장이 대기실에서 말 3개 또는 4개를 고른다(기본 3개). 인원과 상관없이 모두 같은 개수", 승리 조건의 "말 4개"를 "자기 말을 모두"로 고친다.
- [ ] **Step 6:** 커밋 `대기실에서 방장이 말 개수(3개/4개)를 고르는 버튼` 후 push
