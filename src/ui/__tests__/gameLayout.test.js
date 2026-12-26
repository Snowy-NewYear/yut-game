// 게임 화면 자리 계산(gameLayout.js) 자동 검사
import { test, expect } from 'vitest'
import { gameLayout } from '../gameLayout.js'

const N = { left: 44, right: 44, top: 0, bottom: 0 } // 양쪽 노치
// 마지막 숫자: 윷판 높이가 적어도 이만큼
const SIZES = [
  [844, 390, N, 280],
  [844, 340, N, 230],
  [667, 331, undefined, 230],
  [844, 390, { ...N, right: 0 }, 280],
  [844, 390, { ...N, bottom: 21 }, 260],
  [1366, 768, undefined, 560],
  [1920, 1080, undefined, 800],
  [1024, 768, undefined, 500],
]
const hits = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height

test.each(SIZES)('%i×%i: 모두 화면 안, 겹침 없음, 윷판은 정사각형 그림 비율 그대로', (width, height, safe, minBoard) => {
  const g = gameLayout({ width, height, safe })
  const s = { left: 0, right: 0, top: 0, bottom: 0, ...safe }
  // 완주 팻말은 윷판 가장자리에 살짝 걸칠 수 있으므로 겹침 검사에서 뺀다 (자리는 아래에서 본다)
  const boxes = [g.bar, g.board, g.panel, g.settings, g.leave]
  for (const b of [...boxes, g.finish]) {
    expect(b.left).toBeGreaterThanOrEqual(s.left)
    expect(b.top).toBeGreaterThanOrEqual(s.top)
    expect(b.left + b.width).toBeLessThanOrEqual(width - s.right)
    expect(b.top + b.height).toBeLessThanOrEqual(height - s.bottom)
  }
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(hits(a, b)).toBe(false)))
  expect(Math.abs(g.board.width / g.board.height - 700 / 700)).toBeLessThan(0.02)
  expect(g.board.height).toBeGreaterThanOrEqual(minBoard)
  expect(Math.min(g.finish.width, g.finish.height)).toBeGreaterThanOrEqual(44)
  expect(g.dockHeight).toBeGreaterThanOrEqual(34)
  expect(g.settings.width).toBe(height < 500 ? 38 : Math.min(76, Math.max(54, Math.round(height * 0.07))))
  expect(g.buttonHeight).toBeGreaterThanOrEqual(60)
  expect(g.matSize).toBeGreaterThanOrEqual(90)
})

test.each(SIZES)('%i×%i: 설정은 왼쪽 위 구석, 나가기 버튼은 윷판과 조작부 사이 위, 완주 팻말은 도착점 바로 옆에 작게 (조작부·바와 안 겹침)', (width, height, safe) => {
  const { board, leave, settings, finish, panel, bar } = gameLayout({ width, height, safe })
  expect(settings.left + settings.width).toBeLessThanOrEqual(board.left)
  expect(leave.height).toBe(settings.height)
  expect(board.left + board.width).toBeLessThanOrEqual(leave.left)
  expect(leave.left + leave.width).toBeLessThanOrEqual(panel.left)
  expect(settings.top).toBe(leave.top)
  expect(hits(finish, panel)).toBe(false)
  expect(hits(finish, bar)).toBe(false)
  expect(finish.width).toBeLessThanOrEqual(104)
  // 도착점(윷판 오른쪽 아래 칸) 가까이: 윷판 오른쪽 끝에 붙어 있고, 높이는 도착점 근처
  const goalY = board.top + (650 * board.height) / 700
  expect(Math.abs(finish.left - (board.left + board.width))).toBeLessThanOrEqual(finish.width)
  expect(Math.abs(finish.top + finish.height / 2 - goalY)).toBeLessThanOrEqual(finish.height)
})

test.each(SIZES)('%i×%i: 낙으로 나간 가락(나무판 너비의 1.12배까지)이 화면 밖으로 잘리지 않는다', (width, height, safe) => {
  const { panel, matSize } = gameLayout({ width, height, safe })
  const matLeft = panel.left + (panel.width - matSize) / 2
  expect(matLeft + matSize * 1.12).toBeLessThanOrEqual(width - (safe?.right ?? 0))
})

test.each([...SIZES, [740, 360, undefined]])('%i×%i: 이모지 버튼은 조작부 왼쪽 아래, 창은 그 위. 윷판·팻말·나가기를 가리지 않고, 이모지는 말보다 작다', (width, height, safe) => {
  const { board, leave, finish, panel, bar, settings, emoji } = gameLayout({ width, height, safe })
  const { button, picker } = emoji
  for (const b of [button, picker]) for (const other of [board, leave, finish, panel, bar]) expect(hits(b, other)).toBe(false)
  expect(hits(button, picker)).toBe(false)
  expect(button.width).toBe(settings.width)
  expect(button.left + button.width).toBeLessThan(panel.left)
  expect(picker.top + picker.height).toBeLessThan(button.top)
  // 윷판 위 말의 크기: 윷판 588px일 때 64px (2026-12-26 잰 값)
  const piece = (board.width * 64) / 588
  for (const size of [emoji.icon, emoji.bubble]) expect(size).toBeLessThan(piece)
  expect(emoji.bubble).toBeLessThan(bar.height)
})
