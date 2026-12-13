// 대기실(공개방, 비공개방): 초대코드와 자리 네 장. 방장은 빈자리에 컴퓨터를 넣거나 빼고,
// 사람과 컴퓨터를 합쳐 2명 이상이면 시작한다. 내 자리를 누르면 캐릭터를 바꿀 수 있다.
// 판·버튼·현판은 보내 주신 대기실 그림에서 잘라 만든 픽셀 그림(public/room)이다.
import { useState } from 'react'
import { PLAYER_COLORS, PIECE_CHOICES } from '../rules/game.js'
import { Fit } from './Plank.jsx'
import { roomLayout } from './lobbyLayout.js'
import { recordLabel } from './record.js'
import NoticeScreen from './NoticeScreen.jsx'
import CharacterStand from './CharacterStand.jsx'
import CharacterPicker from './CharacterPicker.jsx'
import { RoomFrame } from './LobbyArt.jsx'

const SEATS = 4

// 아래쪽 안내 글
function hintText(view, isHost, total) {
  if (!isHost) return '방장이 시작하기를 기다리는 중이에요'
  if (total < 2) return '친구를 부르거나 컴퓨터를 넣으면 시작할 수 있어요'
  return view.isPublic ? '빠른 대전이나 초대코드로 친구가 들어올 수 있어요' : '초대코드를 아는 친구만 들어올 수 있어요'
}

// 말 개수 고르기: 방장은 3개·4개 버튼 중 하나를 누르고(고른 쪽이 눌린 모양), 다른 사람에게는 글자로만 보인다
function PieceChoice({ box, pieces, isHost, onPieces }) {
  if (!isHost) {
    return (
      <div className="room-pieces" style={box} role="status">
        <span className="room-bubble">
          <RoomFrame name="notice" slice={[0, 10, 0, 24]} />
          <span className="room-text">{`말 ${pieces}개로 해요`}</span>
        </span>
      </div>
    )
  }
  return (
    <div className="room-pieces" style={box} role="group" aria-label="말 개수">
      <span className="room-pieces-label">말 개수</span>
      {PIECE_CHOICES.map((n) => (
        <button
          key={n}
          type="button"
          className={n === pieces ? 'room-pill room-piece on' : 'room-pill room-piece'}
          aria-pressed={n === pieces}
          onClick={() => n !== pieces && onPieces?.(n)}
        >
          <RoomFrame name="bot-button" slice={[0, 12, 0, 12]} />
          <span className="room-text">{n}개</span>
        </button>
      ))}
    </div>
  )
}

// onBot(add): 방장이 컴퓨터를 넣거나(true) 뺀다(false), onCharacter(이름): 내 캐릭터 바꾸기, onPieces(개수): 방장이 말 개수 고르기
export default function RoomScreen({ view, onStart, onLeave, onBot, onCharacter, onPieces }) {
  const [picking, setPicking] = useState(false)
  if (!view) return <NoticeScreen text="방에 들어가는 중…" />
  const isHost = view.myIndex === view.hostIndex
  const bots = view.bots ?? 0
  const total = view.players.length + bots // 사람 + 컴퓨터
  const characters = view.characters ?? []
  const pieces = view.pieces ?? 3 // 이 방의 말 개수 (방장이 고름)
  return (
    <Fit>
      {(fit) => {
        const at = roomLayout(fit)
        const seatTop = at.seats[0].top
        return (
          <>
            <button type="button" className="room-exit" style={at.leave} aria-label="나가기" onClick={onLeave}>
              <RoomFrame name="exit" slice={[0, 8, 0, 24]} />
              <span className="room-text">나가기</span>
            </button>
            <div className="room-title" style={at.title}>
              <RoomFrame name="title" slice={[0, 52, 0, 52]} />
              <h1>{view.isPublic ? '공개방' : '비공개방'}</h1>
            </div>
            <div className="room-code" style={at.code} role="img" aria-label={`초대코드 ${view.code.split('').join(' ')}`}>
              <span className="room-code-label">초대코드</span>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="room-tile">
                  <RoomFrame name="code-tile" />
                  <span className="room-text">{view.code[i] ?? ''}</span>
                </span>
              ))}
            </div>
            {Array.from({ length: SEATS }, (_, i) => (
              <Seat
                key={i}
                box={at.seats[i]}
                index={i}
                view={view}
                character={characters[i]}
                bots={bots}
                isHost={isHost}
                onBot={onBot}
                onOpen={() => setPicking(true)}
              />
            ))}
            <p className="room-hint" style={at.hint} role="status">
              <span className="room-bubble">
                <RoomFrame name="notice" slice={[0, 10, 0, 24]} />
                <span className="room-text">{hintText(view, isHost, total)}</span>
              </span>
            </p>
            <PieceChoice box={at.pieces} pieces={pieces} isHost={isHost} onPieces={onPieces} />
            {isHost && (
              <button type="button" className="room-start" style={at.start} aria-label="시작" disabled={total < 2} onClick={onStart}>
                <RoomFrame name="start" slice={[0, 34, 0, 34]} />
                <span className="room-start-label">시작</span>
                {total >= 2 && <span className="room-start-sub">{`${total}명이서 · 말 ${pieces}개`}</span>}
              </button>
            )}
            {picking && (
              <>
                <div className="picker-dim" style={{ left: fit.L, top: fit.T, width: fit.R - fit.L, height: fit.B - fit.T }} onClick={() => setPicking(false)} />
                <CharacterPicker
                  box={{ left: fit.CL + 40, top: seatTop + 10, width: fit.CR - fit.CL - 80, height: at.seats[0].height - 20 }}
                  current={characters[view.myIndex]}
                  onPick={(name) => {
                    setPicking(false)
                    onCharacter?.(name)
                  }}
                  onClose={() => setPicking(false)}
                />
              </>
            )}
          </>
        )
      }}
    </Fit>
  )
}

// 자리 카드의 캐릭터 크기: 위쪽 배지 줄과 이름·승률·바꾸기 버튼을 빼고 남는 만큼 (40~96)
const standSize = (height) => Math.max(40, Math.min(96, height - 172))

// 자리 한 장: 사람 → 컴퓨터 → 빈자리 순서. 받침대 색은 자리 순서(빨강·파랑·초록·노랑)
function Seat({ box, index, view, character, bots, isHost, onBot, onOpen }) {
  const person = view.players[index]
  const botNumber = index - view.players.length + 1
  const bot = person === undefined && botNumber <= bots
  if (person === undefined && !bot) {
    return (
      <div className="seat empty" style={box}>
        <RoomFrame name="seat-empty" />
        <span className="seat-name">빈자리</span>
        {isHost && (
          <button type="button" className="room-pill big" aria-label="컴퓨터 넣기" onClick={() => onBot(true)}>
            <RoomFrame name="bot-button" slice={[0, 12, 0, 12]} />
            <span className="room-text">컴퓨터 넣기</span>
          </button>
        )}
      </div>
    )
  }
  const host = !bot && index === view.hostIndex
  const me = !bot && index === view.myIndex
  const inside = (
    <>
      <RoomFrame name="seat" />
      {host && (
        <span className="seat-badge host">
          <RoomFrame name="badge-host" slice={[0, 8, 0, 22]} />
          <span className="room-text">방장{me ? ' · 나' : ''}</span>
        </span>
      )}
      {!host && me && (
        <span className="seat-badge">
          <RoomFrame name="badge" slice={[0, 8, 0, 8]} />
          <span className="room-text">나</span>
        </span>
      )}
      <CharacterStand character={character} color={PLAYER_COLORS[index]} size={standSize(box.height)} className="seat-character" />
      <span className="seat-name">{bot ? `컴퓨터${botNumber}` : person}</span>
      <span className="seat-record">{bot ? '컴퓨터' : recordLabel(view.records?.[index])}</span>
      {me && (
        <span className="room-pill">
          <RoomFrame name="badge" slice={[0, 8, 0, 8]} />
          <span className="room-text">눌러서 캐릭터 바꾸기</span>
        </span>
      )}
    </>
  )
  // 내 자리는 통째로 버튼 (누르면 캐릭터 고르기 창)
  if (me) {
    return (
      <button type="button" className="seat mine" style={box} aria-label="캐릭터 바꾸기" onClick={onOpen}>
        {inside}
      </button>
    )
  }
  return (
    <div className="seat taken" style={box}>
      {inside}
      {bot && isHost && botNumber === bots && (
        <button type="button" className="seat-badge right" aria-label={`컴퓨터${botNumber} 빼기`} onClick={() => onBot(false)}>
          <RoomFrame name="badge" slice={[0, 8, 0, 8]} />
          <span className="room-text">빼기</span>
        </button>
      )}
    </div>
  )
}
