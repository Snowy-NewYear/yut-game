// 캐릭터(맵 눈꽃마을의 동물 12종) 자동 검사
import { test, expect } from 'vitest'
import { CHARACTERS, myCharacter, characterImage } from '../characters.js'

const store = (value) => ({ getItem: (key) => (key === 'sv_animal' ? value : null) })

test('캐릭터는 맵과 같은 동물 12종이다', () => {
  expect(CHARACTERS).toEqual(['mouse', 'cow', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'chicken', 'dog', 'pig'])
})

test('내 캐릭터: 맵에서 고른 동물이 있으면 그것, 없거나 이상한 값이면 토끼', () => {
  expect(myCharacter(store('tiger'))).toBe('tiger')
  expect(myCharacter(store(null))).toBe('rabbit')
  expect(myCharacter(store('unicorn'))).toBe('rabbit')
  expect(myCharacter(store('"tiger"'))).toBe('tiger')
  expect(myCharacter(undefined)).toBe('rabbit')
  expect(myCharacter({ getItem: () => { throw new Error('막힘') } })).toBe('rabbit')
})

test('내 캐릭터: 맵의 기준인 sv_char가 예전 sv_animal보다 먼저다', () => {
  const both = (char) => ({ getItem: (key) => (key === 'sv_char' ? char : 'tiger') })
  expect(myCharacter(both('{"animal":"dog","t":1}'))).toBe('dog')
  expect(myCharacter(both('{"animal":"unicorn"}'))).toBe('tiger')
  expect(myCharacter(both('깨진 글자'))).toBe('tiger')
})

test('캐릭터 그림 주소는 chars/<이름>.png', () => {
  expect(characterImage('pig')).toMatch(/chars\/pig\.png$/)
})
