// 캐릭터 이름 목록: 맵(눈꽃마을)의 동물 12종. 서버와 화면이 같이 쓴다 (그림은 화면 쪽 src/ui/characters.js)
export const CHARACTERS = ['mouse', 'cow', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'chicken', 'dog', 'pig']
export const DEFAULT_CHARACTER = 'rabbit'

// 목록에 있는 이름이면 그대로, 아니면 null (화면에서 이상한 값이 와도 걸러 낸다)
export const validCharacter = (name) => (CHARACTERS.includes(name) ? name : null)
