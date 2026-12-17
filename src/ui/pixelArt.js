// 픽셀 그림을 만드는 공통 도우미 (2D 픽셀 그림체, 눈 내리는 한옥 마을 분위기)
// 그림은 "칸(픽셀)" 단위의 네모 목록으로 만든다: { x, y, w, h, c(CSS 이름) 또는 fill(색) }
// 화면 부품은 이 목록을 받아 네모를 그리기만 한다.
import { POINTS, BOARD_W, ART_H, CORNER_POINTS, CENTER_POINT } from './boardLayout.js'

// 칸마다 색을 칠한 뒤, 같은 줄에서 같은 색이 이어지는 칸들을 네모 하나로 합친다 (그릴 네모 수를 줄이기 위해)
export function makeCanvas(w, h) {
  const cells = Array.from({ length: h }, () => new Array(w).fill(null))
  return {
    set(x, y, paint) {
      if (x >= 0 && y >= 0 && x < w && y < h) cells[y][x] = paint
    },
    rect(x, y, rw, rh, paint) {
      for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) this.set(i, j, paint)
    },
    toPixels() {
      const pixels = []
      cells.forEach((row, y) => {
        let x = 0
        while (x < w) {
          const paint = row[x]
          let end = x + 1
          while (end < w && row[end] === paint) end++
          if (paint) pixels.push({ x, y, w: end - x, h: 1, ...(paint.startsWith('#') ? { fill: paint } : { c: paint }) })
          x = end
        }
      })
      return pixels
    },
  }
}

// 무늬를 늘 같은 자리에 찍기 위한 정해진 순서의 "무작위" 숫자
export function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

// ---------- 윷판 (위에서 내려다본 평평한 판) ----------
// 색은 예전 비스듬한 나무 윷판 그림과 같게: 주황 나무 테두리, 살구색 판, 초록 모서리 칸, 빨강 중앙 칸, 위에 쌓인 눈

export const BOARD_UNIT = 5 // 판 그림 한 칸 = 윷판 좌표 5
const FRAME = 6 // 나무 테두리 두께 (칸)
const BASE = 4 // 아래쪽 판 두께 (칸)
const inCircle = (dx, dy, r) => dx * dx + dy * dy <= r * r + r * 0.8

let boardCache = null

// 윷판 픽셀 그림. 늘 같으므로 한 번만 만든다. 결과의 c는 App.css의 px- 이름
export function boardPixels() {
  if (boardCache) return boardCache
  const W = BOARD_W / BOARD_UNIT // 140
  const H = ART_H / BOARD_UNIT // 144
  const S = W // 판 윗면(정사각형) 크기
  const c = makeCanvas(W, H)
  const u = (v) => Math.round(v / BOARD_UNIT)

  // 1) 판 두께(앞면): 윗면 아래로 진한 나무
  c.rect(1, S - 2, W - 2, BASE + 2, 'px-b-outline')
  c.rect(2, S - 1, W - 4, BASE, 'px-b-side')
  // 2) 나무 테두리: 바깥 선 → 주황 나무 → 위·왼쪽은 밝게, 아래·오른쪽은 어둡게 → 안쪽 선
  c.rect(1, 0, S - 2, S, 'px-b-outline')
  c.rect(0, 1, S, S - 2, 'px-b-outline')
  c.rect(1, 1, S - 2, S - 2, 'px-b-wood')
  c.rect(1, 1, S - 2, 1, 'px-b-wood-light')
  c.rect(1, 1, 1, S - 2, 'px-b-wood-light')
  c.rect(1, S - 2, S - 2, 1, 'px-b-wood-dark')
  c.rect(S - 2, 1, 1, S - 2, 'px-b-wood-dark')
  c.rect(FRAME - 1, FRAME - 1, S - 2 * FRAME + 2, S - 2 * FRAME + 2, 'px-b-wood-dark')
  // 3) 살구색 판과 옅은 무늬
  c.rect(FRAME, FRAME, S - 2 * FRAME, S - 2 * FRAME, 'px-b-paper')
  const rand = seeded(7)
  for (let n = 0; n < 140; n++) {
    const x = FRAME + 1 + Math.floor(rand() * (S - 2 * FRAME - 4))
    const y = FRAME + 1 + Math.floor(rand() * (S - 2 * FRAME - 2))
    c.rect(x, y, 1 + Math.floor(rand() * 3), 1, 'px-b-paper-light')
  }
  // 4) 위 테두리에 쌓인 눈 (울퉁불퉁하게)
  c.rect(2, 0, S - 4, 2, 'px-b-snow')
  for (let x = 3; x < S - 3; x++) if (rand() < 0.55) c.set(x, 2, 'px-b-snow')
  // 5) 선: 두 칸 굵기. 네 변과 두 대각선
  const lo = u(50)
  const hi = u(650)
  c.rect(lo, lo, hi - lo + 2, 2, 'px-b-line')
  c.rect(lo, hi, hi - lo + 2, 2, 'px-b-line')
  c.rect(lo, lo, 2, hi - lo + 2, 'px-b-line')
  c.rect(hi, lo, 2, hi - lo + 2, 'px-b-line')
  for (let k = 0; k <= hi - lo; k++) {
    c.rect(lo + k, lo + k, 2, 2, 'px-b-line') // 10번 → 0번
    c.rect(hi - k, lo + k, 2, 2, 'px-b-line') // 5번 → 15번
  }
  // 6) 칸: 보통 칸은 크림색 동그라미, 모서리는 초록, 중앙은 빨강 (조금 크게)
  for (const [pos, p] of Object.entries(POINTS)) {
    const n = Number(pos)
    const cx = u(p.x)
    const cy = u(p.y)
    const corner = CORNER_POINTS.includes(n)
    const big = corner || n === CENTER_POINT
    const r = big ? 6 : 5
    const fill = corner ? 'px-b-cell-green' : n === CENTER_POINT ? 'px-b-cell-red' : 'px-b-cell'
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (!inCircle(dx, dy, r)) continue
        // 테두리, 아래쪽 그림자, 위쪽 밝은 점
        const edge = !inCircle(dx, dy, r - 1)
        c.set(cx + dx, cy + dy, edge ? 'px-b-cell-outline' : dy >= r - 2 ? `${fill}-dark` : fill)
      }
    }
    c.set(cx - 2, cy - r + 2, `${fill}-light`)
    c.set(cx - 1, cy - r + 2, `${fill}-light`)
  }

  boardCache = c.toPixels()
  return boardCache
}
