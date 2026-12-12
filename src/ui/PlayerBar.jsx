// 맨 아래 플레이어 바: 2~4명을 항상 한 줄로. 받침대 위 캐릭터(색), 이름, 완주 수, 상태를 보여 주고 차례인 칸을 환하게 강조한다
// 작은 휴대폰에서는 칸 안을 두 줄(이름 / 상태와 완주 수)로 쌓는다
// 자리가 좁으면 이름만 …으로 줄이고 완주 수는 줄이지 않는다
import PieceIcon from './PieceIcon.jsx'
import { RoomFrame } from './LobbyArt.jsx'
import { PIECES_PER_PLAYER } from '../rules/game.js'

const SEAT_NOTES = { away: '자동', left: '나감' }

// height: 바의 높이(px). 캐릭터와 테두리 크기를 여기에 맞춘다
export default function PlayerBar({ state, seats = [], mySeat = null, height = 42 }) {
  return (
    <div className="player-bar" aria-label="플레이어">
      {state.players.map((player, owner) => {
        const mine = state.pieces.filter((p) => p.owner === owner)
        const done = mine.filter((p) => p.status === 'done').length
        const waiting = mine.filter((p) => p.status === 'waiting').length
        const note = SEAT_NOTES[seats[owner]?.status]
        return (
          <div
            key={owner}
            className={owner === state.current ? 'pl cur' : 'pl'}
            aria-current={owner === state.current ? 'true' : undefined}
          >
            <RoomFrame folder="game" name="bar" slice={[9, 9, 9, 9]} thin={height / 76} />
            <PieceIcon color={player.color} character={player.character} size={Math.round(height * 0.72)} />
            <span className="pl-who">
              <span className="nm">
                {seats[owner]?.kind === 'bot' && <span aria-label="컴퓨터">🤖 </span>}
                {player.name}
              </span>
              {owner === mySeat && <span className="me">(나)</span>}
            </span>
            <span className="pl-meta">
              {note && <span className="pl-note">{note}</span>}
              {waiting > 0 && <span className="pl-note wait">대기 {waiting}</span>}
              <span className="dn">{`완주 ${done}/${PIECES_PER_PLAYER}`}</span>
            </span>
          </div>
        )
      })}
    </div>
  )
}
