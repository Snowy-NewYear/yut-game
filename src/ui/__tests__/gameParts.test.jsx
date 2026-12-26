// 출발 대기(HomeDock), 완주 자리(FinishSpot), 플레이어 바(PlayerBar) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup as draw } from 'react-dom/server'
import HomeDock from '../HomeDock.jsx'
import FinishSpot from '../FinishSpot.jsx'
import { gameLayout } from '../gameLayout.js'
import PlayerBar from '../PlayerBar.jsx'
import ResultScreen from '../ResultScreen.jsx'
import EmojiButton, { EmojiPicker } from '../EmojiButton.jsx'
import { EMOJIS } from '../../rules/emojis.js'
import { createGame, PLAYER_COLORS } from '../../rules/game.js'
import { GLOW } from '../aura.js'
import { setPiece } from '../../rules/__tests__/helpers.js'

const count = (html, re) => (html.match(re) ?? []).length
const seatsOf = (n, status = 'playing') => Array.from({ length: n }, () => ({ kind: 'human', status }))

test('출발 대기는 차례인 사람의 출발 전 말만 보여 준다', () => {
  const s = { ...setPiece(createGame(['가', '나']), 4, 'board', 3, [0, 3]), current: 1 }
  const html = draw(<HomeDock state={s} />)
  expect(count(html, /piece-icon/g)).toBe(3)
  expect(html).toContain('나의 출발 전 말 3개')
})

test('꺼낼 수 있으면 상자 전체가 버튼 하나, 아니면 눌리지 않는다', () => {
  const s = createGame(['가', '나'])
  const on = draw(<HomeDock state={s} clickablePieceIds={[0]} />)
  expect(count(on, /<button/g)).toBe(1)
  expect(on).not.toContain('disabled')
  expect(draw(<HomeDock state={s} />)).toContain('disabled')
})

test('판 위의 말만 고를 수 있을 때는 출발 대기가 눌리지 않는다', () => {
  const s = setPiece(createGame(['가', '나']), 0, 'board', 1, [0, 1])
  expect(draw(<HomeDock state={s} clickablePieceIds={[0]} />)).toContain('disabled')
})

test('대기 상자를 누르면 대표 말의 id를 알려 준다', () => {
  const s = setPiece(createGame(['가', '나']), 0, 'board', 1, [0, 1])
  let got = null
  const el = HomeDock({ state: s, clickablePieceIds: [0, 1], size: 92, onPieceClick: (id) => (got = id) })
  el.props.onClick()
  expect(got).toBe(1)
})

test('출발 전 말이 없으면 빈 자리만 있다', () => {
  let s = createGame(['가', '나'])
  for (const id of [0, 1, 2, 3]) s = setPiece(s, id, 'board', id + 1, [0, id + 1])
  const html = draw(<HomeDock state={s} clickablePieceIds={[0]} />)
  expect(count(html, /piece-icon/g)).toBe(0)
  expect(html).toContain('disabled')
})

test('완주 자리는 완주 후보가 있을 때만 보인다', () => {
  expect(draw(<FinishSpot />)).toBe('')
  const html = draw(<FinishSpot target={{ key: '1', finishes: true, resultLabel: '도', label: '도: 완주' }} />)
  expect(html).toContain('완주')
  expect(html).toContain('>도<')
  expect(html).toContain('aria-label="도: 완주"')
})

test.each([2, 3, 4])('플레이어 바: %i명이면 %i칸, 차례인 칸만 강조', (n) => {
  const html = draw(<PlayerBar state={{ ...createGame(['가', '나', '다', '라'].slice(0, n)), current: 1 }} seats={seatsOf(n)} mySeat={0} />)
  expect(count(html, /class="pl(?: cur)?"/g)).toBe(n)
  expect(count(html, /class="pl cur"/g)).toBe(1)
})

test('플레이어 바: 완주 수, 완주 대기, 자동 진행, 나감', () => {
  let s = createGame(['가', '나'])
  s = setPiece(setPiece(setPiece(s, 0, 'done'), 1, 'done'), 2, 'waiting', 0, [0, 19, 0])
  const html = draw(<PlayerBar state={s} seats={[{ kind: 'human', status: 'away' }, { kind: 'human', status: 'left' }]} mySeat={1} />)
  expect(html).toContain('완주 2/4')
  expect(html).toContain('대기 1')
  expect(html).toContain('자동')
  expect(html).toContain('나감')
})

// 컴퓨터 이름 앞의 CPU 표시는 뺐다 (이름이 '컴퓨터1'이라 따로 알릴 필요 없음, 수정 요청 2026-12-21)
test('플레이어 바: 컴퓨터와 나', () => {
  const html = draw(<PlayerBar state={createGame(['가', '컴퓨터1'])} seats={[{ kind: 'human', status: 'playing' }, { kind: 'bot', status: 'bot' }]} mySeat={0} />)
  expect(html).not.toContain('CPU')
  expect(html).toContain('컴퓨터1')
  // 내 칸은 닉네임 대신 "나" (사용자 결정 2026-12-26: 휴대폰에서 이름이 잘려서)
  expect(html).toContain('<span class="nm">나</span>')
  expect(html).not.toContain('>가<')
  expect(html).not.toContain('(나)')
})

test('플레이어 바: 이모지를 보낸 사람 칸에만 말풍선이 뜨고, 그동안 이름은 숨긴다', () => {
  const s = createGame(['가', '다라'])
  const html = draw(<PlayerBar state={s} seats={seatsOf(2)} mySeat={0} emojis={{ 1: { emoji: 'heart', key: 1 } }} />)
  expect(count(html, /class="pl-emoji"/g)).toBe(1)
  expect(html).toContain('emoji/heart.png')
  expect(html).toContain('다라: 하트')
  expect(count(html, /class="pl-who talking"/g)).toBe(1)
  expect(draw(<PlayerBar state={s} seats={seatsOf(2)} mySeat={0} />)).not.toContain('pl-emoji')
})

test('플레이어 바: 10글자 이름이 모두 자동이어도 완주 수는 따로 남는다', () => {
  const s = createGame(['가나다라마바사아자차', '가나다라마바사아자차', '가나다라마바사아자차', '가나다라마바사아자차'])
  const html = draw(<PlayerBar state={s} seats={seatsOf(4, 'away')} mySeat={0} />)
  expect(count(html, /class="nm"/g)).toBe(4)
  expect(count(html, /class="dn"[^>]*aria-label="완주 0\/4"/g)).toBe(4)
})

test('플레이어 바: 이름 묶음과 상태 묶음이 나뉘어 있다 (작은 휴대폰에서 두 줄로 쌓기 위해)', () => {
  const s = setPiece(createGame(['가나다라마바사아자차', '나']), 0, 'waiting', 0, [0, 19, 0])
  const html = draw(<PlayerBar state={s} seats={seatsOf(2, 'away')} mySeat={1} />)
  expect(html).toMatch(/class="pl-who">.*?가나다라마바사아자차<\/span><\/span><span class="pl-meta">.*?자동.*?대기 1.*?완주 0\/4/)
})

test('출발 대기: 꺼낼 수 있으면 말 하나에만 아우라, 고르면 켜진 아우라 하나, 아니면 없음', () => {
  const s = createGame(['가', '나'])
  expect(count(draw(<HomeDock state={s} clickablePieceIds={[0]} />), /class="dock-aura"/g)).toBe(1)
  const on = draw(<HomeDock state={s} selectedPieceId={0} />)
  expect(count(on, /class="dock-aura on"/g)).toBe(1)
  expect(count(on, /class="dock-aura"/g)).toBe(0)
  expect(draw(<HomeDock state={s} />)).not.toContain('dock-aura')
})

test('출발 대기: 판 위의 말을 골랐을 때는 아우라가 없다', () => {
  const s = setPiece(createGame(['가', '나']), 0, 'board', 3, [0, 3])
  expect(draw(<HomeDock state={s} selectedPieceId={0} />)).not.toContain('dock-aura')
})

test('완주 팻말: 완주할 수 있는 말을 고르기 전에는 아무것도 없고, 고르면 큰 글자와 쓸 결과가 나온다', () => {
  expect(draw(<FinishSpot width={92} height={110} />)).toBe('')
  const html = draw(<FinishSpot target={{ key: '1', resultLabel: '윷', label: '윷: 완주' }} width={92} height={110} />)
  expect(html).toContain('완주!')
  expect(html).toContain('>윷<')
  expect(html).toContain('class="finish-spot"')
})

test('완주 팻말을 누르면 그 이동의 key를 알려 준다', () => {
  let got = null
  FinishSpot({ target: { key: '3', resultLabel: '도', label: '도: 완주' }, width: 92, height: 110, onClick: (k) => (got = k) }).props.onClick()
  expect(got).toBe('3')
})

test('완주한 말은 윷판 밖, 완주 팻말 쪽으로 나간다', () => {
  const { exit, finish, board } = gameLayout({ width: 1600, height: 900 })
  expect(exit.x).toBeGreaterThan(700)
  expect(Math.abs(board.top + (exit.y * board.height) / 700 - (finish.top + finish.height / 2))).toBeLessThan(2)
})

test('플레이어 바와 출발 대기도 받침대 위 캐릭터로 보여 준다', () => {
  const s = createGame(['가', '나'], [{ color: '#1e88e5', character: 'dog' }, { color: '#fdd835', character: 'cow' }])
  const bar = draw(<PlayerBar state={s} seats={seatsOf(2)} mySeat={0} />)
  expect(bar).toContain('chars/dog.png')
  expect(bar).toContain('ped-blue')
  expect(bar).toContain('chars/cow.png')
  expect(bar).toContain('ped-yellow')
  expect(draw(<HomeDock state={s} />)).toContain('chars/dog.png')
})

test('출발 대기: 반짝임은 누구 말이든 같은 밝은 금빛이다', () => {
  // 0번 플레이어가 대기실에서 초록 자리였던 경우에도
  const s = createGame(['가', '나'], [{ color: PLAYER_COLORS[2] }, { color: PLAYER_COLORS[0] }])
  const html = draw(<HomeDock state={s} clickablePieceIds={[0]} />)
  expect(html).toContain(`--g:${GLOW}`)
})

test('출발 대기: 말 3개 게임은 칸 3개를 한 줄로, "대기 말" 글자와 함께', () => {
  const html = draw(<HomeDock state={createGame(['가', '나'], [], { pieces: 3 })} height={40} />)
  expect(count(html, /class="dock-cell"/g)).toBe(3)
  expect(html).toContain('class="dock-grid row"')
  expect(html).toContain('대기 말')
})

test('플레이어 바: 완주 표시는 말 모양을 개수만큼, 완주한 만큼 채운다', () => {
  let s = createGame(['가', '나'])
  s = setPiece(s, 0, 'done')
  const html = draw(<PlayerBar state={s} seats={seatsOf(2)} mySeat={0} />)
  expect(count(html, /class="pm/g)).toBe(8)
  expect(count(html, /class="pm on"/g)).toBe(1)
})

test('플레이어 바: 말 3개 게임은 완주 0/3', () => {
  const html = draw(<PlayerBar state={createGame(['가', '나'], [], { pieces: 3 })} seats={seatsOf(2)} mySeat={0} />)
  expect(html).toContain('완주 0/3')
  expect(html).not.toContain('완주 0/4')
})

test('우승 화면: 고른 말 개수로 문구', () => {
  const winner = { name: '가', color: '#e53935', character: 'rabbit' }
  expect(draw(<ResultScreen winner={winner} pieces={3} onBack={() => {}} />)).toContain('말 3개를 가장 먼저 완주했어요!')
  expect(draw(<ResultScreen winner={winner} onBack={() => {}} />)).toContain('말 4개를 가장 먼저 완주했어요!')
})

test('이모지 창: 이모지 6개가 버튼으로 나오고, 누르면 그 이모지를 알려 준다', () => {
  const box = gameLayout({ width: 844, height: 390 }).emoji
  let got = null
  const html = draw(<EmojiPicker box={box} onPick={() => {}} />)
  expect(count(html, /<button/g)).toBe(6)
  for (const { id, label } of EMOJIS) {
    expect(html).toContain(`emoji/${id}.png`)
    expect(html).toContain(`aria-label="${label}"`)
  }
  EmojiPicker({ box, onPick: (id) => (got = id) }).props.children[1].props.onClick()
  expect(got).toBe('heart')
})

test('이모지 버튼: 처음에는 창이 닫혀 있다', () => {
  const html = draw(<EmojiButton box={gameLayout({ width: 844, height: 390 }).emoji} onSend={() => {}} />)
  expect(html).toContain('aria-expanded="false"')
  expect(count(html, /<button/g)).toBe(1)
})
