// 출발 대기: 윷판의 출발 칸 바깥에, 지금 차례인 사람의 출발 전 말을 모아 보여 준다
// 어느 대기 말을 꺼내도 결과가 같으므로 상자 전체가 버튼 하나다 (손가락으로 누르기 쉽게)
// props: state, clickablePieceIds, selectedPieceId, onPieceClick(대표 말 id), size(상자 너비 px)
import { auraOf } from './aura.js'
import PieceIcon from './PieceIcon.jsx'
import { RoomFrame } from './LobbyArt.jsx'
import { pieceCount } from '../rules/game.js'

export default function HomeDock({ state, clickablePieceIds = [], selectedPieceId = null, onPieceClick, size, unit = 2 }) {
  const owner = state.current
  const player = state.players[owner]
  const home = state.pieces.filter((p) => p.owner === owner && p.status === 'home')
  const leader = home.find((p) => clickablePieceIds.includes(p.id))
  const selected = home.some((p) => p.id === selectedPieceId)
  // 아우라는 말 하나에만: 꺼낼 수 있으면 깜빡이고, 골랐으면 켜진 채로 있다
  const aura = selected ? 'dock-aura on' : leader ? 'dock-aura' : null
  const cell = Math.floor(size * 0.38)
  const total = pieceCount(state) // 이 게임의 말 개수 (3 또는 4)
  return (
    <button
      type="button"
      className={`home-dock${leader ? ' clickable' : ''}`}
      disabled={!leader}
      aria-label={leader ? `${player.name}의 새 말 꺼내기` : `${player.name}의 출발 전 말 ${home.length}개`}
      onClick={() => leader && onPieceClick?.(leader.id)}
    >
      <RoomFrame name="dock" unit={unit} />
      {/* 말 4개는 2×2, 3개는 위 2개 + 아래 가운데 1개 */}
      <span className={total === 3 ? 'dock-grid three' : 'dock-grid'}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < home.length ? 'dock-cell' : 'dock-cell empty'} style={{ width: cell, height: cell }}>
            {i === 0 && aura && <span className={aura} style={{ '--g': auraOf(player.color) }} />}
            {i < home.length && <PieceIcon color={player.color} character={player.character} size={Math.round(cell * 0.86)} />}
          </span>
        ))}
      </span>
    </button>
  )
}
