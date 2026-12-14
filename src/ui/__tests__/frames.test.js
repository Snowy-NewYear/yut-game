// 크기에 맞춰 새로 그리는 판·버튼(frames.js) 자동 검사
import { test, expect } from 'vitest'
import { FRAMES, frameSvg, glyphSvg } from '../frames.js'

test.each(FRAMES)('%s: 달라고 한 크기 그대로 그리고, 테두리가 판 밖으로 나가지 않는다', (name) => {
  const svg = frameSvg(name, 120, 60)
  expect(svg).toContain('viewBox="0 0 120 60"')
  for (const [, points] of svg.matchAll(/points="([^"]+)"/g)) {
    for (const point of points.split(' ')) {
      const [x, y] = point.split(',').map(Number)
      expect(x >= 0 && x <= 120 && y >= 0 && y <= 60).toBe(true)
    }
  }
  expect(svg).not.toContain('NaN')
})

test('큰 화면에서는 도트를 크게 해서 테두리도 두꺼워진다', () => {
  expect(frameSvg('exit', 120, 60, 3)).not.toBe(frameSvg('exit', 120, 60, 2))
})

test('작은 그림은 # 자리에만 도트를 찍는다', () => {
  expect(glyphSvg('x', 2).match(/<rect/g)).toHaveLength(33)
})

test('나가기 판에는 화살표가 없다 (글자만 가운데에 둔다)', () => {
  expect(frameSvg('exit', 120, 44)).not.toContain('<g fill="#fff3db">')
})
