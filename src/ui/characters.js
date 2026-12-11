// 캐릭터: 맵(눈꽃마을)의 동물 12종. 그림은 public/chars/<이름>.png (맵의 정면 서 있는 그림)
import { asset } from './assets.js'

export const CHARACTERS = ['mouse', 'cow', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'chicken', 'dog', 'pig']
const DEFAULT_CHARACTER = 'rabbit'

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
