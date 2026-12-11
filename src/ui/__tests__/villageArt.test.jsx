// 배경(VillageBackdrop)과 내리는 눈송이(villageArt.js) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup as draw } from 'react-dom/server'
import VillageBackdrop from '../VillageBackdrop.jsx'
import { snowflakes } from '../villageArt.js'

test('배경은 픽셀 마을 그림 한 장(lobby/village.png)을 깐다', () => {
  expect(draw(<VillageBackdrop />)).toContain('lobby/village.png')
})

test('내리는 눈송이는 정한 개수만큼, 화면 안 여러 곳에서 서로 다른 속도로 내린다', () => {
  const flakes = snowflakes(50)
  expect(flakes.length).toBe(50)
  for (const f of flakes) {
    expect(f.left).toBeGreaterThanOrEqual(0)
    expect(f.left).toBeLessThan(100)
  }
  expect(new Set(flakes.map((f) => f.duration.toFixed(1))).size).toBeGreaterThan(10)
})
