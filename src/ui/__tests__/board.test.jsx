// 윷판 화면 부품(Board.jsx) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Board, { HIT } from '../Board.jsx'
import { BOARD_H, BOARD_W, POINTS, BOARD_ART } from '../boardLayout.js'
import { createGame, PLAYER_COLORS } from '../../rules/game.js'
import { GLOW } from '../aura.js'
import { arrowTip } from '../GoldArrow.jsx'
import { setPiece } from '../../rules/__tests__/helpers.js'

const draw = (props) => renderToStaticMarkup(<Board hitRadius={56} {...props} />)
const count = (html, re) => (html.match(re) ?? []).length

test('윷판은 위에서 내려다본 평평한 픽셀 그림 한 장이다', () => {
  const html = draw({ state: createGame(['가', '나']) })
  expect(html).toContain('viewBox="0 0 700 700"')
  expect(html).toContain('game/yut-board.png')
  expect(html).not.toContain('>출발점<')
})

test('판 그림 속 칸(22~294, 가운데 158)이 윷판 좌표의 칸(50~650, 가운데 350)에 맞는다', () => {
  const at = (px) => BOARD_ART.x + (px * BOARD_ART.size) / 316
  expect(at(22)).toBeCloseTo(POINTS[10].x, 5)
  expect(at(158)).toBeCloseTo(POINTS[22].x, 5)
  expect(at(294)).toBeCloseTo(POINTS[0].x, 5)
  expect(BOARD_ART.x).toBeGreaterThanOrEqual(0)
  expect(BOARD_ART.x + BOARD_ART.size).toBeLessThanOrEqual(700)
})

test('고를 수 있는 말에는 누르는 영역이 있다', () => {
  const state = setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5])
  const html = draw({ state, clickablePieceIds: [0] })
  expect(count(html, /<rect[^>]*class="hit"/g)).toBe(1)
  expect(html).toMatch(/<rect x="-56"[^>]*width="112"[^>]*class="hit"/)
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
    expect(p.y).toBeLessThanOrEqual(BOARD_H - 50)
  }
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(48)))
})

test('누르는 영역은 눈에 보이는 말 전체(머리 끝부터 받침대까지)를 덮는다', () => {
  expect(HIT.top).toBeLessThanOrEqual(-70) // 캐릭터 그림의 위
  expect(HIT.bottom).toBeGreaterThanOrEqual(22) // 받침대의 아래
  expect(HIT.half).toBeGreaterThanOrEqual(38) // 받침대 너비의 절반
})

test('세로로 붙어 있는 말: 앞 말의 누르는 영역이 뒤 말의 영역과 겹치지 않는다', () => {
  for (const [front, back] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [15, 14], [14, 13], [13, 12], [12, 11], [11, 10]]) {
    expect(POINTS[back].y + HIT.bottom).toBeLessThan(POINTS[front].y + HIT.top)
  }
})

test('발밑 반짝임은 누구 말이든 같은 밝은 금빛이다', () => {
  // 0번 플레이어가 대기실에서 파란 자리였던 경우에도
  const blue = PLAYER_COLORS[1]
  const s = setPiece(createGame(['가', '나'], [{ color: blue }, { color: PLAYER_COLORS[0] }]), 0, 'board', 5, [0, 5])
  const html = draw({ state: s, clickablePieceIds: [0] })
  const id = html.match(/class="aura"[^>]*fill="url\(#([^)]+)\)"/)[1]
  const grad = html.match(new RegExp(`<radialGradient id="${id}">.*?</radialGradient>`))[0]
  expect(grad).toContain(`stop-color="${GLOW}"`)
})

test('갈 곳의 누르는 영역은 반투명한 말 전체다', () => {
  const targets = [{ key: '0', to: 2, finishes: false, stacks: false, resultLabel: '개', label: '개: 2번 칸으로 이동' }]
  const html = draw({ state: createGame(['가', '나']), targets })
  expect(html).toMatch(new RegExp(`<rect x="-56" y="${HIT.top}" width="112" height="${HIT.bottom - HIT.top}" class="hit"`))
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

test('움직일 수 있는 말마다 머리 위에 화살표 하나 (업힌 묶음도 하나). 말을 고르거나 내 차례가 아니면 없다', () => {
  let s = setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5])
  s = setPiece(setPiece(setPiece(s, 1, 'board', 5, [0, 5]), 2, 'board', 9, [0, 9]), 4, 'board', 12, [0, 12])
  expect(count(draw({ state: s, clickablePieceIds: [0, 2, 3] }), /class="piece-arrow"/g)).toBe(2) // 3번은 출발 전 말
  expect(draw({ state: s, selectedPieceId: 0 })).not.toContain('piece-arrow')
  expect(draw({ state: s })).not.toContain('piece-arrow')
})

test('높은 모자를 쓰면 화살표가 조금 올라가지만, 맨 윗줄에서는 잘리지 않게 그대로다', () => {
  expect(arrowTip(null, 290)).toBe(-66)
  expect(arrowTip(4, 290)).toBe(-66) // 낮은 머리에 맞춰 내려오지는 않는다
  expect(arrowTip(-4, 290)).toBeLessThan(-66)
  expect(arrowTip(-14, 290)).toBe(-86) // 뒤 칸의 말을 가리지 않을 만큼만
  expect(arrowTip(-14, 50)).toBe(-66)
})

test('화살표를 눌러도 그 말이 골라진다. 화살표의 누르는 영역은 말들보다 뒤에 있어 다른 말을 가로채지 않는다', () => {
  const s = setPiece(createGame(['가', '나']), 0, 'board', 3, [0, 1, 2, 3])
  const html = draw({ state: s, clickablePieceIds: [0] })
  expect(count(html, /class="arrow-hit"/g)).toBe(1)
  expect(html.indexOf('class="arrow-hit"')).toBeLessThan(html.indexOf('class="piece clickable"'))
})

test('말을 고른 뒤에도 다른 내 말을 바로 누를 수 있다 (화살표와 반짝임은 없이)', () => {
  const s = setPiece(setPiece(createGame(['가', '나']), 0, 'board', 5, [0, 5]), 1, 'board', 9, [0, 9])
  const html = draw({ state: s, selectedPieceId: 0, clickablePieceIds: [1] })
  expect(count(html, /class="hit"/g)).toBe(1)
  expect(html).not.toContain('piece-arrow')
  expect(html).not.toContain('arrow-hit')
  expect(count(html, /class="aura"/g)).toBe(0)
})
