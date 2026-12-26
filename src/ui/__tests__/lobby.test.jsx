// 로비, 초대코드, 대기실, 닉네임, 결과 화면 자동 검사
import { test, expect, vi } from 'vitest'
import { renderToStaticMarkup as draw } from 'react-dom/server'
import SettingsDialog from '../SettingsDialog.jsx'
import EntranceScreen from '../EntranceScreen.jsx'
import RoomScreen from '../RoomScreen.jsx'
import CharacterPicker from '../CharacterPicker.jsx'
import NameScreen from '../NameScreen.jsx'
import ResultScreen from '../ResultScreen.jsx'
import NoticeScreen from '../NoticeScreen.jsx'
import { fitScreen, lobbyLayout, pickerBox, plateScale, roomLayout } from '../lobbyLayout.js'
import { cleanCode, CODE_CHARS } from '../code.js'
import { plankPixels } from '../plankArt.js'
import { CODE_LETTERS } from '../../../server/rooms.js'

const labels = (html) => [...html.matchAll(/<button[^>]*aria-label="([^"]*)"/g)].map((m) => m[1])
const view = (extra) => ({ code: '4F7K', players: ['연진', '민수'], hostIndex: 0, myIndex: 0, bots: 0, records: [{ wins: 8, losses: 5 }, { guest: true }], isPublic: true, ...extra })

// ---------- 자리 ----------
const VIEWS = [
  [844, 390, { left: 44, right: 44, top: 0, bottom: 0 }],
  [844, 340, { left: 47, right: 34, top: 0, bottom: 21 }],
  [667, 331, undefined],
  [740, 360, undefined],
  [568, 320, undefined],
  [1366, 768, undefined],
  [1920, 1080, undefined],
  [800, 900, undefined],
  [2560, 1080, undefined],
]
const hits = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height
test.each(VIEWS)('%i×%i: 로비와 대기실이 화면 안에 들어가고 겹치지 않는다', (width, height, safe) => {
  const f = fitScreen({ width, height, safe })
  for (const layout of [lobbyLayout(f), roomLayout(f)]) {
    // 대기실 아래 패널(panel)은 안내 글·말 개수·시작을 담는 바탕이라 겹침 검사에서 뺀다 (안에 들어가는지는 따로 검사)
    const boxes = Object.entries(layout).filter(([key]) => key !== 'panel').flatMap(([, b]) => b)
    for (const b of boxes) {
      expect(b.left).toBeGreaterThanOrEqual(f.L)
      expect(b.top).toBeGreaterThanOrEqual(f.T)
      expect(b.left + b.width).toBeLessThanOrEqual(f.R)
      expect(b.top + b.height).toBeLessThanOrEqual(f.B)
    }
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(hits(a, b)).toBe(false)))
  }
  expect(f.W * f.scale).toBeCloseTo(width)
  expect(f.H * f.scale).toBeCloseTo(height)
})

test.each(VIEWS.filter(([w]) => w >= 667))('%i×%i: 누르는 것은 실제 화면에서 44px 이상', (width, height, safe) => {
  const f = fitScreen({ width, height, safe })
  const lobby = lobbyLayout(f)
  const room = roomLayout(f)
  for (const b of [...lobby.buttons, room.start]) {
    expect(Math.min(b.width, b.height) * f.scale).toBeGreaterThanOrEqual(43.5)
  }
})

// ---------- 크기 (PC는 1.25배까지, 휴대폰은 0.85배) ----------
const right = (b) => b.left + b.width
const bottom = (b) => b.top + b.height

test('844×390 휴대폰에서는 0.85배로 줄인다', () => {
  expect(fitScreen({ width: 844, height: 390 }).scale).toBeCloseTo(0.85)
})

test('1920×1080 PC에서는 1.25배까지만 키운다', () => {
  expect(fitScreen({ width: 1920, height: 1080 }).scale).toBe(1.25)
})

test.each(VIEWS)('%i×%i: 가운데 내용은 폭 993 안에 모이고, 구석 버튼은 구석에 붙는다', (width, height, safe) => {
  const f = fitScreen({ width, height, safe })
  expect(f.CR - f.CL).toBeLessThanOrEqual(993)
  const lobby = lobbyLayout(f)
  const room = roomLayout(f)
  for (const b of [lobby.logo, ...lobby.lanterns, lobby.tray, ...lobby.stands, ...lobby.buttons, room.title, ...room.seats, room.panel, room.hint]) {
    expect(b.left).toBeGreaterThanOrEqual(f.CL)
    expect(right(b)).toBeLessThanOrEqual(f.CR)
  }
  // 설정은 왼쪽 위, 나가기는 오른쪽 위 (사용자 결정 2026-12-20)
  expect(lobby.settings.left).toBe(f.L)
  expect(right(lobby.village)).toBe(f.R)
  // 이름표 → 게임 방법 → 나가기 순서로 오른쪽 위에 붙는다
  expect(right(lobby.help)).toBeLessThan(lobby.village.left)
  expect(lobby.name.left + Math.ceil(lobby.name.width * plateScale(f))).toBeLessThan(lobby.help.left)
  expect(room.settings.left).toBe(f.L)
  expect(room.code.left).toBeGreaterThan(right(room.settings))
  expect(right(room.leave)).toBe(f.R)
  expect(bottom(room.panel)).toBe(f.B)
})

test.each(VIEWS)('%i×%i: 대기실은 위 줄 · 자리 카드 · 아래 패널 세 칸이고, 안내 글·말 개수·시작은 패널 안에 있다', (width, height, safe) => {
  const f = fitScreen({ width, height, safe })
  const room = roomLayout(f)
  const top = Math.max(...[room.code, room.title, room.settings].map(bottom))
  for (const seat of room.seats) {
    expect(seat.top).toBeGreaterThanOrEqual(top - 4) // 방 이름 간판 아래 그림자만 살짝 겹친다
    expect(bottom(seat)).toBeLessThan(room.panel.top)
  }
  for (const b of [room.hint, room.pieces, room.start]) {
    expect(b.left).toBeGreaterThanOrEqual(room.panel.left)
    expect(right(b)).toBeLessThanOrEqual(right(room.panel))
    expect(b.top).toBeGreaterThanOrEqual(room.panel.top)
    expect(bottom(b)).toBeLessThanOrEqual(bottom(room.panel))
  }
  // 위 줄 셋(초대코드·방 이름·설정)은 세로 가운데가 같다
  const mid = (b) => b.top + b.height / 2
  expect(Math.abs(mid(room.code) - mid(room.settings))).toBeLessThanOrEqual(1)
  expect(Math.abs(mid(room.code) - mid(room.title))).toBeLessThanOrEqual(1)
})

test.each(VIEWS)('%i×%i: 로비 버튼 사이는 눈 덮개와 그림자가 닿지 않게 20 이상 띄운다', (width, height, safe) => {
  const { buttons } = lobbyLayout(fitScreen({ width, height, safe }))
  for (let i = 1; i < buttons.length; i++) expect(buttons[i].top - bottom(buttons[i - 1])).toBeGreaterThanOrEqual(20)
})

test.each(VIEWS)('%i×%i: 등불은 현판 양옆에, 캐릭터는 윷가락 양옆에 두 마리씩', (width, height, safe) => {
  const { logo, lanterns, tray, stands } = lobbyLayout(fitScreen({ width, height, safe }))
  expect(right(lanterns[0])).toBeLessThanOrEqual(logo.left)
  expect(lanterns[1].left).toBeGreaterThanOrEqual(right(logo))
  for (const l of lanterns) expect(l.top).toBeGreaterThan(logo.top)
  expect(stands).toHaveLength(4)
  expect(right(stands[0])).toBeLessThanOrEqual(tray.left)
  expect(right(stands[1])).toBeLessThanOrEqual(tray.left)
  expect(stands[2].left).toBeGreaterThanOrEqual(right(tray))
  expect(stands[3].left).toBeGreaterThanOrEqual(right(tray))
})

// ---------- 로비 ----------
test('로비는 픽셀 그림(배경과 같은 그림체)으로 그린다: 버튼, 현판, 등불, 이름표, 받침대 위 캐릭터', () => {
  const html = draw(<EntranceScreen name="연진" />)
  for (const name of ['lobby/button.png', 'lobby/sign.png', 'lobby/lantern.png', 'lobby/nameplate-tassel.png', 'lobby/icon-bolt.png', 'lobby/ped-blue.png', 'chars/chicken.png', 'chars/pig.png']) {
    expect(html).toContain(name)
  }
  expect(draw(<EntranceScreen name="연진" startMenu="create" />)).toContain('lobby/icon-lock.png')
  // 이름표 테두리는 그림을 늘리지 않고 코드로 그린다 (흐려지지 않게). 테두리 앞에는 뒤에 걸리는 복주머니 그림만 온다
  expect(html).toMatch(/class="name-plate"[^>]*>(<img class="name-plate-tassel"[^>]*>)?<span class="room-frame/)
  expect(html).not.toContain('lobby/nameplate.png')
})

test('로비에는 버튼이 세 개(설명 글 없이)와 설정 버튼이 있다', () => {
  const html = draw(<EntranceScreen name="연진" />)
  expect(labels(html)).toEqual(['설정', '게임 방법', '빠른 대전', '방 만들기', '초대코드로 입장'])
  expect(html).not.toContain('lobby-button-sub')
})

test('? 대신 글자가 보이는 게임 방법 버튼이 있다', () => {
  expect(draw(<EntranceScreen name="연진" />)).toContain('<span class="help-button-text">게임 방법</span>')
})

test('빠른 대전만 주황색 판(눈이 쌓인 모양)이다', () => {
  const html = draw(<EntranceScreen name="연진" />)
  expect(html.match(/lobby-button main/g)).toHaveLength(1)
  expect(html).toMatch(/aria-label="빠른 대전" class="lobby-button main"/)
})

test.each(VIEWS)('%i×%i: 설정 버튼은 왼쪽 위 구석에 실제 화면 38px(PC는 화면 높이의 7%, 54~76px)', (width, height, safe) => {
  const f = fitScreen({ width, height, safe })
  const { settings } = lobbyLayout(f)
  expect(settings.left).toBe(f.L)
  expect(settings.top).toBe(f.T)
  expect(settings.width).toBe(settings.height)
  const px = f.phone ? 38 : Math.min(76, Math.max(54, Math.round(height * 0.07)))
  expect(settings.height * f.scale).toBeGreaterThanOrEqual(px)
  expect(settings.height * f.scale).toBeLessThan(px + 1.5)
})

// ---------- 맵(눈꽃마을) 안에서 열렸을 때 ----------
test('마을로 가는 나가기는 설정 창이 아니라 로비 오른쪽 위 버튼이다', () => {
  expect(labels(draw(<EntranceScreen name="연진" onVillage={() => {}} />))).toEqual(['나가기', '설정', '게임 방법', '빠른 대전', '방 만들기', '초대코드로 입장'])
  expect(draw(<EntranceScreen name="연진" onVillage={() => {}} />)).toContain('exit-icon')
  expect(draw(<SettingsDialog onClose={() => {}} />)).not.toContain('마을로')
})

test('주소로 바로 열어서 마을로 돌아가는 함수가 없으면 로비에 마을 버튼이 없다', () => {
  expect(draw(<EntranceScreen name="연진" />)).not.toContain('마을')
})

test('대기실 설정 창에는 나가기 버튼이 없다 (왼쪽 위 ← 나가기로 나간다)', () => {
  expect(draw(<RoomScreen view={view()} />)).not.toContain('마을로')
})

test('방 만들기에서는 공개/비공개만 고르고 인원은 고르지 않는다', () => {
  const html = draw(<EntranceScreen name="연진" startMenu="create" />)
  expect(labels(html)).toEqual(['설정', '게임 방법', '공개방', '비공개방', '뒤로'])
  expect(html).not.toMatch(/[234]인/)
})

test('로비에는 로그인·로그아웃 버튼이 없다 (로그인은 마을 입구에서)', () => {
  for (const html of [draw(<EntranceScreen name="가" />), draw(<EntranceScreen name="가" loggedIn />)]) {
    expect(html).not.toContain('카카오')
    expect(html).not.toContain('구글')
    expect(html).not.toContain('로그아웃')
  }
})

// ---------- 초대코드 ----------
test('받아들이는 글자는 서버가 초대코드에 쓰는 글자와 같다', () => expect(CODE_CHARS).toBe(CODE_LETTERS))

test('입력한 글에서 초대코드에 쓰는 글자만, 대문자로, 네 글자까지 남긴다', () => {
  expect(cleanCode('4f7k')).toBe('4F7K')
  expect(cleanCode(' 4F-7 K ')).toBe('4F7K')
  expect(cleanCode('ABCDEF')).toBe('ABCD')
  expect(cleanCode('O0I1가ㄱA')).toBe('A') // 쓰지 않는 글자와 한글은 뺀다
  expect(cleanCode('')).toBe('')
})

test('초대코드로 입장: 폰 키패드로 넣는 칸 하나, 다 넣기 전에는 입장할 수 없다', () => {
  const html = draw(<EntranceScreen name="연진" startMenu="code" />)
  expect(html.match(/<input/g)).toHaveLength(1)
  expect(html).toContain('aria-label="초대코드"')
  expect(html).toContain('autoCapitalize="characters"')
  expect(labels(html)).toEqual(['뒤로', '입장'])
  expect(html).toMatch(/<button[^>]*aria-label="입장"[^>]*disabled/)
})

test('틀린 초대코드면 이유를 알려 준다', () => {
  expect(draw(<EntranceScreen name="연진" startMenu="code" error="NOT_FOUND" />)).toContain('없는 초대코드예요')
})

// ---------- 대기실 ----------
test('대기실: 공개/비공개, 초대코드, 들어오는 방법, 승률', () => {
  const open = draw(<RoomScreen view={view()} />)
  expect(open).toContain('>공개방<')
  expect(open).toContain('aria-label="초대코드 4 F 7 K"')
  expect(open).toContain('빠른 대전')
  expect(open).toContain('8승 5패')
  expect(open).toContain('손님')
  const secret = draw(<RoomScreen view={view({ isPublic: false })} />)
  expect(secret).toContain('>비공개방<')
  expect(secret).not.toContain('빠른 대전')
})

test('대기실: 방장만 컴퓨터를 넣고 빼고 시작한다', () => {
  expect(labels(draw(<RoomScreen view={view({ bots: 1 })} />))).toEqual(['나가기', '초대코드 복사', '설정', '캐릭터 바꾸기', '컴퓨터1 빼기', '컴퓨터 추가', '시작'])
  const guest = draw(<RoomScreen view={view({ bots: 1, myIndex: 1 })} />)
  expect(labels(guest)).toEqual(['나가기', '초대코드 복사', '설정', '캐릭터 바꾸기'])
  expect(guest).toContain('방장이 시작하기를')
})

test('대기실: 자리는 늘 네 칸이고, 혼자면 시작할 수 없다', () => {
  const alone = draw(<RoomScreen view={view({ players: ['연진'] })} />)
  expect(alone.match(/class="seat /g)).toHaveLength(4)
  expect(alone).toMatch(/<button[^>]*aria-label="시작"[^>]*disabled/)
  expect(draw(<RoomScreen view={view({ players: ['연진'], bots: 1 })} />)).not.toMatch(/<button[^>]*aria-label="시작"[^>]*disabled/)
})

test('대기실: 자리마다 캐릭터가 자리 순서 색(빨강·파랑·초록·노랑) 받침대 위에 선다, 같은 캐릭터도 된다', () => {
  const html = draw(<RoomScreen view={view({ characters: ['tiger', 'tiger', 'pig'], bots: 1 })} />)
  expect(html.match(/<img src="[^"]*chars\/tiger\.png"/g)).toHaveLength(2) // (그림 미리 받기 link는 빼고 센다)
  expect(html).toContain('chars/pig.png')
  expect(html.indexOf('ped-red')).toBeLessThan(html.indexOf('ped-blue'))
  expect(html.indexOf('ped-blue')).toBeLessThan(html.indexOf('ped-green'))
  expect(html).toContain('room/seat.png')
  expect(html).toContain('room/seat-empty.png')
})

test('캐릭터 고르기 창: 12종 모두 누를 수 있고 지금 내 캐릭터만 눌린 표시', () => {
  const html = draw(<CharacterPicker box={{ left: 0, top: 0, width: 900, height: 300 }} current="dog" onPick={() => {}} onClose={() => {}} />)
  expect(labels(html)).toEqual(['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지', '닫기'])
  expect(html).not.toContain('disabled')
  expect(html.match(/aria-pressed="true"/g)).toHaveLength(1)
  expect(html).toMatch(/aria-label="개" aria-pressed="true"/)
})

test('대기실: 방 정보를 받기 전에도 오류가 없다', () => expect(draw(<RoomScreen view={null} />)).toContain('방에 들어가는 중'))

// ---------- 그 밖 ----------
test('닉네임 화면: 손님과 로그인한 사람', () => {
  const guest = draw(<NameScreen onSave={() => {}} onSignIn={() => {}} />)
  expect(guest).toContain('maxLength="8"')
  expect(guest).toContain('최대 8글자')
  expect(guest).not.toContain('name-notice')
  expect(guest).toContain('카카오로 로그인')
  expect(draw(<NameScreen account onSave={() => {}} />)).toContain('게임에서 쓸 닉네임')
  // 저장된 이름이 너무 길 때의 안내, 맵 안처럼 onSignIn이 없으면 로그인 버튼 없음
  const again = draw(<NameScreen onSave={() => {}} notice="8글자까지만 돼요, 다시 정해 주세요" />)
  expect(again).toContain('8글자까지만 돼요, 다시 정해 주세요')
  expect(again).not.toContain('카카오')
})

test('결과 화면: 우승자, 우승자 없이 끝난 판', () => {
  const html = draw(<ResultScreen winner={{ name: '연진', color: '#1e88e5' }} onBack={() => {}} />)
  expect(html).toContain('연진 <em>우승!</em>')
  expect(html).toContain('win-crown') // 우승자 머리 위 왕관
  expect(html).toContain('win-firework') // 뒤에서 터지는 폭죽
  expect(labels(html)).toEqual(['나가기'])
  expect(draw(<ResultScreen winner={null} onBack={() => {}} />)).toContain('게임이 끝났습니다')
})

test('안내 화면: 글과 버튼들', () => {
  const html = draw(<NoticeScreen text="진행 중인 게임이 있어요" actions={[['이어하기', vi.fn()], ['나가기', vi.fn()]]} />)
  expect(html).toContain('진행 중인 게임이 있어요')
  expect(labels(html)).toEqual(['이어하기', '나가기'])
})

test('나무 팻말 그림: 정한 크기 안에 들어가고, 눈이 있으면 위쪽에 눈이 쌓인다', () => {
  for (const snow of [true, false]) {
    const { w, h, pixels } = plankPixels(330, 92, { tone: 'wood', snow })
    for (const p of pixels) {
      expect(Math.min(p.x, p.y)).toBeGreaterThanOrEqual(0)
      expect(p.x + p.w).toBeLessThanOrEqual(w)
      expect(p.y + p.h).toBeLessThanOrEqual(h)
    }
    expect(pixels.some((p) => p.fill === '#eef4ff')).toBe(snow)
  }
})

// ---------- 말 개수 고르기 ----------
test('대기실: 방장에게는 말 개수 버튼 두 개, 고른 쪽이 눌린 모양', () => {
  const html = draw(<RoomScreen view={view({ pieces: 3 })} />)
  expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*>(?:(?!<\/button>).)*3개/)
  expect(html).toMatch(/<button[^>]*aria-pressed="false"[^>]*>(?:(?!<\/button>).)*4개/)
  expect(html).toContain('말 개수')
})

test('대기실: 방장이 아니면 말 개수는 글자로만 보인다', () => {
  const html = draw(<RoomScreen view={view({ pieces: 4, myIndex: 1 })} />)
  expect(html).toContain('말 4개로 해요')
  expect(html).not.toContain('aria-pressed')
})

test('대기실: 나가기 버튼은 왼쪽 위 하나뿐이고 문구는 짧게', () => {
  const html = draw(<RoomScreen view={view({ players: ['연진'] })} />)
  expect(labels(html).filter((l) => l === '나가기')).toHaveLength(1)
  expect(html).toContain('한 명 더 있으면 시작할 수 있어요')
  expect(html).toContain('+ 컴퓨터 추가')
  expect(html).toContain('캐릭터 변경')
  expect(html).toContain('>시작<')
  expect(html).not.toContain('명이서')
})

test.each(VIEWS.filter(([w]) => w >= 667))('%i×%i: 말 개수 버튼은 실제 화면에서 44px 이상', (width, height, safe) => {
  const f = fitScreen({ width, height, safe })
  const at = roomLayout(f)
  expect(at.pieces.height * f.scale).toBeGreaterThanOrEqual(43.5)
  expect((at.pieces.width / 3) * f.scale).toBeGreaterThanOrEqual(43.5)
})

test('대기실: 빼기는 글자 대신 × 그림, 방장 표시는 짧게', () => {
  const html = draw(<RoomScreen view={view({ bots: 1 })} />)
  expect(html).toContain('aria-label="컴퓨터1 빼기"')
  expect(html).not.toContain('>빼기<')
  expect(html).toContain('>방장<')
})

test('대기실: 판과 버튼은 작은 그림을 늘리지 않고 크기에 맞춰 그린다 (간판과 자리 카드만 그림)', () => {
  const html = draw(<RoomScreen view={view({ bots: 1 })} />)
  expect([...new Set([...html.matchAll(/room\/([a-z-]+)\.png/g)].map((m) => m[1]))].sort()).toEqual(['seat', 'seat-empty', 'title'])
})

test.each(VIEWS)('%i×%i: 캐릭터 고르기 창은 내용이 다 들어갈 만큼 크고 화면 안에 있다', (width, height, safe) => {
  const f = fitScreen({ width, height, safe })
  const b = pickerBox(f)
  expect(b.height).toBeGreaterThanOrEqual(300) // 여백 54 + 제목 29 + 두 줄 166 + 닫기 36 + 사이 16
  expect(b.width).toBeGreaterThanOrEqual(604) // 여섯 칸 504 + 사이 40 + 여백 60
  expect(b.top).toBeGreaterThanOrEqual(f.T)
  expect(b.top + b.height).toBeLessThanOrEqual(f.B)
  expect(b.left).toBeGreaterThanOrEqual(f.L)
  expect(right(b)).toBeLessThanOrEqual(f.R)
})

// 수정 요청 2026-12-21: 게임 방법 버튼은 나가기 버튼과 같은 금색 틀 판,
// 설정 버튼은 예전 둥근 네모 모양 그대로 테두리만 금색 (틀 그림을 넣으면 휴대폰에서 이상해 보였다)
test('게임 방법 버튼은 금색 틀 판이고, 설정 버튼은 틀 그림 없는 둥근 네모다', () => {
  const lobby = draw(<EntranceScreen onVillage={() => {}} />)
  expect(lobby).toMatch(/<button[^>]*aria-label="게임 방법"[^>]*>\s*<span class="room-frame"/)
  for (const html of [lobby, draw(<RoomScreen view={view()} />)]) {
    expect(html).toMatch(/<button[^>]*aria-label="설정"[^>]*><svg/)
  }
})

// 수정 요청 2026-12-21: 내 자리만 '캐릭터 변경' 버튼 때문에 캐릭터가 올라가 있었다 → 다른 자리에도 같은 크기 빈칸
test('대기실: 사람·컴퓨터 자리 모두 캐릭터 변경 버튼 자리가 있어서 캐릭터 높이가 같다', () => {
  const html = draw(<RoomScreen view={view({ bots: 1 })} />)
  expect(html.match(/class="room-pill"/g)).toHaveLength(1) // 보이는 버튼은 내 자리에만
  expect(html.match(/class="room-pill blank"/g)).toHaveLength(2) // 민수, 컴퓨터1 자리에는 보이지 않는 빈칸
  expect(html).toContain('캐릭터 변경')
})

test('결과 화면: 다시 모일 수 있으면 [다시 하기]와 [나가기]가 나란히, 예전 서버면 [나가기]만', () => {
  const winner = { name: '연진', color: '#1e88e5' }
  const both = draw(<ResultScreen winner={winner} onBack={() => {}} onAgain={() => {}} />)
  expect(both.indexOf('aria-label="다시 하기"')).toBeGreaterThan(-1)
  expect(both.indexOf('aria-label="다시 하기"')).toBeLessThan(both.indexOf('aria-label="나가기"'))
  const one = draw(<ResultScreen winner={winner} onBack={() => {}} />)
  expect(one).not.toContain('다시 하기')
  expect(one).toContain('aria-label="나가기"')
})
