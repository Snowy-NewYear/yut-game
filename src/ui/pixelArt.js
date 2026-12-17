// 픽셀 그림을 만드는 공통 도우미 (2D 픽셀 그림체, 눈 내리는 한옥 마을 분위기)
// 그림은 "칸(픽셀)" 단위의 네모 목록으로 만든다: { x, y, w, h, c(CSS 이름) 또는 fill(색) }
// 화면 부품은 이 목록을 받아 네모를 그리기만 한다.
import { POINTS, BOARD_W, BOARD_H, CORNER_POINTS, CENTER_POINT } from './boardLayout.js'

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
// 짙은 원목 테두리 + 네 모서리 놋쇠 장식, 은은한 한지 결이 있는 판, 단청 녹색 모서리 칸·적색 중앙 칸.
// 판 안쪽은 길이 잘 보이도록 무늬를 넣지 않는다. 출발점 옆에는 가는 방향 화살표.

export const BOARD_UNIT = 5 // 판 그림 한 칸 = 윷판 좌표 5
const FRAME = 6 // 나무 테두리 두께 (칸)
const BASE = 3 // 아래쪽 판 두께 (칸)
const BRASS = 12 // 모서리 장식 길이 (칸)
const inCircle = (dx, dy, r) => dx * dx + dy * dy <= r * r + r * 0.8

let boardCache = null

// 윷판 픽셀 그림. 늘 같으므로 한 번만 만든다. 결과의 c는 App.css의 px- 이름
export function boardPixels() {
  if (boardCache) return boardCache
  const W = BOARD_W / BOARD_UNIT // 140
  const H = BOARD_H / BOARD_UNIT // 145
  const S = W // 판 윗면(정사각형) 크기
  const c = makeCanvas(W, H)
  const u = (v) => Math.round(v / BOARD_UNIT)
  const rand = seeded(7)

  // 1) 바닥 그림자 → 판 두께(앞면)
  c.rect(3, S + BASE - 1, W - 6, H - (S + BASE - 1), 'px-b-shadow')
  c.rect(1, S - 2, W - 2, BASE + 2, 'px-b-outline')
  c.rect(2, S - 1, W - 4, BASE, 'px-b-side')
  for (let x = 4; x < W - 4; x += 9) c.rect(x, S, 3, 1, 'px-b-side-light') // 앞면 나뭇결
  // 2) 나무 테두리: 바깥 선 → 원목 → 위·왼쪽은 밝게, 아래·오른쪽은 어둡게
  c.rect(1, 0, S - 2, S, 'px-b-outline')
  c.rect(0, 1, S, S - 2, 'px-b-outline')
  c.rect(1, 1, S - 2, S - 2, 'px-b-wood')
  // 나뭇결: 위·아래 테두리는 가로로, 왼쪽·오른쪽 테두리는 세로로 짧은 줄
  for (let n = 0; n < 70; n++) {
    const along = 2 + Math.floor(rand() * (S - 10))
    const across = 2 + Math.floor(rand() * (FRAME - 3))
    const len = 3 + Math.floor(rand() * 6)
    const paint = rand() < 0.65 ? 'px-b-wood-dark' : 'px-b-wood-light'
    const side = n % 4
    if (side === 0) c.rect(along, across, len, 1, paint)
    else if (side === 1) c.rect(along, S - 1 - across, len, 1, paint)
    else if (side === 2) c.rect(across, along, 1, len, paint)
    else c.rect(S - 1 - across, along, 1, len, paint)
  }
  c.rect(1, 1, S - 2, 1, 'px-b-wood-light')
  c.rect(1, 1, 1, S - 2, 'px-b-wood-light')
  c.rect(1, S - 2, S - 2, 1, 'px-b-wood-deep')
  c.rect(S - 2, 1, 1, S - 2, 'px-b-wood-deep')
  // 테두리 안쪽 턱: 어두운 선 한 줄 (판이 테두리보다 한 단 낮아 보이게)
  c.rect(FRAME - 1, FRAME - 1, S - 2 * FRAME + 2, S - 2 * FRAME + 2, 'px-b-outline')

  // 3) 한지: 바탕 + 은은한 섬유 결 + 테두리 쪽으로 살짝 어둡게
  const inner = S - 2 * FRAME
  c.rect(FRAME, FRAME, inner, inner, 'px-b-paper')
  for (let n = 0; n < 260; n++) {
    const x = FRAME + 1 + Math.floor(rand() * (inner - 5))
    const y = FRAME + 1 + Math.floor(rand() * (inner - 2))
    const len = 1 + Math.floor(rand() * 4)
    const paint = rand() < 0.55 ? 'px-b-paper-light' : 'px-b-paper-dark'
    if (rand() < 0.5) c.rect(x, y, len, 1, paint)
    else for (let k = 0; k < len; k++) c.set(x + k, y + (k >> 1), paint) // 비스듬한 섬유
  }
  c.rect(FRAME, FRAME, inner, 1, 'px-b-paper-shade')
  c.rect(FRAME, FRAME, 1, inner, 'px-b-paper-shade')

  // 4) 네 모서리 놋쇠 장식: ㄱ자 쇠붙이와 못 머리
  const brass = (flipX, flipY) => {
    const X = (x) => (flipX ? S - 1 - x : x)
    const Y = (y) => (flipY ? S - 1 - y : y)
    const put = (x, y, paint) => c.set(X(x), Y(y), paint)
    for (let a = 0; a < BRASS; a++) {
      for (let b = 0; b < 4; b++) {
        if (a >= BRASS - 1 && b === 3) continue // 끝을 둥글게
        const edge = b === 0 || b === 3 || a === BRASS - 1
        put(a, b, edge ? 'px-b-brass-dark' : b === 1 ? 'px-b-brass-light' : 'px-b-brass')
        put(b, a, edge ? 'px-b-brass-dark' : b === 1 ? 'px-b-brass-light' : 'px-b-brass')
      }
    }
    // 못 머리 (두 개씩)
    for (const k of [2, 8]) {
      put(k, 1, 'px-b-rivet')
      put(k, 2, 'px-b-brass-dark')
      put(1, k, 'px-b-rivet')
      put(2, k, 'px-b-brass-dark')
    }
  }
  brass(false, false)
  brass(true, false)
  brass(false, true)
  brass(true, true)

  // 5) 위 테두리에 쌓인 눈 (얇게, 울퉁불퉁하게. 놋쇠 장식 위는 피한다)
  for (let x = BRASS; x < S - BRASS; x++) {
    c.set(x, 0, 'px-b-snow')
    if (rand() < 0.5) c.set(x, 1, 'px-b-snow')
    else if (rand() < 0.3) c.set(x, 1, 'px-b-snow-shade')
  }

  // 6) 선: 두 칸 굵기. 네 변과 두 대각선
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

  // 7) 출발 화살표: 출발점(0번)과 1번 칸 사이 오른쪽 선 위, 가는 방향(위)을 가리킨다
  const ax = u(POINTS[0].x)
  const ay = Math.round((u(POINTS[0].y) + u(POINTS[1].y)) / 2) - 2
  for (let k = 0; k < 3; k++) c.rect(ax - k, ay + k, 2 + 2 * k, 1, 'px-b-arrow') // 위를 가리키는 세모
  c.rect(ax - 2, ay + 3, 6, 1, 'px-b-arrow-dark')

  // 8) 칸: 보통 칸은 상아색 동그라미, 모서리는 단청 녹색, 중앙은 단청 적색 (조금 크게)
  for (const [pos, p] of Object.entries(POINTS)) {
    const n = Number(pos)
    const cx = u(p.x)
    const cy = u(p.y)
    const corner = CORNER_POINTS.includes(n)
    const big = corner || n === CENTER_POINT
    const r = big ? 6 : 5
    const fill = corner ? 'px-b-cell-green' : n === CENTER_POINT ? 'px-b-cell-red' : 'px-b-cell'
    // 칸 아래에 1칸 그림자 (판에 얹힌 느낌)
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (inCircle(dx, dy, r) && !inCircle(dx, dy - 1, r)) c.set(cx + dx, cy + dy + 1, 'px-b-paper-shade')
      }
    }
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
    // 큰 칸 안쪽 고리 (단청 칸에 테 하나 더)
    if (big) {
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          if (inCircle(dx, dy, 3) && !inCircle(dx, dy, 2)) c.set(cx + dx, cy + dy, `${fill}-ring`)
        }
      }
    }
  }

  boardCache = c.toPixels()
  return boardCache
}
