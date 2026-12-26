// 윷판과 말을 그리는 화면 부품 (SVG 그림)
// 규칙 판단은 하지 않는다. 어떤 말을 누를 수 있고 어디로 갈 수 있는지는 GameScreen이 알려 준다.
import { POINTS, BOARD_W, BOARD_H, BOARD_ART } from './boardLayout.js'
import { getGroupAt } from '../rules/game.js'
import { GLOW } from './aura.js'
import { asset } from './assets.js'
import { CHARACTERS } from './characters.js'
import { CharacterArtSvg } from './CharacterArt.jsx'
import { pedestalOf } from './CharacterStand.jsx'
import { PieceArrow } from './GoldArrow.jsx'

// 칸 번호들을 뒤쪽(위)부터: 앞에 있는 말이 뒤의 말을 가리도록 이 순서로 그린다
const BACK_TO_FRONT = Object.keys(POINTS).map(Number).sort((a, b) => POINTS[a].y - POINTS[b].y)

// 자리: 그 칸에 놓는다 (안쪽은 칸 가운데가 0,0인 좌표로 그린다)
const placeAt = (p) => `translate(${p.x} ${p.y})`

// 누르는 영역 (칸 가운데가 0,0): 눈에 보이는 말 전체, 머리 끝부터 받침대 아래까지. half는 너비의 절반(최소)
// 예전에는 얼굴과 몸 가운데만 눌려서 귀나 받침대를 누르면 반응이 없었다 (사용자 피드백 2026-12-26)
// 세로로 붙은 칸 사이가 120이라, 높이가 이보다 작아야 앞뒤 말의 영역이 겹치지 않는다
export const HIT = { top: -76, bottom: 28, half: 46 }
const hitBox = (hitRadius) => {
  const half = Math.max(HIT.half, hitRadius)
  return { x: -half, y: HIT.top, width: half * 2, height: HIT.bottom - HIT.top, className: 'hit' }
}

// 키보드(Enter, 스페이스)로도 누를 수 있게 해 주는 도우미
const onEnter = (fn) => (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    fn()
  }
}

// props
// - state: 게임 상태
// - clickablePieceIds: 지금 누를 수 있는 말(묶음 대표) id 목록. 말을 고른 동안에는 바꿔 고를 수 있는 다른 말들
// - selectedPieceId: 지금 고른 말 id (없으면 null)
// - targets: 고른 말이 갈 수 있는 곳 [{ key, to, finishes, stacks, resultLabel, label }]
//   칸 위에는 결과 이름을 적지 않는다 (반투명한 말이 미리 서 있으므로). 결과 이름은 label(화면 읽기용)에만 들어간다
//   finishes(완주)는 판 밖의 완주 자리(FinishSpot.jsx)에 그리므로 여기서는 그리지 않는다
// - moving: 한 칸씩 움직이는 중인 말 { owner, count(업힌 개수), at(지금 칸 또는 'exit') } (없으면 null)
// - hitRadius: 손가락으로 누르기 쉽게 만든 투명한 누르는 영역의 너비 절반 (윷판 좌표 단위)
// - exit: 완주한 말이 나가는 곳 { x, y } (완주 팻말 자리, gameLayout.js)
// - effect: 잡기·업기·완주 직후의 짧은 연출 (effects.js의 moveEffect, 없으면 null)
// - waitingBelow: true면 "완주 대기 중"을 도착점 칸 바로 아래(판 테두리)에 작게 쓴다 (PC). false면 판 안쪽에 크게 (휴대폰)
// - onPieceClick(pieceId), onTargetClick(key)
export default function Board({ state, waitingBelow = false, clickablePieceIds = [], selectedPieceId = null, targets = [], moving = null, hitRadius = 46, exit = { x: 800, y: 560 }, effect = null, onPieceClick, onTargetClick }) {
  const waitingHere = getGroupAt(state, 0).some((p) => p.status === 'waiting')
  // 고른 말: 갈 수 있는 칸마다 이 말이 반투명하게 미리 서 있는다 (업힌 말이면 같은 개수로)
  // 화살표와 반짝임은 아직 고르지 않았을 때만 (고른 뒤에는 갈 곳이 눈에 띄게)
  const inviting = selectedPieceId === null ? clickablePieceIds : []
  const picked = state.pieces.find((p) => p.id === selectedPieceId)
  const ghost = picked && {
    player: state.players[picked.owner],
    count: picked.status === 'home' ? 1 : getGroupAt(state, picked.pos).length,
  }

  return (
    // role="group": 화면 읽기 프로그램이 윷판을 "그림 한 장"이 아니라 "누를 수 있는 것들이 든 묶음"으로 읽게 한다.
    // (role="img"이면 안쪽의 말, 갈 곳 버튼을 읽지 못한다)
    <svg className="board" viewBox={`0 0 ${BOARD_W} ${BOARD_H}`} role="group" aria-label="윷판">
      {/* 판: 위에서 내려다본 평평한 윷판 픽셀 그림 (public/game/yut-board.png) */}
      <image
        href={asset('game/yut-board.png')}
        x={BOARD_ART.x}
        y={BOARD_ART.y}
        width={BOARD_ART.size}
        height={BOARD_ART.size}
        className="pixel-image-svg board-art"
      />

      {/* 발밑 빛 고리: 고를 수 있는 말은 은은하게 깜빡이고, 고른 말은 켜진 채로 있다. 다른 말을 가리지 않게 말보다 먼저 그린다 */}
      <defs>
        {/* 빛 색은 누구 말이든 같은 밝은 금빛 (aura.js의 GLOW) */}
        <radialGradient id="aura-glow">
          <stop offset="0.38" stopColor={GLOW} stopOpacity="0.15" />
          <stop offset="0.7" stopColor={GLOW} stopOpacity="1" />
          <stop offset="0.98" stopColor={GLOW} stopOpacity="0" />
        </radialGradient>
      </defs>
      {BACK_TO_FRONT.map((pos) => {
        const leader = getGroupAt(state, pos)[0]
        if (!leader) return null
        const selected = selectedPieceId === leader.id
        if (!selected && !inviting.includes(leader.id)) return null
        return (
          <g key={`aura-${pos}`} transform={placeAt(POINTS[pos])}>
            <ellipse className={selected ? 'aura on' : 'aura'} cy={8} rx={58} ry={26} fill="url(#aura-glow)" />
          </g>
        )
      })}

      {/* 화살표를 눌러도 그 말이 골라진다. 말보다 먼저(뒤에) 놓아서, 뒤 칸의 내 말을 누르는 것을 가로채지 않는다 */}
      {BACK_TO_FRONT.map((pos) => {
        const leader = getGroupAt(state, pos)[0]
        if (!leader || !inviting.includes(leader.id)) return null
        return <rect key={`arrow-hit-${pos}`} className="arrow-hit" x={POINTS[pos].x - 30} y={POINTS[pos].y + HIT.top - 52} width={60} height={52} onClick={() => onPieceClick?.(leader.id)} />
      })}

      {/* 말 (같은 칸의 내 말들은 하나로 그리고 개수를 적는다) */}
      {BACK_TO_FRONT.map((pos) => {
        const group = getGroupAt(state, pos)
        if (group.length === 0) return null
        const leader = group[0]
        const owner = state.players[leader.owner]
        const clickable = clickablePieceIds.includes(leader.id)
        return (
          <g
            key={`piece-${pos}`}
            className={`piece${clickable ? ' clickable' : ''}`}
            transform={placeAt(POINTS[pos])}
            role={clickable ? 'button' : undefined}
            tabIndex={clickable ? 0 : undefined}
            aria-label={`${owner.name}의 말 ${group.length}개, ${pos === 0 ? '출발점' : `${pos}번 칸`}${clickable ? ', 누르면 고르기' : ''}`}
            onClick={() => clickable && onPieceClick?.(leader.id)}
            onKeyDown={clickable ? onEnter(() => onPieceClick?.(leader.id)) : undefined}
          >
            {effect?.kind === 'stack' && effect.at === pos ? (
              // 업은 칸: 한 번 폴짝 뛰며 합쳐진다
              <g key={effect.seq} className="fx-jump">
                <BoardPiece player={owner} count={group.length} />
              </g>
            ) : (
              <BoardPiece player={owner} count={group.length} />
            )}
            {/* 누르는 영역은 보이는 말 전체. 바로 뒤 칸의 말은 덮지 않을 만큼만 (그림 자체는 누름을 받지 않는다) */}
            {clickable && <rect {...hitBox(hitRadius)} />}
          </g>
        )
      })}

      {/* 움직일 수 있는 말마다 머리 위에 화살표: 같은 캐릭터가 여럿이어도 내 말을 바로 찾게 (사용자 요청 2026-12-26)
          말에 가려지지 않게 말 다음에 그리고, 누름은 받지 않는다 (App.css) */}
      {BACK_TO_FRONT.map((pos) => {
        const leader = getGroupAt(state, pos)[0]
        if (!leader || !inviting.includes(leader.id)) return null
        return <PieceArrow key={`arrow-${pos}`} p={POINTS[pos]} player={state.players[leader.owner]} />
      })}

      {/* 완주 대기 표시 (말에 가려지지 않게 말 다음에 그린다)
          PC: 도착점 칸 바로 아래, 판 테두리 위에 작게 / 휴대폰: 출발점 왼쪽 위, 판 안쪽 */}
      {waitingHere && (waitingBelow ? (
        <text x={POINTS[0].x} y={696} textAnchor="middle" className="waiting-label small">완주 대기 중</text>
      ) : (
        <text x={626} y={606} textAnchor="end" className="waiting-label">완주 대기 중</text>
      ))}

      {/* 움직이는 중인 말: 자리가 바뀌면 다음 칸으로 미끄러진다 (App.css) */}
      {moving && <MovingPiece p={moving.at === 'exit' ? exit : POINTS[moving.at]} at={moving.at} count={moving.count} player={state.players[moving.owner]} />}

      {/* 잡기·업기·완주 연출 */}
      {effect && <Effect effect={effect} state={state} exit={exit} />}

      {/* 갈 수 있는 곳 (말 위에 그려서, 상대 말을 잡는 자리도 보이게 한다) */}
      {targets.filter((t) => !t.finishes).map((t) => {
        const p = POINTS[t.to]
        return (
          <g
            key={t.key}
            className="target"
            transform={placeAt(p)}
            role="button"
            tabIndex={0}
            aria-label={t.label}
            onClick={() => onTargetClick?.(t.key)}
            onKeyDown={onEnter(() => onTargetClick?.(t.key))}
          >
            {/* 키보드로 고를 때만 보이는 고리 (App.css) */}
            <circle r={40} className="target-ring" />
            {/* 이 칸에 서게 될 모습 (반투명) */}
            {ghost && (
              <g className="ghost">
                <BoardPiece player={ghost.player} count={ghost.count} />
              </g>
            )}
            {t.stacks && <text y={p.y < 100 ? 60 : -38} className="target-text stack-text">업기</text>}
            {/* 누르는 영역은 칸 자리가 아니라 반투명한 말 전체 (보이는 말을 누르면 된다. 사용자 피드백 2026-12-18) */}
            <rect {...hitBox(hitRadius)} />
          </g>
        )
      })}
    </svg>
  )
}

// 한 칸씩 움직이는 말: 자리와 크기가 함께 부드럽게 바뀐다 (App.css)
// 칸에 닿을 때마다 안쪽 그림이 한 번 폴짝 뛴다 (at이 바뀌면 새로 그려져 뛰는 움직임이 다시 시작된다)
function MovingPiece({ p, at, count, player }) {
  return (
    <g className="moving-piece" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
      <g key={String(at)} className="hop">
        <BoardPiece player={player} count={count} />
      </g>
    </g>
  )
}

// 윷판 위의 말 하나: 색 받침대(public/lobby/ped-*.png, 둘레 여백 12칸 빼고 40×17칸) 위에 선 캐릭터. 칸 가운데가 (0, 0)
// 받침대 색으로 누구 말인지 구분한다. count: 업은 말 개수 (2개부터 오른쪽 위에 "×2" 동그란 배지)
function BoardPiece({ player, count }) {
  const character = CHARACTERS.includes(player.character) ? player.character : 'rabbit'
  return (
    <g className="board-piece">
      <svg x={-38} y={-10} width="76" height="32" viewBox="12 12 40 17">
        <image href={asset(`lobby/ped-${pedestalOf(player.color)}.png`)} width="64" height="41" className="pixel-image-svg" />
      </svg>
      <CharacterArtSvg character={character} wear={player.wear} x={-38} y={-70} size={76} />
      {count > 1 && (
        // 크림색 동글 배지 + 갈색 테두리 (예전 검은 네모 "2"가 안 어울린다는 피드백 2026-12-18)
        <g className="piece-count">
          <rect x="14" y="-74" width="44" height="30" rx="15" className="badge-shadow" />
          <rect x="14" y="-78" width="44" height="30" rx="15" />
          <text x="36" y="-55">
            <tspan className="times">×</tspan>
            {count}
          </text>
        </g>
      )}
    </g>
  )
}

// 둘레로 흩어지는 조각들의 방향 (윷판 좌표 px). 늘 같은 모양으로 흩어지게 정해 둔다
const BURST = Array.from({ length: 10 }, (_, k) => {
  const angle = (Math.PI * 2 * k) / 10 + 0.3
  const dist = k % 2 ? 62 : 84
  return { dx: Math.round(Math.cos(angle) * dist), dy: Math.round(Math.sin(angle) * dist) - 20 }
})
// 완주 꽃가루 색 (단청 색)
const CONFETTI = ['#47765b', '#b94d40', '#f5c66b', '#fff1d6', '#3d6fb3']

// 잡기: 눈가루가 터지고 잡힌 말이 튕겨 날아간다 / 업기: 개수 배지가 커졌다 돌아온다 / 완주: 단청 색 꽃가루
function Effect({ effect, state, exit }) {
  const p = effect.at === 'exit' ? exit : POINTS[effect.at]
  return (
    <g key={effect.seq} className="fx" transform={placeAt(p)} aria-hidden="true">
      {effect.kind === 'catch' && (
        <>
          {effect.victims.map((owner, i) => (
            <g key={owner} className="fx-fly" style={{ '--fly-x': `${i % 2 ? -150 : 150}px` }}>
              <BoardPiece player={state.players[owner]} count={1} />
            </g>
          ))}
          {BURST.map((b, k) => (
            <rect key={k} className="fx-snow" x={-8} y={-28} width={16} height={16} style={{ '--dx': `${b.dx}px`, '--dy': `${b.dy}px` }} />
          ))}
        </>
      )}
      {effect.kind === 'stack' && (
        // 맨 윗줄에서는 판 밖으로 나가지 않게 말 아래에
        <text y={p.y < 150 ? 74 : -96} className="fx-badge">
          {`×${effect.count}`}
        </text>
      )}
      {effect.kind === 'finish' &&
        BURST.concat(BURST.map((b) => ({ dx: Math.round(b.dx * 1.5), dy: Math.round(b.dy * 1.5) }))).map((b, k) => (
          <rect
            key={k}
            className="fx-confetti"
            x={-9}
            y={-9}
            width={k % 3 ? 16 : 22}
            height={k % 3 ? 16 : 10}
            fill={CONFETTI[k % CONFETTI.length]}
            style={{ '--dx': `${b.dx}px`, '--dy': `${b.dy}px` }}
          />
        ))}
    </g>
  )
}
