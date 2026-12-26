// 출발 대기: 조작부 안(나무판 아래)에, 지금 차례인 사람의 출발 전 말을 한 줄로 모아 보여 준다
// 어느 대기 말을 꺼내도 결과가 같으므로 줄 전체가 버튼 하나다 (손가락으로 누르기 쉽게)
// props: state, clickablePieceIds, selectedPieceId, onPieceClick(대표 말 id), height(줄 높이 px)
import { GLOW } from './aura.js'
import PieceIcon from './PieceIcon.jsx'
import { pieceCount } from '../rules/game.js'

export default function HomeDock({ state, clickablePieceIds = [], selectedPieceId = null, onPieceClick, height = 40 }) {
  const owner = state.current
  const player = state.players[owner]
  const home = state.pieces.filter((p) => p.owner === owner && p.status === 'home')
  const leader = home.find((p) => clickablePieceIds.includes(p.id))
  const selected = home.some((p) => p.id === selectedPieceId)
  // 윷판 위의 말을 고른 동안에는 누르면 이 말로 바꿀 수 있지만, 반짝이지는 않는다
  const inviting = leader && selectedPieceId === null
  // 아우라는 말 하나에만: 꺼낼 수 있으면 깜빡이고, 골랐으면 켜진 채로 있다
  const aura = selected ? 'dock-aura on' : inviting ? 'dock-aura' : null
  const cell = Math.max(20, height - 10) // 말 한 칸의 크기 (줄 높이에서 위아래 여백을 뺀 만큼)
  const total = pieceCount(state) // 이 게임의 말 개수 (3 또는 4)
  return (
    <button
      type="button"
      className={`home-dock row panel-row${inviting ? ' clickable' : ''}`}
      style={{ height }}
      disabled={!leader}
      aria-label={leader ? `${player.name}의 새 말 꺼내기` : `${player.name}의 출발 전 말 ${home.length}개`}
      onClick={() => leader && onPieceClick?.(leader.id)}
    >
      <span className="row-label">대기 말</span>
      {/* 말 3개든 4개든 한 줄로 나란히 */}
      <span className="dock-grid row">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < home.length ? 'dock-cell' : 'dock-cell empty'} style={{ width: cell, height: cell }}>
            {i === 0 && aura && <span className={aura} style={{ '--g': GLOW }} />}
            {i < home.length && <PieceIcon color={player.color} character={player.character} wear={player.wear} size={Math.round(cell * 0.86)} />}
          </span>
        ))}
      </span>
    </button>
  )
}
