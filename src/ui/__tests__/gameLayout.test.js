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
  const boxes = [g.bar, g.board, g.panel, g.home, g.finish, g.settings]
  for (const b of boxes) {
    expect(b.left).toBeGreaterThanOrEqual(s.left)
    expect(b.top).toBeGreaterThanOrEqual(s.top)
    expect(b.left + b.width).toBeLessThanOrEqual(width - s.right)
    expect(b.top + b.height).toBeLessThanOrEqual(height - s.bottom)
  }
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(hits(a, b)).toBe(false)))
  expect(Math.abs(g.board.width / g.board.height - 700 / 750)).toBeLessThan(0.02)
  expect(g.board.height).toBeGreaterThanOrEqual(minBoard)
  expect(Math.min(g.finish.width, g.finish.height, g.home.width, g.home.height)).toBeGreaterThanOrEqual(44)
  expect(g.settings.width).toBe(height < 500 ? 38 : Math.min(76, Math.max(54, Math.round(height * 0.07))))
  expect(g.buttonHeight).toBeGreaterThanOrEqual(60)
  expect(g.matSize).toBeGreaterThanOrEqual(90)
})

test.each(SIZES)('%i×%i: 설정 버튼은 왼쪽 위 구석, 출발 대기는 윷판 오른쪽 아래, 완주 팻말은 그 바로 위', (width, height, safe) => {
  const { board, settings, home, finish, panel } = gameLayout({ width, height, safe })
  expect(settings.left + settings.width).toBeLessThanOrEqual(board.left)
  expect(home.left).toBeGreaterThanOrEqual(board.left + board.width)
  expect(home.left + home.width).toBeLessThanOrEqual(panel.left)
  expect([finish.left, finish.width]).toEqual([home.left, home.width])
  expect(home.top - (finish.top + finish.height)).toBeLessThanOrEqual(8)
})

test.each(SIZES)('%i×%i: 낙으로 나간 가락(나무판 너비의 1.12배까지)이 화면 밖으로 잘리지 않는다', (width, height, safe) => {
  const { panel, matSize } = gameLayout({ width, height, safe })
  const matLeft = panel.left + (panel.width - matSize) / 2
  expect(matLeft + matSize * 1.12).toBeLessThanOrEqual(width - (safe?.right ?? 0))
})
