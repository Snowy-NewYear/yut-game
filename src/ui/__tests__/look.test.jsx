// 맵에서 꾸민 모습(net/look.js, CharacterArt.jsx) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { parseLook, getLook, myWear, dressGame, headTop } from '../../net/look.js'
import CharacterArt from '../CharacterArt.jsx'

const WEAR = '{"head":"head_gat"}'
const LOOK = { v: 1, a: 'rabbit', w: WEAR, cw: 56, ch: 48, ox: 12, oy: 14, img: 'data:image/png;base64,AAAA' }
const store = (values) => ({ getItem: (key) => values[key] ?? null })

test('맵이 저장한 그림을 읽는다', () => {
  expect(parseLook(JSON.stringify(LOOK))).toEqual(LOOK)
})

test('모양이 이상한 그림은 쓰지 않는다', () => {
  for (const bad of [{ v: 2 }, { a: 1 }, { w: null }, { cw: 5000 }, { ch: 1.5 }, { ox: -1 }, { img: 'https://example.com/a.png' }, { img: 'data:image/svg+xml;base64,AAAA' }]) {
    expect(parseLook(JSON.stringify({ ...LOOK, ...bad }))).toBe(null)
  }
  for (const raw of [null, '', '깨진 글자', 'null', '3']) expect(parseLook(raw)).toBe(null)
})

test('동물과 옷이 둘 다 맞을 때만 그림을 준다', () => {
  const s = store({ svlook: JSON.stringify(LOOK) })
  expect(getLook('rabbit', WEAR, s)).toEqual(LOOK)
  expect(getLook('rabbit', WEAR, s)).toBe(getLook('rabbit', WEAR, s)) // 매번 같은 것 (화면이 끝없이 다시 그려지지 않게)
  expect(getLook('tiger', WEAR, s)).toBe(null)
  expect(getLook('rabbit', '{}', s)).toBe(null)
  expect(getLook('rabbit', undefined, s)).toBe(null) // 상대·컴퓨터
  expect(getLook('rabbit', WEAR, store({}))).toBe(null)
})

test('입은 옷: 저장된 글자 그대로, 없거나 읽을 수 없으면 빈 글자', () => {
  expect(myWear(store({ sv_wear2: WEAR }))).toBe(WEAR)
  expect(myWear(store({}))).toBe('')
  expect(myWear({ getItem: () => { throw new Error('막힘') } })).toBe('')
})

test('게임 정보의 내 자리에만 옷을 붙인다', () => {
  const view = { mySeat: 1, state: { current: 0, players: [{ name: '가' }, { name: '나' }] } }
  const dressed = dressGame(view, WEAR)
  expect(dressed.state.players).toEqual([{ name: '가' }, { name: '나', wear: WEAR }])
  expect(dressed.state.current).toBe(0)
  expect(view.state.players[1].wear).toBeUndefined() // 받은 정보는 건드리지 않는다
  expect(dressGame(null, WEAR)).toBe(null)
})

test('머리 꼭대기: 모자가 솟으면 음수, 빈 그림이면 null', () => {
  const pixels = new Uint8ClampedArray(16 * 48 * 4)
  expect(headTop(pixels, 14)).toBe(null)
  pixels[(10 * 16 + 5) * 4 + 3] = 255 // 10번째 줄에 점 하나
  expect(headTop(pixels, 14)).toBe(-4)
})

test('옷 그림이 없으면 기본 동물 그림', () => {
  expect(renderToStaticMarkup(<CharacterArt character="pig" wear={WEAR} size={32} />)).toMatch(/chars\/pig\.png/)
})
