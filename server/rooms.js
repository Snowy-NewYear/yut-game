// 방과 초대코드
// 방장이 방을 만들면 초대코드가 생긴다. 공개방은 초대코드와 빠른 대전으로, 비공개방은 초대코드로만 들어온다.
// 빠른 대전을 눌렀을 때 들어갈 공개방이 없으면 새 공개방을 만들고 누른 사람이 방장이 된다.
// 방장은 빈자리에 컴퓨터를 넣거나 뺄 수 있다 (사람 + 컴퓨터 합쳐 4자리까지).
// 사람과 컴퓨터를 합쳐 2명 이상이면 방장이 시작한다. 넣은 컴퓨터만큼만 자리가 생긴다.

import { PLAYER_COLORS, PIECE_CHOICES } from '../src/rules/game.js'

// 방을 만들면 처음 골라져 있는 말 개수 (짧은 판이 되게 3개)
export const DEFAULT_PIECES = 3
import { CHARACTERS, DEFAULT_CHARACTER, validCharacter } from '../src/rules/characters.js'

export const MAX_PLAYERS = 4

// 초대코드에 쓰는 글자 (헷갈리는 O, 0, I, 1은 뺐다)
export const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 4

export function createRooms({ startMatch, random = Math.random }) {
  // code → { code, players: [{ playerId, name, character }], bots: 컴퓨터 캐릭터들(개수 = 컴퓨터 수), started, isPublic: 공개방인지, pieces: 말 개수 }  (players[0]이 방장)
  const rooms = new Map()

  // 아직 없는 새 코드를 만든다
  function newCode() {
    for (;;) {
      let code = ''
      for (let i = 0; i < CODE_LENGTH; i++) code += CODE_LETTERS[Math.floor(random() * CODE_LETTERS.length)]
      if (!rooms.has(code)) return code
    }
  }

  // 화면에서 온 코드는 글자일 때만 찾는다 (이상한 값이 와도 서버가 멈추지 않게)
  // 사람 한 명의 자리 정보 (캐릭터가 이상한 값이면 기본 캐릭터)
  const seatOf = ({ playerId, name, character }) => ({ playerId, name, character: validCharacter(character) ?? DEFAULT_CHARACTER })

  const find = (code) => (typeof code === 'string' ? rooms.get(code.trim().toUpperCase()) : undefined)

  // 이 사람이 들어가 있는 "시작 전" 방의 코드.
  // 시작한 방은 게임이 끝날 때까지 남아 있지만, 그 게임에서 나간 사람이 새 방에 들어갈 수 있도록 건너뛴다.
  function codeOf(playerId) {
    for (const room of rooms.values()) {
      if (!room.started && room.players.some((p) => p.playerId === playerId)) return room.code
    }
    return null
  }

  // 이 사람이 방장인 "시작 전" 방 (방장이 아니면 undefined)
  function hostRoom(playerId) {
    const room = rooms.get(codeOf(playerId))
    return room && room.players[0].playerId === playerId ? room : undefined
  }

  return {
    // isPublic이 정확히 true일 때만 공개방 (이상한 값이 와서 비공개방이 열리지 않게)
    create(person, { isPublic } = {}) {
      const code = newCode()
      rooms.set(code, { code, players: [seatOf(person)], bots: [], started: false, isPublic: isPublic === true, pieces: DEFAULT_PIECES })
      return code
    },

    // 빠른 대전: 시작 전이고 사람 자리가 남은 공개방 중 가장 먼저 만들어진 방으로. 없으면 새 공개방의 방장이 된다.
    // (Map은 넣은 순서대로 꺼내므로 먼저 만든 방이 먼저 나온다)
    quick(person) {
      for (const room of rooms.values()) {
        if (!room.isPublic || room.started || room.players.length >= MAX_PLAYERS) continue
        this.join(room.code, person)
        return room.code
      }
      return this.create(person, { isPublic: true })
    },

    join(code, person) {
      const { playerId } = person
      const room = find(code)
      if (!room) return { ok: false, error: 'NOT_FOUND' }
      if (room.started) return { ok: false, error: 'STARTED' }
      if (room.players.some((p) => p.playerId === playerId)) return { ok: true }
      if (room.players.length >= MAX_PLAYERS) return { ok: false, error: 'FULL' }
      // 컴퓨터가 자리를 다 채웠으면 컴퓨터 하나를 빼고 사람이 앉는다 (사람이 우선)
      if (room.players.length + room.bots.length >= MAX_PLAYERS) room.bots.pop()
      room.players.push(seatOf(person))
      return { ok: true }
    },

    // 시작 전 방에서 나간다. 방장이 나가면 다음 사람이 방장(목록의 첫 사람), 아무도 없으면 방 삭제
    leave(playerId) {
      const code = codeOf(playerId)
      const room = rooms.get(code)
      if (!room) return null
      room.players = room.players.filter((p) => p.playerId !== playerId)
      if (room.players.length === 0) rooms.delete(code)
      return code
    },

    // 방장이 빈자리에 컴퓨터를 넣는다 (자리가 남아 있을 때만)
    addBot(playerId) {
      const room = hostRoom(playerId)
      if (!room || room.players.length + room.bots.length >= MAX_PLAYERS) return false
      room.bots.push(CHARACTERS[Math.floor(random() * CHARACTERS.length)])
      return true
    },

    // 방장이 컴퓨터 하나를 뺀다
    removeBot(playerId) {
      const room = hostRoom(playerId)
      if (!room || room.bots.length === 0) return false
      room.bots.pop()
      return true
    },

    // 방장이고, 사람과 컴퓨터를 합쳐 2명 이상이고, 아직 시작 전일 때만 시작
    start(playerId) {
      const room = hostRoom(playerId)
      if (!room || room.players.length + room.bots.length < 2) return false
      room.started = true
      const seats = room.players.map((p) => ({ playerId: p.playerId, name: p.name, kind: 'human', character: p.character }))
      room.bots.forEach((character, i) => seats.push({ playerId: null, name: `컴퓨터${i + 1}`, kind: 'bot', character }))
      // 받침대 색: 대기실 자리 순서 그대로 (게임에서 차례 순서가 섞여도 색은 따라간다)
      seats.forEach((seat, i) => (seat.color = PLAYER_COLORS[i]))
      startMatch(room.code, seats, { pieces: room.pieces })
      return true
    },

    // 방장이 시작 전에 말 개수를 바꾼다 (3 또는 4만). 바뀌면 true
    setPieces(playerId, pieces) {
      const room = hostRoom(playerId)
      if (!room || !PIECE_CHOICES.includes(pieces)) return false
      room.pieces = pieces
      return true
    },

    // 시작 전 방에서 내 캐릭터를 바꾼다. 바뀌면 방 코드, 아니면 null
    setCharacter(playerId, character) {
      const room = rooms.get(codeOf(playerId))
      const valid = validCharacter(character)
      if (!room || !valid) return null
      room.players.find((p) => p.playerId === playerId).character = valid
      return room.code
    },

    // 게임이 끝나면 방을 지운다. 같은 사람들이 다시 모일 때 쓰게 방 설정을 돌려준다 (reopen)
    end(code) {
      const room = rooms.get(code)
      rooms.delete(code)
      return room ? { code, isPublic: room.isPublic, pieces: room.pieces, bots: room.bots } : null
    },

    // 다시 하기: 지난 방이 이미 다시 열렸으면 들어가고, 없으면 같은 코드와 설정으로 열어 방장이 된다
    reopen(old, person) {
      if (rooms.has(old.code)) return this.join(old.code, person)
      rooms.set(old.code, { ...old, bots: [...old.bots], players: [seatOf(person)], started: false })
      return { ok: true }
    },

    codeOf,
    members: (code) => (rooms.get(code)?.players ?? []).map((p) => p.playerId),

    view(code) {
      const room = rooms.get(code)
      if (!room) return null
      return {
        code: room.code,
        players: room.players.map((p) => p.name),
        characters: [...room.players.map((p) => p.character), ...room.bots], // 자리 순서대로 (사람 → 컴퓨터)
        hostIndex: 0,
        started: room.started,
        bots: room.bots.length,
        isPublic: room.isPublic,
        pieces: room.pieces, // 플레이어 한 명당 말 개수 (방장이 고름)
      }
    },
  }
}
