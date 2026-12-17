// 윷판 화면 부품(Board.jsx) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Board, { BODY_CY, BODY_RY } from '../Board.jsx'
import { BOARD_H, BOARD_W, POINTS } from '../boardLayout.js'
import { createGame, PLAYER_COLORS } from '../../rules/game.js'
import { AURA_COLORS, auraOf } from '../aura.js'
import { setPiece } from '../../rules/__tests__/helpers.js'

const draw = (props) => renderToStaticMarkup(<Board hitRadius={56} {...props} />)
const count = (html, re) => (html.match(re) ?? []).length

test('윷판은 위에서 내려다본 평평한 나무 판이다 (매끈한 선 그림)', () => {
  const html = draw({ state: createGame(['가', '나']) })
  expect(html).toContain('viewBox="0 0 700 725"')
  expect(html).toContain('class="board-art"')
  expect(html).not.toContain('px-b-')
  expect(html).not.toContain('game/board.png')
  expect(html).not.toContain('>출발점<')
})

test('윷판 그림의 모든 칸 자리에 칸이 있다: 모서리 4칸은 녹색, 가운데 1칸은 붉은색, 나머지는 상아색', () => {
  const html = draw({ state: createGame(['가', '나']) })
  for (const p of Object.values(POINTS)) expect(html).toContain(`translate(${p.x} ${p.y})`)
  expect(count(html, /class="ba-cell ba-cell-green"/g)).toBe(4)
  expect(count(html, /class="ba-cell ba-cell-red"/g)).toBe(1)
  expect(count(html, /class="ba-cell ba-cell-plain"/g)).toBe(Object.keys(POINTS).length - 5)
})

test('고를 수 있는 말에는 누르는 영역이 있다', () => {
  const state = setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5])
  const html = draw({ state, clickablePieceIds: [0] })
  expect(count(html, /<ellipse[^>]*class="hit"/g)).toBe(1)
  expect(html).toMatch(/<ellipse rx="56"[^>]*class="hit"/)
})

test('고를 수 없는 말에는 누르는 영역이 없다', () => {
  const state = setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5])
  expect(draw({ state })).not.toContain('class="hit"')
})

test('도착 칸에도 누르는 영역이 있다', () => {
  const targets = [{ key: '0', to: 8, finishes: false, stacks: false, resultLabel: '걸', label: '걸: 8번 칸으로 이동' }]
  expect(count(draw({ state: createGame(['가', '나']), targets }), /class="hit"/g)).toBe(1)
})

test('완주 후보는 판에 그리지 않는다', () => {
  const targets = [{ key: '0', to: null, finishes: true, stacks: false, resultLabel: '도', label: '도: 완주' }]
  expect(draw({ state: createGame(['가', '나']), targets })).not.toContain('class="target"')
})

test('완주 대기 글자는 판 안에 있다', () => {
  const state = setPiece(createGame(['가', '나']), 0, 'waiting', 0, [0, 19, 0])
  const text = draw({ state }).match(/<text[^>]*>완주 대기 중<\/text>/)[0]
  expect(Number(text.match(/ x="(\d+)"/)[1])).toBeLessThanOrEqual(BOARD_W - 30)
  expect(Number(text.match(/ y="(\d+)"/)[1])).toBeLessThanOrEqual(BOARD_W - 30)
  expect(text).toContain('text-anchor="end"')
})

test('맨 위 줄에서는 "업기" 글자가 칸 아래에 나와 잘리지 않는다', () => {
  const targets = [{ key: '0', to: 7, finishes: false, stacks: true, resultLabel: '개', label: '개: 7번 칸으로 이동' }]
  const text = draw({ state: createGame(['가', '나']), targets }).match(/<text[^>]*>업기<\/text>/)[0]
  expect(Number(text.match(/ y="(-?\d+)"/)[1])).toBeGreaterThanOrEqual(0)
})

test('움직일 수 있는 말마다 아우라 하나 (업힌 묶음도 하나), 다른 말에는 없다', () => {
  let s = setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5])
  s = setPiece(setPiece(setPiece(s, 1, 'board', 5, [0, 5]), 2, 'board', 9, [0, 9]), 4, 'board', 12, [0, 12])
  const html = draw({ state: s, clickablePieceIds: [0, 2] })
  expect(count(html, /class="aura"/g)).toBe(2)
  expect(html).not.toContain('piece-halo')
  expect(draw({ state: s })).not.toContain('class="aura')
})

test('말을 고르면 고른 말의 아우라만 켜진 채로 남는다', () => {
  const s = setPiece(setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5]), 1, 'board', 9, [0, 9])
  const html = draw({ state: s, selectedPieceId: 1 })
  expect(count(html, /class="aura on"/g)).toBe(1)
  expect(count(html, /class="aura"/g)).toBe(0)
})

test('아우라는 모든 말보다 먼저(뒤에) 그린다', () => {
  const s = setPiece(setPiece(createGame(['가', '나']), 4, 'board', 1, [0, 1]), 0, 'board', 9, [0, 9])
  const html = draw({ state: s, clickablePieceIds: [0] })
  expect(html.indexOf('class="aura"')).toBeLessThan(html.indexOf('class="piece'))
})

test('판 위의 말은 그 사람의 캐릭터가 자기 색 받침대 위에 선 모습이다 (같은 캐릭터도 받침대로 구분)', () => {
  let s = createGame(['가', '나'], [{ color: '#43a047', character: 'pig' }, { color: '#e53935', character: 'pig' }])
  s = setPiece(s, 0, 'board', 3, [0, 1, 2, 3])
  s = setPiece(s, 4, 'board', 7, [0, 5, 6, 7])
  const html = renderToStaticMarkup(<Board state={s} />)
  expect(html.match(/chars\/pig\.png/g)).toHaveLength(2)
  const pedOf = (name) => html.slice(html.indexOf(`aria-label="${name}의 말`)).match(/ped-(\w+)/)[1]
  expect([pedOf('가'), pedOf('나')]).toEqual(['green', 'red'])
})

test('아래 칸의 말이 위 칸의 말을 가리도록 나중에 그린다', () => {
  let s = setPiece(createGame(['가', '나']), 0, 'board', 2, [0, 1, 2])
  s = setPiece(s, 4, 'board', 3, [0, 1, 2, 3])
  const html = draw({ state: s })
  expect(html.indexOf('3번 칸')).toBeLessThan(html.indexOf('2번 칸'))
})

test('29칸이 모두 윷판 그림 안에 있고 서로 겹치지 않는다', () => {
  const all = Object.values(POINTS)
  expect(all).toHaveLength(29)
  for (const p of all) {
    expect(p.x).toBeGreaterThanOrEqual(50)
    expect(p.x).toBeLessThanOrEqual(BOARD_W - 50)
    expect(p.y).toBeGreaterThanOrEqual(50)
    expect(p.y).toBeLessThanOrEqual(BOARD_H - 70)
  }
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(48)))
})

test('세로로 붙어 있는 말: 앞 말의 누르는 영역이 뒤 말의 몸통 가운데를 덮지 않는다', () => {
  for (const [front, back] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [15, 14], [14, 13], [13, 12], [12, 11], [11, 10]]) {
    const frontTop = POINTS[front].y + BODY_CY - BODY_RY
    const backMiddle = POINTS[back].y + BODY_CY
    expect(backMiddle).toBeLessThan(frontTop)
  }
})

test('아우라 색은 받침대 색(대기실 자리 색)을 따른다: 차례 순서와 상관없이', () => {
  // 0번 플레이어가 대기실에서 파란 자리였던 경우
  const blue = PLAYER_COLORS[1]
  const s = setPiece(createGame(['가', '나'], [{ color: blue }, { color: PLAYER_COLORS[0] }]), 0, 'board', 5, [0, 5])
  const html = draw({ state: s, clickablePieceIds: [0] })
  const id = html.match(/class="aura"[^>]*fill="url\(#([^)]+)\)"/)[1]
  const grad = html.match(new RegExp(`<radialGradient id="${id}">.*?</radialGradient>`))[0]
  expect(grad).toContain(`stop-color="${auraOf(blue)}"`)
  expect(auraOf(blue)).toBe(AURA_COLORS[1])
})

test('말을 고르면 갈 칸마다 그 말이 반투명하게 미리 서 있다', () => {
  const targets = [
    { key: '0', to: 2, finishes: false, stacks: false, resultLabel: '개', label: '개: 2번 칸으로 이동' },
    { key: '1', to: 3, finishes: false, stacks: false, resultLabel: '걸', label: '걸: 3번 칸으로 이동' },
  ]
  const s = createGame(['가', '나'])
  expect(count(draw({ state: s, targets, selectedPieceId: 0 }), /class="ghost"/g)).toBe(2)
  expect(draw({ state: s, targets })).not.toContain('class="ghost"')
})

test('갈 칸 위에는 결과 이름(도·개·걸…)을 적지 않는다 (화면 읽기용 이름에는 있다)', () => {
  const targets = [{ key: '0', to: 3, finishes: false, stacks: false, resultLabel: '걸', label: '걸: 3번 칸으로 이동' }]
  const html = draw({ state: createGame(['가', '나']), targets, selectedPieceId: 0 })
  expect(html).not.toMatch(/<text[^>]*>걸<\/text>/)
  expect(html).toContain('aria-label="걸: 3번 칸으로 이동"')
})
