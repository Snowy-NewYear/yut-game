// 닉네임과 플레이어 번호표
// 이름을 다루는 곳은 이 파일 하나뿐이다. 나중에 포털 로그인이 생기면 이 파일만 바꾸면 된다.
// - playerId(번호표): 처음 들어올 때 만든 긴 무작위 글자. 서버가 "다시 접속한 같은 사람"을 알아보는 데 쓴다.
// - 둘 다 이 브라우저의 저장소(localStorage)에 기억해 둔다.
// - 맵(눈꽃마을)도 손님 이름을 같은 키(yut.name)에 써 준다. 그래서 맵에서 정한 이름으로 윷놀이가 열린다.

import { validNickname, NICK_MAX } from '../rules/nickname.js'

// 저장소가 막혀 있을 때(사생활 보호 모드 등) 이번 접속 동안만 쓰는 임시 기억
const memory = new Map()

// 저장 이름. 개발 중에 주소에 ?player=2 를 붙이면 창마다 다른 사람처럼 쓰도록 이름 뒤에 .2를 붙인다.
function keyFor(base, { search, dev }) {
  const player = dev ? new URLSearchParams(search).get('player') : null
  return player ? `${base}.${player}` : base
}

function read(storage, key) {
  try {
    return storage.getItem(key)
  } catch {
    return memory.get(key) ?? null // 저장소를 못 쓰면 임시 기억을 쓴다
  }
}

function write(storage, key, value) {
  try {
    storage.setItem(key, value)
  } catch {
    memory.set(key, value) // 저장소를 못 쓰면 임시 기억에만 남는다
  }
}

const defaults = () => ({
  storage: globalThis.localStorage,
  search: globalThis.location?.search ?? '',
  dev: Boolean(import.meta.env?.DEV),
  inVillage: false,
})

// 지금 이 사람의 { playerId, name, nameTooLong }
// - 이름을 아직 안 정했으면 name은 null
// - 저장된 이름이 규칙(8글자)보다 길면 name은 null, nameTooLong은 true (자르지 않고 다시 정하게 한다)
export function getIdentity(options = {}) {
  const opts = { ...defaults(), ...options }
  const idKey = keyFor('yut.playerId', opts)
  let playerId = read(opts.storage, idKey)
  if (!playerId) {
    playerId = crypto.randomUUID()
    write(opts.storage, idKey, playerId)
  }
  const nameKey = keyFor('yut.name', opts)
  const saved = read(opts.storage, nameKey)
  let name = validNickname(saved)
  // 맵 안에서 열렸는데 윷놀이 이름이 없으면, 맵에서 정한 이름(nick)을 그대로 쓴다.
  // 맵과 윷놀이는 같은 사이트라 저장소를 같이 본다. 그래서 맵 손님이 이름 화면 없이 바로 들어온다.
  // 맵 이름이 규칙(8글자)에 안 맞으면 쓰지 않는다(자르지 않음).
  if (!name && saved == null && opts.inVillage) {
    const mapName = validNickname(read(opts.storage, 'nick'))
    if (mapName) {
      write(opts.storage, nameKey, mapName)
      name = mapName
    }
  }
  const nameTooLong = typeof saved === 'string' && [...saved.trim()].length > NICK_MAX
  return { playerId, name, nameTooLong }
}

// 닉네임을 기억한다
export function saveName(name, options = {}) {
  const opts = { ...defaults(), ...options }
  write(opts.storage, keyFor('yut.name', opts), name)
}
