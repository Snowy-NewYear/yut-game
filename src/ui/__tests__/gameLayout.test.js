// 게임 화면 자리 계산(gameLayout.js) 자동 검사
import { test, expect } from 'vitest'
import { gameLayout } from '../gameLayout.js'

const N = { left: 44, right: 44, top: 0, bottom: 0 } // 양쪽 노치
// 마지막 숫자: 윷판 너비가 적어도 이만큼
const SIZES = [
  [844, 390, N, 480],
  [844, 340, N, 430],
  [667, 331, undefined, 410],
  [844, 390, { ...N, right: 0 }, 480],
  [844, 390, { ...N, bottom: 21 }, 460],
  [1366, 768, undefined, 800],
  [1920, 1080, undefined, 1100],
  [1024, 768, undefined, 580],
]
const hits = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height

test.each(SIZES)('%i×%i: 모두 화면 안, 겹침 없음, 윷판은 그림 비율 그대로', (width, height, safe, minBoard) => {
  const g = gameLayout({ width, height, safe })
  const s = { left: 0, right: 0, top: 0, bottom: 0, ...safe }
  // 완주 팻말은 조작부 안(나무판 위)에 겹치므로 따로 본다. 설정 버튼은 아래에서 따로 본다
  const boxes = [g.bar, g.board, g.panel]
  for (const b of [...boxes, g.settings, g.finish]) {
    // 윷판은 테두리만 노치 쪽에 걸칠 수 있다 (칸은 테두리에서 10% 넘게 안쪽에 있다)
    expect(b.left + (b === g.board ? b.width * 0.1 : 0)).toBeGreaterThanOrEqual(s.left)
    expect(b.top).toBeGreaterThanOrEqual(s.top)
    expect(b.left + b.width).toBeLessThanOrEqual(width - s.right)
    expect(b.top + b.height).toBeLessThanOrEqual(height - s.bottom)
  }
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(hits(a, b)).toBe(false)))
  expect(g.board.left).toBeGreaterThanOrEqual(0)
  expect(Math.abs(g.board.width / g.board.height - 862 / 452)).toBeLessThan(0.02)
  expect(g.board.width).toBeGreaterThanOrEqual(minBoard)
  expect(Math.min(g.finish.width, g.finish.height)).toBeGreaterThanOrEqual(44)
  expect(g.settings.width).toBe(38) // 다른 마을 게임(연날리기)과 같은 크기
  expect(g.dockHeight).toBeGreaterThanOrEqual(34)
  expect(g.buttonHeight).toBeGreaterThanOrEqual(60)
  expect(g.matSize).toBeGreaterThanOrEqual(90)
})

test.each(SIZES)('%i×%i: 설정 버튼은 왼쪽 위 구석, 완주 팻말은 조작부 안 나무판 위', (width, height, safe) => {
  const { board, panel, finish, settings } = gameLayout({ width, height, safe })
  // 설정 버튼은 조작부(윷 던지는 자리)와 겹치지 않고, 윷판과 겹치더라도 그림의 빈 왼쪽 위 모서리에만 걸친다
  expect(hits(settings, panel)).toBe(false)
  // (윷판 그림은 사다리꼴이라 왼쪽 위 칸(10번)이 너비의 27% 자리에 있다. 그 왼쪽 18%까지는 비어 있다)
  expect(settings.left + settings.width).toBeLessThanOrEqual(board.left + board.width * 0.18)
  expect(settings.top + settings.height).toBeLessThanOrEqual(board.top + board.height * 0.2)
  // 완주 팻말은 조작부 안에 들어간다
  expect(finish.left).toBeGreaterThanOrEqual(panel.left)
  expect(finish.left + finish.width).toBeLessThanOrEqual(panel.left + panel.width)
  expect(finish.top).toBeGreaterThanOrEqual(panel.top)
  expect(finish.top + finish.height).toBeLessThanOrEqual(panel.top + panel.height)
})

test.each(SIZES)('%i×%i: 낙으로 나간 가락(나무판 너비의 1.12배까지)이 화면 밖으로 잘리지 않는다', (width, height, safe) => {
  const { panel, matSize } = gameLayout({ width, height, safe })
  const matLeft = panel.left + (panel.width - matSize) / 2
  expect(matLeft + matSize * 1.12).toBeLessThanOrEqual(width - (safe?.right ?? 0))
})
