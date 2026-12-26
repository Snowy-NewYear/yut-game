// 대기실(공개방, 비공개방): 초대코드와 자리 네 장. 방장은 빈자리에 컴퓨터를 넣거나 빼고,
// 사람과 컴퓨터를 합쳐 2명 이상이면 시작한다. 내 자리를 누르면 캐릭터를 바꿀 수 있다.
// 나가기는 오른쪽 위 [나가기] 버튼이다: 로비로 간다 (마을로는 로비의 [나가기] 버튼으로 간다).
// 판·버튼·현판은 보내 주신 대기실 그림에서 잘라 만든 픽셀 그림(public/room)이다.
import ExitIcon from './ExitIcon.jsx'
import { useEffect, useState } from 'react'
import { PLAYER_COLORS, PIECE_CHOICES } from '../rules/game.js'
import { Fit } from './Plank.jsx'
import { pickerBox, roomLayout } from './lobbyLayout.js'
import { recordLabel } from './record.js'
import NoticeScreen from './NoticeScreen.jsx'
import CharacterStand from './CharacterStand.jsx'
import { myWear } from '../net/look.js'
import CharacterPicker from './CharacterPicker.jsx'
import { Glyph, RoomFrame } from './LobbyArt.jsx'
import SettingsButton from './SettingsButton.jsx'
import SettingsDialog from './SettingsDialog.jsx'

const SEATS = 4

// 아래쪽 안내 글
function hintText(view, isHost, total) {
  if (!isHost) return '방장이 시작하기를 기다리는 중이에요'
  if (total < 2) return '한 명 더 있으면 시작할 수 있어요'
  return view.isPublic ? '빠른 대전이나 초대코드로 친구가 들어올 수 있어요' : '초대코드를 아는 친구만 들어올 수 있어요'
}

// 말 개수 고르기: 방장은 3개·4개 버튼 중 하나를 누르고(고른 쪽이 눌린 모양), 다른 사람에게는 글자로만 보인다
function PieceChoice({ box, pieces, isHost, onPieces }) {
  if (!isHost) {
    return (
      <div className="room-pieces" style={box} role="status">
        <span className="room-pieces-label">{`말 ${pieces}개로 해요`}</span>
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
          <RoomFrame name={n === pieces ? 'bot-button' : 'bar'} />
          <span className="room-text">{n}개</span>
        </button>
      ))}
    </div>
  )
}

// onBot(add): 방장이 컴퓨터를 넣거나(true) 뺀다(false), onCharacter(이름): 내 캐릭터 바꾸기, onPieces(개수): 방장이 말 개수 고르기
// onLeave: 로비로 나가기 (오른쪽 위 [나가기] 버튼. 마을로는 로비의 [나가기] 버튼으로 간다)
export default function RoomScreen({ view, onStart, onLeave, onBot, onCharacter, onPieces }) {
  const [picking, setPicking] = useState(false)
  const [settings, setSettings] = useState(false) // 설정 창을 열었는지
  if (!view) return <NoticeScreen text="방에 들어가는 중…" />
  const isHost = view.myIndex === view.hostIndex
  const bots = view.bots ?? 0
  const total = view.players.length + bots // 사람 + 컴퓨터
  const characters = view.characters ?? []
  const pieces = view.pieces ?? 3 // 이 방의 말 개수 (방장이 고름)
  return (
    <>
    <Fit>
      {(fit) => {
        const at = roomLayout(fit)
        return (
          <>
            {/* 오른쪽 위: 나가기(로비로). 왼쪽 위는 설정, 그 옆에 초대코드 */}
            <button type="button" className="corner-button" style={at.leave} aria-label="나가기" onClick={onLeave}>
              <RoomFrame name="exit" />
              <span className="room-text"><ExitIcon />나가기</span>
            </button>
            <InviteCode box={at.code} code={view.code} compact={at.code.width < 185} />
            <div className="room-title" style={at.title}>
              <RoomFrame name="title" slice={[0, 52, 0, 52]} />
              <h1>{view.isPublic ? '공개방' : '비공개방'}</h1>
            </div>
            <SettingsButton box={at.settings} onClick={() => setSettings(true)} />
            {Array.from({ length: SEATS }, (_, i) => (
              <Seat
                key={i}
                box={at.seats[i]}
                index={i}
                view={view}
                character={characters[i]}
                wear={i === view.myIndex ? myWear() : view.wears?.[i]}
                bots={bots}
                isHost={isHost}
                onBot={onBot}
                onOpen={() => setPicking(true)}
              />
            ))}
            {/* 아래 패널: [안내 글 | 말 개수 | 시작] */}
            <div className="room-panel" style={at.panel}>
              <RoomFrame name="exit" />
            </div>
            <p className="room-hint" style={at.hint} role="status">
              {hintText(view, isHost, total)}
            </p>
            <PieceChoice box={at.pieces} pieces={pieces} isHost={isHost} onPieces={onPieces} />
            {isHost && (
              <button type="button" className="room-start" style={at.start} aria-label="시작" disabled={total < 2} onClick={onStart}>
                <RoomFrame name="throw" />
                <span className="room-start-label">시작</span>
              </button>
            )}
            {picking && (
              <>
                <div className="picker-dim" style={{ left: fit.L, top: fit.T, width: fit.R - fit.L, height: fit.B - fit.T }} onClick={() => setPicking(false)} />
                <CharacterPicker
                  box={pickerBox(fit)}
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
    {settings && <SettingsDialog onClose={() => setSettings(false)} />}
    </>
  )
}

// 왼쪽 위 초대코드: [초대코드 4F7K ⧉]. 복사 버튼을 누르면 코드를 복사하고 잠깐 체크 표시(✓)로 바뀐다
// (사용자 피드백 2026-12-18: "초대코드 복사 눌렀을 때 체크 표시로 바뀌도록". 예전에는 "복사했어요" 글자)
// compact: 좁은 휴대폰에서는 "초대코드" 글자를 빼고 [4F7K ⧉]만 보여 준다
function InviteCode({ box, code, compact = false }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])
  const copy = () => {
    navigator.clipboard
      ?.writeText(code)
      .then(() => setCopied(true))
      .catch(() => {})
  }
  return (
    <div className="room-code" style={box}>
      <RoomFrame name="exit" />
      {!compact && <span className="room-code-label">초대코드</span>}
      <span className="room-code-text" role="img" aria-label={`초대코드 ${code.split('').join(' ')}`}>
        {code}
      </span>
      <button type="button" className={copied ? 'room-copy done' : 'room-copy'} aria-label={copied ? '복사했어요' : '초대코드 복사'} onClick={copy}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </button>
    </div>
  )
}

// 복사 그림: 겹친 네모 두 개 (도트)
function CopyIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M3 0h8v8h-2v-1h1v-6h-6v1h-1z M0 3h8v8h-8z M1 4v6h6v-6z" fillRule="evenodd" />
    </svg>
  )
}

// 체크 그림 (도트): 복사했을 때
function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M9 2h2v2h-1v1h-1v1h-1v1h-1v1h-1v1h-2v-1h-1v-1h-1v-1h-1v-2h2v1h1v1h1v-1h1v-1h1v-1h1z" />
    </svg>
  )
}

// 자리 카드의 캐릭터 크기: 이름·승률·바꾸기 버튼을 빼고 남는 만큼 (40~130)
const standSize = (height) => Math.max(40, Math.min(130, height - 118))

// 자리 한 장: 사람 → 컴퓨터 → 빈자리 순서. 받침대 색은 자리 순서(빨강·파랑·초록·노랑)
function Seat({ box, index, view, character, wear, bots, isHost, onBot, onOpen }) {
  const person = view.players[index]
  const botNumber = index - view.players.length + 1
  const bot = person === undefined && botNumber <= bots
  if (person === undefined && !bot) {
    return (
      <div className="seat empty" style={box}>
        <RoomFrame name="seat-empty" />
        <span className="seat-name">빈자리</span>
        {isHost && (
          <button type="button" className="room-pill big" aria-label="컴퓨터 추가" onClick={() => onBot(true)}>
            <RoomFrame name="bot-button" />
            <span className="room-text">+ 컴퓨터 추가</span>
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
          <RoomFrame name="badge-host" />
          <span className="room-text">방장</span>
        </span>
      )}
      {!host && me && (
        <span className="seat-badge">
          <RoomFrame name="badge" />
          <span className="room-text">나</span>
        </span>
      )}
      <CharacterStand character={character} wear={wear} color={PLAYER_COLORS[index]} size={standSize(box.height)} className="seat-character" />
      <span className="seat-name">{bot ? `컴퓨터${botNumber}` : person}</span>
      <span className="seat-record">{bot ? '컴퓨터' : recordLabel(view.records?.[index])}</span>
      {me ? (
        <span className="room-pill">
          <RoomFrame name="badge" />
          <span className="room-text">캐릭터 변경</span>
        </span>
      ) : (
        // 다른 자리에도 같은 크기의 보이지 않는 빈칸: 그래야 모든 캐릭터가 같은 높이에 선다 (수정 요청 2026-12-21)
        <span className="room-pill blank" aria-hidden="true">
          <span className="room-text">캐릭터 변경</span>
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
          <RoomFrame name="badge" />
          <Glyph name="x" k={1.6} />
        </button>
      )}
    </div>
  )
}
