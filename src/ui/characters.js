// 캐릭터: 맵(눈꽃마을)의 동물 12종. 그림은 public/chars/<이름>.png (맵의 정면 서 있는 그림)
import { asset } from './assets.js'
import { CHARACTERS, DEFAULT_CHARACTER } from '../rules/characters.js'

export { CHARACTERS }

// 고르기 창에 보이는 이름
export const CHARACTER_NAMES = { mouse: '쥐', cow: '소', tiger: '호랑이', rabbit: '토끼', dragon: '용', snake: '뱀', horse: '말', sheep: '양', monkey: '원숭이', chicken: '닭', dog: '개', pig: '돼지' }

// 맵이 저장한 값을 읽는다. JSON이면 풀고, 아니면 글자 그대로. 읽을 수 없으면 null
function read(storage, key) {
  try {
    const raw = storage?.getItem(key) ?? null
    try {
      return JSON.parse(raw)
    } catch {
      return raw
    }
  } catch {
    return null
  }
}

// 내 캐릭터: 맵에서 고른 동물. 맵과 똑같이 'sv_char'의 animal이 먼저고, 없으면 예전 'sv_animal', 그것도 없으면 토끼
export function myCharacter(storage = globalThis.localStorage) {
  const animals = [read(storage, 'sv_char')?.animal, read(storage, 'sv_animal')]
  return animals.find((a) => CHARACTERS.includes(a)) ?? DEFAULT_CHARACTER
}

export const characterImage = (name) => asset(`chars/${name}.png`)
