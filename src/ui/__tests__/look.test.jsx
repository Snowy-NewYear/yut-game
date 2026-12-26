// 맵에서 꾸민 모습(net/look.js, CharacterArt.jsx) 자동 검사
import { test, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { askLook, takeAnswer, parseLook, getLook, myWear, dressGame, headTop } from '../../net/look.js'
import { cleanWear } from '../../rules/wear.js'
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
  expect(getLook('rabbit', '', s)).toBe(null) // 입은 옷이 없거나 컴퓨터
  expect(getLook('rabbit', undefined, s)).toBe(null)
  expect(getLook('rabbit', WEAR, store({}))).toBe(null)
})

test('입은 옷: 없거나 읽을 수 없으면 빈 글자', () => {
  expect(myWear(store({ sv_wear2: WEAR }))).toBe(WEAR)
  expect(myWear(store({}))).toBe('')
  expect(myWear({ getItem: () => { throw new Error('막힘') } })).toBe('')
})

test('옷 정보는 늘 같은 모양의 글자가 되고, 이상한 것은 버린다', () => {
  expect(cleanWear('{ "top": "top_musa", "head": "head_gat", "neck": null }')).toBe('{"head":"head_gat","top":"top_musa"}')
  expect(cleanWear('{"head":"<b>","TOP":"a","top":3}')).toBe('')
  for (const bad of [undefined, null, 3, {}, '', '{}', '[]', 'null', '깨진 글자', `{"head":"${'a'.repeat(3000)}"}`]) expect(cleanWear(bad)).toBe('')
})

test('게임 정보의 자리마다 옷을 붙인다. 내 자리는 이 브라우저의 내 옷', () => {
  const view = { mySeat: 1, state: { current: 0, players: [{ name: '가' }, { name: '나' }] } }
  const dressed = dressGame({ ...view, wears: ['{"top":"top_musa"}', '옛날 옷'] }, WEAR)
  expect(dressed.state.players).toEqual([{ name: '가', wear: '{"top":"top_musa"}' }, { name: '나', wear: WEAR }])
  expect(dressGame(view, WEAR).state.players[0].wear).toBe('') // 옷을 안 알려 주는 예전 서버
  expect(dressed.state.current).toBe(0)
  expect(view.state.players[1].wear).toBeUndefined() // 받은 정보는 건드리지 않는다
  expect(dressGame(null, WEAR)).toBe(null)
})

test('상대 옷은 맵에 한 번만 물어보고, 맵이 보낸 물어본 그림만 쓴다', () => {
  const sent = []
  const parent = { postMessage: (message, origin) => sent.push([message, origin]) }
  const win = { parent, location: { origin: 'https://newsnowyear.me' }, addEventListener: () => {} }
  const answer = (look, from = {}) => takeAnswer({ data: { sv: 1, type: 'look', look }, source: parent, origin: 'https://newsnowyear.me', ...from }, win)
  const look = { ...LOOK, a: 'tiger' }
  const none = store({})
  answer(look) // 묻지도 않은 그림
  expect(getLook('tiger', WEAR, none)).toBe(null)
  askLook('tiger', WEAR, win)
  askLook('tiger', WEAR, win)
  expect(sent).toEqual([[{ sv: 1, type: 'look', animal: 'tiger', wear: WEAR }, 'https://newsnowyear.me']])
  answer(look, { source: {} }) // 맵이 아닌 다른 창
  answer(look, { origin: 'https://example.com' })
  answer({ ...look, img: 'https://example.com/a.png' })
  expect(getLook('tiger', WEAR, none)).toBe(null)
  answer(look)
  expect(getLook('tiger', WEAR, none)).toEqual(look)
})

test('맵 밖에서 열면 묻지 않는다', () => {
  const win = { location: { origin: 'x' }, addEventListener: () => { throw new Error('부르면 안 됨') } }
  win.parent = win
  askLook('cow', WEAR, win)
  expect(getLook('cow', WEAR, store({}))).toBe(null)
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
