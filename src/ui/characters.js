// 캐릭터: 맵(눈꽃마을)의 동물 12종. 그림은 public/chars/<이름>.png (맵의 정면 서 있는 그림)
import { asset } from './assets.js'
import { CHARACTERS, DEFAULT_CHARACTER } from '../rules/characters.js'

export { CHARACTERS }

// 고르기 창에 보이는 이름
export const CHARACTER_NAMES = { mouse: '쥐', cow: '소', tiger: '호랑이', rabbit: '토끼', dragon: '용', snake: '뱀', horse: '말', sheep: '양', monkey: '원숭이', chicken: '닭', dog: '개', pig: '돼지' }

// 내 캐릭터: 맵에서 고른 동물(같은 주소에 저장된 'sv_animal')이 있으면 그것, 없거나 읽을 수 없으면 토끼
export function myCharacter(storage = globalThis.localStorage) {
  try {
    const animal = storage?.getItem('sv_animal')
    return CHARACTERS.includes(animal) ? animal : DEFAULT_CHARACTER
  } catch {
    return DEFAULT_CHARACTER
  }
}

export const characterImage = (name) => asset(`chars/${name}.png`)
