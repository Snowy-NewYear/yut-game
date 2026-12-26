// 서버와 화면(소켓)을 잇는 곳
// 사람마다 "지금 어디에 있는지"(입구/방/게임)를 기억하고,
// 화면에서 온 메시지를 방(rooms.js), 게임 한 판(match.js)에 전달한다.
import { createRooms } from './rooms.js'
import { createMatch, shuffle } from './match.js'
import { matchResults } from './results.js'
import { createNullStore } from './store.js'
import { validNickname } from '../src/rules/nickname.js'
import { cleanWear } from '../src/rules/wear.js'
import { validCharacter, DEFAULT_CHARACTER } from '../src/rules/characters.js'
import { pieceCount } from '../src/rules/game.js'
import { isEmoji, EMOJI_COOLDOWN_MS } from '../src/rules/emojis.js'

// 손님 닉네임: 규칙(1~8글자)에 맞으면 그대로, 아니면 기본 이름 (긴 이름을 잘라 쓰지 않는다.
// 화면이 미리 막으므로 여기는 마지막 방어다)
function cleanName(name) {
  return validNickname(name) ?? '이름없음'
}

// store: 로그인 확인·닉네임·승패 기록을 다루는 저장소 (store.js). 없으면 로그인·기록이 꺼진다
export function createHub(io, timing = {}, store = createNullStore()) {
  const { turnMs, botDelayMs, standInDelayMs, rollMs, stepMs, moveEndMs, overPauseMs, emptyGraceMs } = timing
  // 이모지를 다시 보낼 수 있을 때까지의 시간. 인터넷이 들쭉날쭉해도 화면에서 풀린 버튼이 막히지 않게 화면보다 조금 짧게
  const { emojiCooldownMs = EMOJI_COOLDOWN_MS - 200 } = timing
  // 게임이 끝난 뒤 [다시 하기]로 같은 방에 모일 수 있는 시간
  const { rematchMs = 10 * 60 * 1000 } = timing
  // playerId → { playerId, name, socket, place, matchId, offer, userId, record }
  //   playerId: 손님은 브라우저가 정한 아이디, 로그인한 사람은 'user:<계정 id>'
  //   place: 'entrance' | 'room' | 'game' (게임 화면을 보는 중) | 'away' (끊김)
  //   matchId: 나가지 않은 게임이 있으면 그 번호, offer: "이어하기/나가기"를 묻는 중인지
  //   userId: 로그인한 계정 id (손님은 null)
  //   nameTooLong: 계정 닉네임이 8글자보다 길어서 다시 정해야 하는지
  //   wear: 맵에서 입은 옷 (rules/wear.js 모양의 글자, 없으면 빈 글자)
  //   emojiAt: 마지막으로 이모지를 보낸 때 (도배 막기)
  //   rematch: 끝까지 한 마지막 게임의 방 { room: 방 설정(rooms.end), until: 다시 모일 수 있는 때 }, 없으면 null
  //   record: 대기실에 보여 줄 승률 정보. 손님 { guest: true }, 로그인 { wins, losses }, 모르면 null
  const people = new Map()
  const matches = new Map() // matchId → { match, players: [playerId], code }
  let nextMatchId = 1

  const emitTo = (playerId, event, data) => people.get(playerId)?.socket?.emit(event, data)

  function moveTo(person, place) {
    person.place = place
    person.socket?.emit('where', { place })
  }

  // 사람마다 맵에서 입은 옷 (사람 순서와 같음). 화면이 캐릭터에 옷을 입힐 때 쓴다
  const wearsOf = (playerIds) => playerIds.map((id) => people.get(id)?.wear ?? '')
  // 대기실 모습에 사람마다 승률 정보(records, 사람 순서와 같음)를 붙인다
  const recordsOf = (playerIds) => playerIds.map((id) => people.get(id)?.record ?? null)
  const rooms = createRooms({ startMatch: (code, seats, options) => beginMatch(seats, code, options) })

  // 방 안의 모두에게 방 모습을 보낸다 (myIndex: 받는 사람이 목록의 몇 번째인지, 0이면 방장)
  function sendRoom(code) {
    const view = rooms.view(code)
    if (!view) return
    const members = rooms.members(code)
    const records = recordsOf(members)
    const wears = wearsOf(members)
    members.forEach((id, i) => emitTo(id, 'room', { ...view, records, wears, myIndex: i }))
  }

  // 게임을 보는 사람들에게 각자의 자리 번호와 함께 게임 모습을 보낸다
  function sendGame(id) {
    const entry = matches.get(id)
    if (!entry) return
    const view = entry.match.view()
    for (const playerId of entry.players) {
      const person = people.get(playerId)
      if (person?.matchId === id && person.place === 'game') {
        person.socket?.emit('game', { ...view, wears: entry.wears, mySeat: entry.match.seatOf(playerId) })
      }
    }
  }

  // 이모지를 그 게임을 보는 모두에게(보낸 사람도) 보낸다. 게임 모습과 따로 보내서 윷 굴림이나 말 움직임에 끼어들지 않는다
  function sendEmoji(person, emoji) {
    const entry = matches.get(person.matchId)
    if (!entry || person.place !== 'game' || !isEmoji(emoji)) return
    const seat = entry.match.seatOf(person.playerId)
    const now = Date.now()
    if (seat < 0 || now - person.emojiAt < emojiCooldownMs) return
    person.emojiAt = now
    for (const playerId of entry.players) {
      const other = people.get(playerId)
      if (other?.matchId === person.matchId && other.place === 'game') other.socket?.emit('emoji', { seat, emoji })
    }
  }

  // options.pieces: 방장이 고른 말 개수
  function beginMatch(joinOrder, code, { pieces } = {}) {
    const seats = shuffle(joinOrder) // 차례 순서는 들어온 순서가 아니라 무작위
    const id = nextMatchId++
    const players = seats.filter((s) => s.kind === 'human').map((s) => s.playerId)
    // 자리마다 로그인한 계정 id (손님·컴퓨터는 null). 게임이 끝나면 기록에 쓴다
    const userIds = seats.map((s) => (s.kind === 'human' ? people.get(s.playerId)?.userId ?? null : null))
    const wears = wearsOf(seats.map((s) => s.playerId)) // 자리마다 입은 옷 (컴퓨터는 빈 글자)
    const entry = { players, code, userIds, wears, match: null }
    matches.set(id, entry)
    entry.match = createMatch({
      seats,
      pieces,
      turnMs,
      botDelayMs,
      standInDelayMs,
      rollMs,
      stepMs,
      moveEndMs,
      overPauseMs,
      emptyGraceMs,
      onUpdate: () => sendGame(id),
      onEnd: ({ winner }) => endMatch(id, winner),
    })
    for (const playerId of players) {
      const person = people.get(playerId)
      person.matchId = id
      person.rematch = null // 새 게임을 시작하면 지난 방으로는 돌아가지 않는다
      moveTo(person, 'game')
    }
    entry.match.start()
  }

  // 게임이 끝났다: 아직 그 게임에 있는 사람들에게 결과를 알리고 입구로 보낸다
  function endMatch(id, winner) {
    const entry = matches.get(id)
    if (!entry) return
    const { state } = entry.match.view()
    const room = entry.code ? rooms.end(entry.code) : null
    const result = {
      rematch: Boolean(room), // 결과 화면에 [다시 하기]를 보여 줄지
      winner: winner === null ? null : { name: state.players[winner].name, color: state.players[winner].color, character: state.players[winner].character, wear: entry.wears[winner] },
      pieces: pieceCount(state), // 결과 화면 문구("말 3개를 가장 먼저…")에 쓴다
    }
    for (const playerId of entry.players) {
      const person = people.get(playerId)
      if (person?.matchId !== id) continue
      person.matchId = null
      person.offer = false
      person.rematch = room && { room, until: Date.now() + rematchMs }
      person.socket?.emit('game:over', result)
      if (person.place !== 'away') moveTo(person, 'entrance')
    }
    matches.delete(id)
    saveResults(id, entry, winner)
  }

  // 로그인한 사람들의 승·패를 저장하고, 대기실에 보여 줄 승률을 새로 읽는다.
  // 저장에 실패해도 게임 끝 처리에는 영향이 없다 (오류만 남긴다)
  function saveResults(id, entry, winner) {
    const seats = entry.match.view().seats.map((s, i) => ({ kind: s.kind, status: s.status, userId: entry.userIds[i] }))
    const results = matchResults({ seats, winner })
    if (results.length === 0) return
    store
      .addResults(`${Date.now()}-${id}`, results)
      .then(() => Promise.all(results.map((r) => loadRecord(people.get(`user:${r.userId}`)))))
      .catch((error) => console.error('기록 저장 중 오류:', error))
  }

  // 이 사람의 승률 정보를 저장소에서 읽어 둔다 (손님은 { guest: true })
  async function loadRecord(person) {
    if (!person) return
    if (!person.userId) {
      person.record = { guest: true }
      return
    }
    try {
      const records = await store.getRecords([person.userId])
      person.record = records[person.userId] ?? null
    } catch (error) {
      console.error('기록 읽기 중 오류:', error)
      person.record = null
    }
  }

  // 화면에 "나는 누구인지" 알려 준다
  const sendMe = (person) =>
    person.socket?.emit('me', {
      loggedIn: Boolean(person.userId),
      nickname: person.userId ? person.name || null : null,
      authEnabled: store.enabled,
      nameTooLong: Boolean(person.nameTooLong), // 계정 닉네임이 규칙보다 길어서 다시 정해야 하는지
    })

  // 방에 앉을 때 쓰는 정보
  const seatInfo = (person) => ({ playerId: person.playerId, name: person.name, character: person.character })

  // 아무 데도 들어가 있지 않은 사람인지 (방을 만들거나 들어갈 수 있는지)
  const isFree = (person) => person.place === 'entrance' && !person.matchId && !person.offer

  io.on('connection', (socket) => {
    let person = null // 이 소켓의 사람 (hello를 받은 뒤 정해진다)

    let greeting = false // hello를 처리하는 중인지 (로그인 확인을 기다리는 동안 두 번 처리하지 않게)
    let ready = false // hello 처리가 다 끝났는지 (끝나기 전에 온 다른 메시지는 무시한다)

    // 화면에서 온 메시지를 처리하다 오류가 나도 서버 전체가 멈추지 않게 감싼다 (기다리는 처리도 포함)
    const safe = (handler) => (data) => {
      const fail = (error) => console.error('메시지 처리 중 오류:', error)
      try {
        handler(data)?.catch?.(fail)
      } catch (error) {
        fail(error)
      }
    }

    socket.on('hello', safe(async (data) => {
      const { name, resume, token, character, wear } = data ?? {}
      let { playerId } = data ?? {}
      if (person || greeting || typeof playerId !== 'string' || playerId.length === 0 || playerId.length > 100) return
      // 'user:'로 시작하는 이름표는 로그인한 사람만 쓴다 (손님이 남의 계정인 척하지 못하게)
      if (playerId.startsWith('user:')) return
      greeting = true
      // 로그인 표가 진짜인지 확인한다. 가짜·만료·확인 실패면 손님으로 받는다
      const auth = await store.verifyToken(token).catch(() => null)
      let nickname = null
      if (auth) {
        playerId = `user:${auth.userId}`
        nickname = await store.getNickname(auth.userId).catch(() => null)
      }
      if (socket.disconnected) return // 확인을 기다리는 사이 창을 닫았다
      person = people.get(playerId)
      if (person?.socket) {
        // 같은 사람이 새 창으로 접속: 이전 창은 끊되, "끊김"으로 치지 않는다
        const old = person.socket
        old.data.replaced = true
        old.emit('replaced')
        old.disconnect(true)
      }
      if (!person) {
        person = { playerId, name: '', character: DEFAULT_CHARACTER, wear: '', socket: null, place: 'entrance', matchId: null, offer: false, userId: null, record: null, nameTooLong: false, emojiAt: 0, rematch: null }
        people.set(playerId, person)
      }
      person.socket = socket
      person.userId = auth?.userId ?? null
      // 캐릭터: 화면이 알려 준 것(맵에서 고른 동물). 이상한 값이면 지금 것을 그대로 둔다
      person.character = validCharacter(character) ?? person.character
      // 맵에서 입은 옷 (옷 이름만. 그림은 화면이 각자의 맵에게 받는다)
      person.wear = cleanWear(wear)
      // 로그인한 사람은 계정에 저장된 닉네임 (아직 없으면 빈 이름, 화면이 정하게 한다)
      // 계정 닉네임이 규칙(8글자)보다 길면 없는 것처럼 다루고 다시 정하게 한다
      person.name = auth ? validNickname(nickname) ?? '' : cleanName(name)
      person.nameTooLong = Boolean(auth && nickname && !validNickname(nickname))
      await loadRecord(person)
      if (person.socket !== socket) return // 기다리는 사이 다른 창이 이어받았다
      ready = true
      sendMe(person)

      // 나가지 않은 게임이 있으면: 방금까지 하던 중이면 바로 이어서, 아니면 이어할지 묻는다
      const entry = matches.get(person.matchId)
      if (entry && entry.match.seatOf(playerId) >= 0) {
        if (resume) {
          person.offer = false
          moveTo(person, 'game')
          entry.match.setConnected(playerId, true)
          sendGame(person.matchId)
        } else {
          person.offer = true
          moveTo(person, 'entrance')
          socket.emit('resume:offer')
        }
        return
      }
      if (person.place === 'room' && rooms.codeOf(playerId)) {
        moveTo(person, 'room')
        sendRoom(rooms.codeOf(playerId))
      } else {
        moveTo(person, 'entrance')
      }
    }))

    // hello 처리가 다 끝나기 전에 온 메시지는 무시한다
    const on = (event, handler) =>
      socket.on(event, safe((data) => ready && person && person.socket === socket && handler(data ?? {})))

    // 로그인한 사람이 게임 닉네임을 정한다 (계정에 저장되어 다른 기기에서도 같다)
    on('profile:name', ({ name }) => {
      if (!person.userId) return
      const valid = validNickname(name)
      if (!valid) {
        // 규칙에 안 맞는 이름은 저장하지 않는다. 화면은 닉네임 정하기에 그대로 머문다
        sendMe(person)
        return
      }
      person.name = valid
      person.nameTooLong = false
      store.saveNickname(person.userId, person.name).catch((error) => console.error('닉네임 저장 중 오류:', error))
      sendMe(person)
    })

    // 빠른 대전: 들어갈 공개방이 없으면 새 공개방의 방장이 된다
    on('quick:join', () => {
      if (!isFree(person)) return
      const code = rooms.quick(seatInfo(person))
      moveTo(person, 'room')
      sendRoom(code)
    })

    // isPublic: 공개방(true)인지 비공개방인지
    on('room:create', ({ isPublic }) => {
      if (!isFree(person)) return
      const code = rooms.create(seatInfo(person), { isPublic })
      moveTo(person, 'room')
      sendRoom(code)
    })
    on('room:join', ({ code }) => {
      if (!isFree(person)) return
      const result = rooms.join(code, seatInfo(person))
      if (!result.ok) return socket.emit('room:error', { error: result.error })
      moveTo(person, 'room')
      sendRoom(rooms.codeOf(person.playerId))
    })
    // 다시 하기: 방금 끝난 게임의 사람들이 초대코드 없이 같은 방에 모인다 (먼저 누른 사람이 방장)
    on('room:again', () => {
      if (!isFree(person) || !person.rematch) return
      const { room, until } = person.rematch
      const result = Date.now() < until ? rooms.reopen(room, seatInfo(person)) : { ok: false, error: 'EXPIRED' }
      if (!result.ok) return socket.emit('again:error', { error: result.error })
      moveTo(person, 'room')
      sendRoom(room.code)
    })
    on('room:leave', () => {
      if (person.place !== 'room') return
      const code = rooms.leave(person.playerId)
      moveTo(person, 'entrance')
      sendRoom(code)
    })
    // 방장이 빈자리에 컴퓨터를 넣거나 뺀다 ({ add: true } 넣기, { add: false } 빼기)
    on('room:bot', ({ add }) => {
      if (person.place !== 'room') return
      const changed = add ? rooms.addBot(person.playerId) : rooms.removeBot(person.playerId)
      if (changed) sendRoom(rooms.codeOf(person.playerId))
    })
    // 시작 전 방에서 내 캐릭터를 바꾼다 (같은 캐릭터를 다른 사람이 써도 된다)
    on('room:character', ({ character }) => {
      if (person.place !== 'room') return
      const code = rooms.setCharacter(person.playerId, character)
      if (!code) return
      person.character = validCharacter(character)
      sendRoom(code)
    })
    // 방장이 시작 전에 말 개수(3 또는 4)를 바꾼다
    on('room:pieces', ({ pieces } = {}) => {
      if (person.place !== 'room') return
      if (rooms.setPieces(person.playerId, pieces)) sendRoom(rooms.codeOf(person.playerId))
    })
    on('room:start', () => {
      if (person.place === 'room') rooms.start(person.playerId)
    })

    on('game:action', ({ action }) => {
      const entry = matches.get(person.matchId)
      if (entry && person.place === 'game') entry.match.act(person.playerId, action)
    })
    // 자동 진행 끄기 (컴퓨터가 대신 두던 내 차례를 내가 이어서)
    on('game:manual', () => {
      const entry = matches.get(person.matchId)
      if (entry && person.place === 'game') entry.match.takeBack(person.playerId)
    })
    // 이모지 보내기 (내 차례가 아니어도 된다)
    on('game:emoji', ({ emoji }) => sendEmoji(person, emoji))
    on('game:resume', () => {
      const entry = matches.get(person.matchId)
      if (!entry || !person.offer) return
      person.offer = false
      moveTo(person, 'game')
      entry.match.setConnected(person.playerId, true)
      sendGame(person.matchId)
    })
    on('game:leave', () => {
      const entry = matches.get(person.matchId)
      if (!entry) return
      person.matchId = null
      person.offer = false
      moveTo(person, 'entrance')
      entry.match.leave(person.playerId)
    })

    socket.on('disconnect', () => {
      if (!person || socket.data.replaced || person.socket !== socket) return
      person.socket = null
      person.offer = false
      if (person.place === 'room') sendRoom(rooms.leave(person.playerId))
      const entry = matches.get(person.matchId)
      if (entry) {
        person.place = 'away'
        entry.match.setConnected(person.playerId, false)
      } else {
        person.place = 'entrance'
      }
    })
  })

  return {
    // 서버를 끌 때: 진행 중인 게임의 예약을 모두 멈춘다
    close() {
      for (const entry of matches.values()) entry.match.stop()
      matches.clear()
    },
  }
}
