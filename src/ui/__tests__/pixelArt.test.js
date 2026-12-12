// 윷판 픽셀 그림(pixelArt.js) 자동 검사
import { test, expect } from 'vitest'
import { boardPixels, BOARD_UNIT, BOARD_ORIGIN } from '../pixelArt.js'
import { POINTS } from '../boardLayout.js'

test('윷판 그림의 모든 칸 자리에 칸 픽셀이 있다', () => {
  const pixels = boardPixels()
  for (const p of Object.values(POINTS)) {
    const ux = Math.round((p.x - BOARD_ORIGIN) / BOARD_UNIT)
    const uy = Math.round((p.y - BOARD_ORIGIN) / BOARD_UNIT)
    const here = pixels.filter((q) => ux >= q.x && ux < q.x + q.w && uy >= q.y && uy < q.y + q.h)
    expect(here.some((q) => q.c.startsWith('px-cell'))).toBe(true)
  }
})
