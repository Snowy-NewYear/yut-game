// 맨 아래 플레이어 바: 2~4명을 항상 한 줄로. 캐릭터(조금 크게, 머리가 바 위로 살짝 나온다), 이름, 상태,
// 완주한 말 표시(말 모양이 완주할 때마다 하나씩 그 사람 색으로 채워진다)를 보여 준다.
// 지금 차례인 칸만 살짝 올라오고 금색 테두리와 은은한 빛이 난다.
// 자리가 좁으면 이름만 …으로 줄이고 완주 표시는 줄이지 않는다
import PieceIcon from './PieceIcon.jsx'
import { auraOf } from './aura.js'
import { pieceCount } from '../rules/game.js'
import { EMOJIS } from '../rules/emojis.js'
import { EmojiImage } from './EmojiButton.jsx'

const SEAT_NOTES = { away: '자동', left: '나감' }

// height: 바의 높이(px). 캐릭터 크기를 여기에 맞춘다
// emojis: 지금 떠 있는 이모지 { 자리 번호: { emoji, key } }, bubble: 말풍선 크기(px)
export default function PlayerBar({ state, seats = [], mySeat = null, height = 42, emojis = {}, bubble = 28 }) {
  const total = pieceCount(state)
  return (
    <div className="player-bar" aria-label="플레이어">
      {state.players.map((player, owner) => {
        const mine = state.pieces.filter((p) => p.owner === owner)
        const done = mine.filter((p) => p.status === 'done').length
        const waiting = mine.filter((p) => p.status === 'waiting').length
        const note = SEAT_NOTES[seats[owner]?.status]
        const color = auraOf(player.color)
        const said = emojis[owner]
        const avatar = Math.round(height * 1.18) // 예전(0.72배)보다 크게: 바 높이보다 커서 머리가 바 위로 나온다
        return (
          <div
            key={owner}
            className={owner === state.current ? 'pl cur' : 'pl'}
            style={{ '--pc': color }}
            aria-current={owner === state.current ? 'true' : undefined}
          >
            {/* 캐릭터: 바 위로 머리가 살짝 나오게 (자리는 avatar 폭만큼만 차지한다) */}
            <span className="pl-avatar" style={{ width: avatar }}>
              <PieceIcon color={player.color} character={player.character} wear={player.wear} size={avatar} />
            </span>
            {/* 컴퓨터도 이름만 (이름이 '컴퓨터1'이라 CPU 표시는 뺐다, 수정 요청 2026-12-21) */}
            {/* 내 칸은 닉네임 대신 "나" (사용자 결정 2026-12-26) */}
            {/* 이모지를 보내면 캐릭터 옆 이름 자리에 말풍선이 잠깐 뜬다 (윷판을 가리지 않게 바 안에). 그동안 이름은 숨긴다 */}
            <span className={said ? 'pl-who talking' : 'pl-who'}>
              <span className="nm">{owner === mySeat ? '나' : player.name}</span>
              {said && (
                <span
                  key={said.key}
                  className="pl-emoji"
                  role="img"
                  aria-label={`${owner === mySeat ? '나' : player.name}: ${EMOJIS.find((e) => e.id === said.emoji)?.label}`}
                  style={{ width: bubble, height: bubble }}
                >
                  <EmojiImage id={said.emoji} size={bubble - 8} />
                </span>
              )}
            </span>
            <span className="pl-meta">
              {note && <span className="pl-note">{note}</span>}
              {waiting > 0 && <span className="pl-note wait">대기 {waiting}</span>}
              {/* 완주 표시: 말 모양 total개. 완주한 만큼 채워진다 */}
              <span className="dn" role="img" aria-label={`완주 ${done}/${total}`}>
                {Array.from({ length: total }, (_, i) => (
                  <PieceMark key={i} filled={i < done} />
                ))}
              </span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

// 작은 말 모양 (머리 + 몸통). filled면 그 사람 색으로 채우고, 아니면 테두리만
function PieceMark({ filled }) {
  return (
    <svg className={filled ? 'pm on' : 'pm'} viewBox="0 0 12 16" aria-hidden="true">
      <circle cx="6" cy="4.5" r="3.4" />
      <path d="M2 15 L3.4 8.6 Q6 7.4 8.6 8.6 L10 15 Z" />
    </svg>
  )
}
