# 맵 로그인·계정 하나로 묶기 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 맵(눈꽃마을) 입구의 카카오·구글 로그인을 윷놀이와 같은 Supabase 계정으로 켜고, 닉네임(최대 8글자)을 계정 하나(`profiles`)에 묶고, 마을 함께하기는 켜되 채팅은 끈다.

**Architecture:** 맵에 이미 있는 로그인·함께하기·계정 저장 장치를 `online/config.js`에 윷놀이의 Supabase 주소·공개 키를 넣어 켠다. 닉네임의 진짜 자리는 `profiles.nickname` 하나이고, 맵은 로그인한 사람이 자기 줄만 읽고 쓰게 허락하는 규칙(RLS)으로 직접 읽고 쓴다. 윷놀이는 지금처럼 서버가 `profiles`를 읽고 쓰며, 8글자 규칙은 `src/rules/nickname.js` 하나를 서버·화면이 함께 쓴다.

**Tech Stack:** 맵: 빌드 없는 HTML/바닐라 JS + Python 빌드(`build.sh`, Pillow·numpy) / 윷놀이: React 19 + Vite, Node socket.io 서버, Vitest / Supabase(인증, Postgres, Realtime)

**Spec:** `docs/superpowers/specs/2026-12-04-village-login-account-design.md`

## Global Constraints

- 닉네임: 앞뒤 공백을 뺀 뒤 **1~8글자**(글자 수는 코드포인트 기준 = Postgres `char_length`와 같게). 9글자 이상은 잘라 쓰지 않고 **거절** → 다시 정하게 한다. 안내 문구: `8글자까지만 돼요, 다시 정해 주세요`
- 화면(맵, 윷놀이)에는 Supabase **공개 키만**. 비밀 키(service_role)는 절대 넣지 않는다.
- `game_results`는 계속 서버만 쓴다. 화면에 쓰기 권한을 주지 않는다.
- 맵 저장 키 이름(`nick`, `sv_char`, `sv_auth`, `sv_*`)은 바꾸지 않는다. 윷놀이 키는 `yut.name`, `yut.playerId`.
- 맵의 `index.html`은 직접 고치지 않는다. 원본 `world/merge/`(또는 바깥 파일)를 고치고 `./build.sh`로 다시 만든다. 단 `online/config.js`, `minigames/games.js`, 루트의 바깥 파일은 빌드 없이 읽힌다.
- 맵 수정은 맵 저장소의 새 가지 **`village-login`**(origin/main에서 시작)에만 커밋하고, 마지막에 PR을 보낸다. 맵 `main`에 직접 올리지 않는다.
- 윷놀이 수정은 이 저장소 `main`에서 한다. 코드에 한국어 주석.
- 사용자에게 보이는 글은 한국어.

## Review Focus

1. **맵에서 "바로 시작하기"(손님)를 골랐는데 예전 로그인이 브라우저에 남아 있을 때**: 윷놀이가 그 로그인을 집어 계정으로 들어가면 안 된다. 손님을 고르면 Supabase 로그아웃을 한 뒤 들어간다 → Task 6에 확인 추가.
2. **계정 기록을 내려받으며 페이지가 새로고침되는 길(`sv_after_cloud`)**: 이 길은 입구 흐름을 건너뛰므로 닉네임 확인도 건너뛰기 쉽다. 이 길에서도 `profiles`를 읽고, 길면 캐릭터 화면으로 → Task 6.
3. **닉네임 저장이 실패했을 때(인터넷 끊김 등)**: 맵에서는 그대로 쓰고, 다음 확인 때 다시 저장을 시도해야 한다(한 번 실패로 영영 안 올라가면 안 됨) → Task 6.
4. **이모지·한글 섞인 이름의 글자 수**: 화면·서버·DB가 같은 수를 세야 한다(8글자 이모지 이름이 화면에선 통과, DB에선 거절되는 일이 없게) → Task 4 테스트.
5. **맵과 윷놀이가 같은 로그인을 함께 쓰면서 한 시간마다 로그인 표를 새로 받을 때**: 윷놀이를 오래 켜 두어도 로그인이 풀리지 않아야 한다 → Task 8 수동 확인.

---

### Task 1: 맵 준비 + 1단계(포탈·전체화면) 다시 옮기기

**Files (맵 저장소 `C:\Users\yeonj\snow-village`):**
- Create: `fullscreen.js`, `manifest.webmanifest`, `app-icon.png` (지금 폴더에 있는 저장 안 된 파일 그대로)
- Modify: `minigames/games.js` (끝에 한 줄), `world/merge/tpl_world.html:223` (`</style></head>`), `world/merge/ui_extra.js:895` (`f.allow`), `.gitignore`
- Rebuild: `index.html`
- 윷놀이 저장소: `.claude/launch.json`의 `map` 미리보기 설정(이미 저장 안 된 변경으로 있음) 커밋

- [ ] **Step 1: 저장 안 된 1단계 변경을 보관한다**

`C:\Users\yeonj\AppData\Local\Temp\claude\s\919036800854\scratchpad\stage1-map\`에 `fullscreen.js`, `manifest.webmanifest`, `app-icon.png`를 복사하고 `git diff > stage1.diff`로 나머지 변경을 저장한다. 그다음 `git stash -u -m "1단계 맵 작업(옛 구조)"`.

- [ ] **Step 2: 최신에서 새 가지를 만든다**

Run: `git -C C:/Users/yeonj/snow-village checkout -b village-login origin/main`
Expected: `Switched to a new branch 'village-login'`, `git status` 깨끗함

- [ ] **Step 3: 빌드 도구를 준비한다**

`python -m pip install Pillow numpy`. Git Bash의 `python3`는 Windows 스토어 가짜 실행 파일이므로, 빌드할 때 scratchpad에 `python3` → `python`을 부르는 작은 스크립트를 두고 PATH 앞에 넣는다(맵 저장소에는 넣지 않는다).
Run: `bash build.sh` (변경 전, 지금 그대로)
Expected: `OK → .../index.html`. `git status`에서 `index.html`이 바뀌었다면 줄바꿈 차이 외의 차이가 없는지 `git diff --stat`으로 확인하고 되돌린다. 빌드가 안 되면 여기서 멈추고 사용자에게 알린다.

- [ ] **Step 4: 1단계 변경을 새 구조에 넣는다**

- `minigames/games.js` 끝: `MINIGAMES.yut = 'https://snowy-newyear.github.io/yut-game/';   // 윷놀이 (맵 안에서 열리면 화면이 가로로 바뀌고, 입구의 "마을로"로 돌아온다)`
- `world/merge/tpl_world.html`의 `</style></head><body>` → `</style><link rel="manifest" href="manifest.webmanifest"><meta name="apple-mobile-web-app-capable" content="yes"><script src="fullscreen.js"></script></head><body>`
- `world/merge/ui_extra.js`의 미니게임 iframe: `f.allow='autoplay'` → `f.allow='autoplay; fullscreen'`
- 보관한 `fullscreen.js`, `manifest.webmanifest`, `app-icon.png`를 저장소 루트에 복사. `.gitignore`에 `.claude/`, `_tmp/` 추가.

- [ ] **Step 5: 빌드하고 결과를 확인한다**

Run: `bash build.sh` → `grep -c 'fullscreen.js' index.html` (1 이상), `grep -c "autoplay; fullscreen" index.html` (1 이상)

- [ ] **Step 6: 미리보기로 확인한다**

윷놀이 저장소 `.claude/launch.json`의 `map`(포트 8080)으로 맵을 연다. 콘솔 에러 없음, 맵이 뜨고 걸을 수 있음, 윷놀이 포탈에 들어가면 게임 창이 열리고 윷놀이 화면이 보임, ✕로 닫힘. (로컬 주소라서 윷놀이의 "마을로"·방향 신호는 주소가 달라 동작하지 않는 것이 정상이다. 공개 주소 확인은 Task 8.)

- [ ] **Step 7: 커밋**

맵: `git add fullscreen.js manifest.webmanifest app-icon.png minigames/games.js world/merge/tpl_world.html world/merge/ui_extra.js .gitignore index.html` → `git commit -m "윷놀이 포탈 연결, 휴대폰 전체화면·세로 잠금, 게임 창 방향 신호"`
윷놀이: `git add .claude/launch.json` → `git commit -m "맵 미리보기 설정 추가"`

---

### Task 2: Supabase 표·허락 규칙 SQL

**Files:**
- Create: `supabase/village.sql`
- Modify: `docs/setup-login.md` (끝에 "맵 연결" 절)

**Interfaces:**
- Produces: `profiles`를 로그인한 사람이 자기 줄만 select/insert/update, `profiles_nickname_len` 제약(1~8글자), 맵용 `sv_saves`·`sv_board` 표. Task 3, 6이 쓴다.

- [ ] **Step 1: `supabase/village.sql`을 쓴다** (여러 번 실행해도 안전하게 `if not exists` / `drop policy if exists`)

1. 닉네임 길이 제약: `alter table public.profiles add constraint profiles_nickname_len check (char_length(btrim(nickname)) between 1 and 8) not valid;` (이미 있으면 건너뛰도록 `do $$ ... $$` 안에서 `pg_constraint` 확인)
2. `grant select, insert, update on public.profiles to authenticated;`
3. 정책 3개: `profiles own select` (`using (auth.uid() = id)`), `profiles own insert` (`with check (auth.uid() = id)`), `profiles own update` (`using (auth.uid() = id) with check (auth.uid() = id)`). 모두 `to authenticated`.
4. 맵 저장소 `docs/온라인_설정.md`의 `sv_saves` 표·정책 3개, `sv_board` 표·정책 2개를 그대로 옮긴다.
5. 이 프로젝트는 "새 표에 자동 권한 주기"가 꺼져 있으므로 권한을 직접 준다: `grant select, insert, update on public.sv_saves to authenticated;` `grant select, insert on public.sv_board to anon, authenticated;` `grant usage, select on sequence public.sv_board_id_seq to anon, authenticated;`
6. `game_results`에는 아무 권한도 추가하지 않는다.

- [ ] **Step 2: 안내서에 "맵 연결" 절을 추가한다**

`docs/setup-login.md`에: ① SQL Editor에서 `supabase/village.sql` 실행 ② Realtime 설정에서 "Allow public access"(private only 끔) 확인 ③ Authentication → URL Configuration의 Redirect URLs에 `https://snowy-newyear.github.io/snow-village/`와 `http://localhost:8080/` 있는지 확인.

- [ ] **Step 3: 사용자에게 실행을 부탁하고 결과를 받는다**

사용자가 SQL을 실행하고 "Success"를 알려 줄 때까지 기다린다. 확인용으로 사용자에게 SQL Editor에서 `select conname from pg_constraint where conname = 'profiles_nickname_len';`(1줄)과 `select policyname from pg_policies where tablename in ('profiles','sv_saves','sv_board');`(8줄)을 실행해 달라고 한다.

- [ ] **Step 4: 커밋**

`git add supabase/village.sql docs/setup-login.md` → `git commit -m "맵 연결용 Supabase 표·허락 규칙과 닉네임 8글자 제약"`

---

### Task 3: 맵에 Supabase 연결하고 로그인·함께하기 확인

**Files (맵):** Modify: `online/config.js`

- [ ] **Step 1: 키를 받는다** — 사용자에게 윷놀이 저장소 변수 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`와 같은 값을 받는다(공개 키인지 확인: `sb_publishable_` 또는 JWT의 role이 `anon`. `service_role`/`sb_secret_`이면 거절하고 다시 받는다).
- [ ] **Step 2: `online/config.js`의 `url`, `anonKey`를 채운다.** `room`, `table`은 그대로.
- [ ] **Step 3: 미리보기 확인** — `map` 미리보기에서: 입구에 "로컬 테스트 모드" 문구가 없음, 콘솔 에러 없음. "저장하고 하기 → 카카오"를 누르면 카카오 화면으로 넘어감(실제 로그인은 사용자가 직접 한다). 로그인 후 돌아오면 캐릭터 화면 또는 마을. 마을 위 접속 인원 표시가 로컬 모드가 아님(`#svon`에 `local` 클래스 없음). 브라우저 탭 두 개로 서로 보이는지.
- [ ] **Step 4: 커밋** — `git add online/config.js` → `git commit -m "윷놀이와 같은 Supabase 프로젝트에 연결 (공개 키)"`

---

### Task 4: 닉네임 8글자 규칙 (윷놀이 규칙 + 서버)

**Files:**
- Create: `src/rules/nickname.js`, `src/rules/__tests__/nickname.test.js`
- Modify: `server/hub.js:9-13` (`cleanName`), `:136-141` (`sendMe`), `:190-194` (인사 처리), `:226-231` (`profile:name`)
- Test: `server/__tests__/hub.test.js`

**Interfaces:**
- Produces: `src/rules/nickname.js`
  - `export const NICK_MAX = 8`
  - `export function validNickname(name: unknown): string | null` — 문자열이면 앞뒤 공백을 빼고, 코드포인트 수(`[...text].length`)가 1~8이면 그 글자, 아니면 `null`. 자르지 않는다.
  - 서버 `me` 메시지에 `nameTooLong: boolean` 추가 (계정 닉네임이 있는데 규칙에 안 맞으면 true)

- [ ] **Step 1: 규칙 테스트를 쓴다** — `nickname.test.js`
  - `validNickname('  연진  ')` → `'연진'`
  - `validNickname('여덟글자이름임')`(7) → 그대로, `validNickname('가나다라마바사아')`(8) → 그대로, `validNickname('가나다라마바사아자')`(9) → `null`
  - `validNickname('🐰🐰🐰🐰🐰🐰🐰🐰')`(이모지 8개) → 그대로, 9개 → `null`
  - `validNickname('   ')`, `validNickname('')`, `validNickname(null)`, `validNickname(42)` → `null`
- [ ] **Step 2: 실패 확인** — Run: `npx vitest run src/rules/__tests__/nickname.test.js` / Expected: FAIL (모듈 없음)
- [ ] **Step 3: `src/rules/nickname.js`를 만든다.**
- [ ] **Step 4: 통과 확인** — 같은 명령 / Expected: PASS
- [ ] **Step 5: 서버 테스트를 쓴다** — `hub.test.js`에 (메모리 저장소 `createMemoryStore` 사용, 기존 198줄 테스트 방식대로)
  - `profile:name`으로 9글자를 보내면 저장되지 않고 `me.nickname`은 계속 `null`
  - `profile:name`으로 `'  가나다라마바사아  '`(8글자)를 보내면 `me.nickname === '가나다라마바사아'`
  - 저장소에 10글자 닉네임이 들어 있는 계정으로 인사하면 `me` = `{ loggedIn: true, nickname: null, nameTooLong: true }`
  - 손님이 9글자 이름으로 인사하면 방에 들어갔을 때 이름이 `'이름없음'`(잘린 9글자가 아님)
  - 기존 테스트 중 10글자 자르기를 기대하는 것이 있으면 8글자 규칙에 맞게 고친다
- [ ] **Step 6: 실패 확인** — Run: `npx vitest run server/__tests__/hub.test.js` / Expected: 새 테스트 FAIL
- [ ] **Step 7: 서버를 고친다**
  - `cleanName(name)` → `validNickname(name) ?? '이름없음'` (손님용. 화면이 미리 막으므로 여기는 마지막 방어)
  - 인사: `person.name = auth ? validNickname(nickname) ?? '' : cleanName(name)`, 그리고 `person.nameTooLong = Boolean(auth && nickname && !validNickname(nickname))`
  - `sendMe`에 `nameTooLong: Boolean(person.nameTooLong)` 추가
  - `profile:name`: `const valid = validNickname(name)`; 없으면 저장하지 않고 `sendMe(person)`만 하고 끝. 있으면 저장하고 `person.nameTooLong = false`.
- [ ] **Step 8: 통과 확인** — Run: `npm test` / Expected: 전부 PASS
- [ ] **Step 9: 커밋** — `git add src/rules/nickname.js src/rules/__tests__/nickname.test.js server/hub.js server/__tests__/hub.test.js` → `git commit -m "닉네임 최대 8글자: 긴 이름은 자르지 않고 거절"`

---

### Task 5: 윷놀이 화면 쪽 닉네임 + 맵 안에서 로그인 버튼 숨기기

**Files:**
- Modify: `src/net/identity.js` (`getIdentity`), `src/ui/NameScreen.jsx`, `src/App.jsx`, `src/ui/EntranceScreen.jsx:52-59`
- Test: `src/net/__tests__/identity.test.js`

**Interfaces:**
- Consumes: `validNickname`, `NICK_MAX` (Task 4), `me.nameTooLong` (Task 4), `isInVillage()` (`src/net/village.js`)
- Produces: `getIdentity()` → `{ playerId, name: string | null, nameTooLong: boolean }` (저장된 이름이 규칙에 안 맞으면 `name: null, nameTooLong: true`). `NameScreen`에 `notice?: string` 속성.

- [ ] **Step 1: identity 테스트를 쓴다**
  - 저장소 `yut.name`이 `'가나다라마바사아자'`(9) → `getIdentity().name === null`, `nameTooLong === true`
  - `'연진'` → `name === '연진'`, `nameTooLong === false`
  - 저장된 이름 없음 → `name === null`, `nameTooLong === false`
- [ ] **Step 2: 실패 확인** — Run: `npx vitest run src/net/__tests__/identity.test.js` / Expected: FAIL
- [ ] **Step 3: `getIdentity`를 고친다** (저장된 값은 지우지 않는다. 새 이름을 저장하면 덮어써진다)
- [ ] **Step 4: 통과 확인** — 같은 명령 / Expected: PASS
- [ ] **Step 5: 화면을 고친다**
  - `NameScreen`: `maxLength={NICK_MAX}`, 안내 `(최대 8글자)`, `notice`가 있으면 입력칸 위에 보여 준다. 제출 시 `validNickname(name)`이 있을 때만 `onSave`.
  - `App`: 손님 `NameScreen`에 `notice={identity.nameTooLong ? '8글자까지만 돼요, 다시 정해 주세요' : undefined}`, 계정 `NameScreen`에 `me.nameTooLong`일 때 같은 문구.
  - 맵 안(`isInVillage()`)이면 `NameScreen`과 `EntranceScreen`에 `onSignIn`, `onSignOut`을 넘기지 않는다. `EntranceScreen`은 `onSignOut`이 없으면 로그아웃 버튼을 그리지 않는다.
- [ ] **Step 6: 확인** — Run: `npm test` (전부 PASS), `npm run build` (성공). `yut-dev` 미리보기에서: 저장소에 `yut.name`을 9글자로 넣고 새로고침 → 안내 문구와 함께 닉네임 화면, 9번째 글자가 입력되지 않음, 8글자 이름으로 들어가짐. 로그인 버튼은 맵 밖에서는 보임.
- [ ] **Step 7: 커밋** — `git add src/net/identity.js src/net/__tests__/identity.test.js src/ui/NameScreen.jsx src/App.jsx src/ui/EntranceScreen.jsx` → `git commit -m "닉네임 화면 8글자, 긴 이름 다시 정하기, 맵 안에서는 로그인 버튼 숨김"`

---

### Task 6: 맵 닉네임을 계정에 묶기 + 손님 이름 공유

**Files (맵):**
- Modify: `world/merge/intro.js` (온라인 부분 ~210-250줄, 캐릭터 화면 ~256-270줄, 시작 부분 ~274-277줄), `world/merge/online.js`
- Rebuild: `index.html`

**Interfaces:**
- Consumes: Supabase `profiles` 자기 줄 읽기·쓰기(Task 2), `window.__sb`/`sbReady`(intro.js에 이미 있음)
- Produces (intro.js에서 `window.svAccount`로 내보냄):
  - `loadNick(): Promise<{ nick: string | null, tooLong: boolean }>` — 로그인 상태가 아니면 `{nick:null, tooLong:false}`. `profiles`에서 `nickname`을 읽어 1~8글자면 `nick`, 9글자 이상이면 `tooLong: true`.
  - `saveNick(n: string): Promise<boolean>` — 로그인(`sv_auth.mode==='save'`이고 세션 있음)일 때만 `profiles`에 `upsert({id, nickname})`. 성공하면 true.
  - `NICK_OK(n): string | null` — 맵 쪽 8글자 확인 함수(윷놀이 `validNickname`과 같은 규칙, 코드포인트 기준).

- [ ] **Step 1: 들어올 때 계정 닉네임을 읽는다** (`intro.js`)
  - `enter()`: `cloudPull` 다음, `mode==='save'&&session`이면 `loadNick()`. `nick`이 있으면 `localStorage.nick`에 넣는다. `tooLong`이거나 `nick`이 없으면(처음 로그인) `sv_char`가 있어도 캐릭터 화면(`go('char')`)으로 간다. `tooLong`일 때는 `localStorage.nick`을 지우고 캐릭터 화면 아래 메시지 `8글자까지만 돼요, 다시 정해 주세요`.
  - `enter('guest')`: 남아 있는 Supabase 로그인이 있으면 `signOut()` 먼저 (Review Focus 1).
  - 시작 부분 `sv_after_cloud` 길도 `sbReady` 뒤 같은 확인을 거쳐 `load` 또는 `char`로 (Review Focus 2).
- [ ] **Step 2: 캐릭터 화면에서 정한 이름을 저장한다** — "마을로 출발" 버튼: `NICK_OK`로 확인(실패 시 `8글자까지만 돼요, 다시 정해 주세요`), 통과하면 지금처럼 `nick`에 쓰고 `saveNick(n)`을 기다리지 않고 부른다. 손님이든 아니든 `localStorage['yut.name']`에도 같은 이름을 쓴다.
- [ ] **Step 3: 마을 안에서 바꾼 이름을 따라 저장한다** (`online.js`) — 설정·호패·사용법 화면의 이름 칸 세 곳은 모두 `NICK`을 바꾸므로, 1초마다 `NICK`을 보고: `NICK_OK(NICK)`이 있고 마지막으로 저장한 값과 다르며 1.5초 동안 그대로면 `saveNick(NICK)`. 성공했을 때만 "마지막으로 저장한 값"을 바꾼다(실패하면 다음 확인 때 다시 시도: Review Focus 3). 같은 때 `localStorage['yut.name']`도 맞춘다. 세 입력칸 코드는 고치지 않는다(이미 최대 8글자).
- [ ] **Step 4: 빌드** — `bash build.sh` → `grep -c 'svAccount' index.html` (1 이상)
- [ ] **Step 5: 미리보기 확인** (`map` + 필요하면 `yut-dev`)
  - 손님: 캐릭터 화면에서 이름 → 마을 → 개발자 도구에서 `localStorage['yut.name']`이 같은 이름. Supabase 로그인 정보 키(`sb-...-auth-token`)가 없음.
  - 로그인(사용자가 카카오 로그인): 처음이면 캐릭터 화면, 이름을 정하면 사용자에게 Supabase Table Editor `profiles`에서 확인을 부탁. 설정에서 이름을 바꾸고 2초 뒤 `profiles`가 바뀜. 새로고침하면 바뀐 이름.
  - 9글자 이상 계정 이름 길: DB 제약 때문에 새로 만들 수 없다. 예전부터 9~10글자 이름을 쓰던 윷놀이 계정이 있으면 그 계정으로 확인하고, 없으면 "실제 계정으로는 확인 못 함"이라고 보고한다.
- [ ] **Step 6: 커밋** — `git add world/merge/intro.js world/merge/online.js index.html` → `git commit -m "닉네임을 계정(profiles)에 묶기, 손님 이름을 윷놀이와 공유"`

---

### Task 7: 맵 채팅 받기 끄기 + 로그아웃

**Files (맵):** Modify: `world/merge/online.js`, `world/merge/tpl_world.html:400` (설정 화면), `world/merge/intro.js` (`svAccount.signOut`), `online/config.js` (주석) / Rebuild: `index.html`

**Interfaces:**
- Consumes: `window.svAccount` (Task 6)
- Produces: `svAccount.signOut(): Promise<void>` — Supabase 로그아웃, `sv_auth` 지우기, `location.reload()`. `sv_*` 기록과 `nick`은 지우지 않는다.

- [ ] **Step 1: 채팅 끄기** — `online.js`: `const CHAT = CFG.chat === true`. `CHAT`이 아니면 `__svChat`은 아무것도 보내지 않고, 받은 `k==='chat'` 메시지는 말풍선·채팅 기록에 넣지 않는다. 채팅 입력칸은 맵이 이미 CSS로 숨겨 두었으므로(`tpl_world.html` 2줄 "채팅 기능 없앰") 손대지 않는다. `online/config.js`에 `// chat: true,  // 채팅을 다시 켜려면` 주석 한 줄.
- [ ] **Step 2: 로그아웃** — 설정 화면 HTML(`bSet` 클릭 처리)의 "튜토리얼 다시 보기" 줄 다음에, `sv_auth.mode==='save'`일 때만 "로그아웃" 줄(같은 모양의 버튼, `id="stOut"`)을 넣고, 누르면 `confirm('로그아웃할까요?')` 뒤 `svAccount.signOut()`.
- [ ] **Step 3: 빌드** — `bash build.sh`
- [ ] **Step 4: 미리보기 확인** — 탭 두 개로 마을에서 서로 보임, 콘솔에서 `__svChat('안녕')`을 불러도 상대 화면에 말풍선 없음. 로그인 상태에서 설정 → 로그아웃 → 입구(로고 → 로그인 화면)로 돌아감, 손님 상태 설정에는 로그아웃 줄 없음.
- [ ] **Step 5: 커밋** — `git add world/merge/online.js world/merge/tpl_world.html world/merge/intro.js online/config.js index.html` → `git commit -m "마을 채팅 받기 끄기, 설정에 로그아웃"`

---

### Task 8: 올리기 + 맵 PR + 전체 확인

- [ ] **Step 1: 윷놀이를 올린다** — `npm test` 전부 PASS 확인 후 사용자에게 "윷놀이 `main`을 GitHub에 올려도 될까요?"를 묻고, 허락받으면 `git push origin main`. 배포(GitHub Actions) 성공 확인. Render 서버도 `main`에서 다시 켜지는지 사용자에게 확인(`server/hub.js`가 바뀌었으므로).
- [ ] **Step 2: 맵 가지를 올리고 PR** — 사용자 허락 후 `git push -u origin village-login`, `gh pr create --repo Snowy-NewYear/snow-village --base main --head village-login`. PR 본문(한국어): 바뀐 것(포탈 연결·전체화면, Supabase 연결, 닉네임 계정 연결, 채팅 받기 끄기, 로그아웃), 고친 원본 파일 목록, `build.sh`로 다시 만들어도 남는다는 것, Supabase에 실행한 SQL(`yut-game/supabase/village.sql`), 맵 담당이 확인할 점.
- [ ] **Step 3: 합쳐진 뒤 공개 주소에서 확인** (맵 담당이 합친 뒤, 사용자와 함께)
  - 휴대폰: 맵 → 카카오 로그인 → 마을 → 윷놀이 포탈 → 로그인 버튼 없이 계정 이름으로 로비, 화면 가로 → "마을로" → 다시 세로
  - 맵에서 이름 바꾸기 → 윷놀이를 다시 열면 바뀐 이름
  - 윷놀이 한 판 → 전적이 계정에 쌓임
  - 두 기기에서 같은 마을에 서로 보임, 채팅 말풍선 없음
  - 윷놀이를 맵 안에서 1시간 넘게 켜 둔 뒤에도 로그인이 유지되는지 (Review Focus 5)
- [ ] **Step 4: 문서 정리** — CLAUDE.md "나중에 만들 것"/진행 상황에 이번 결과 한 줄, 커밋.
