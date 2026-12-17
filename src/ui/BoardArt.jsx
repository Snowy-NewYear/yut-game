// 윷판 그림 (매끈한 선으로 그린 그림. 화면이 커져도 깨지지 않는다)
// 짙은 팥색 나무 테두리 + 네 모서리 금색 문양, 분홍빛 한지 바탕에 옅은 구름 무늬,
// 가는 길 선, 상아색 칸, 모서리는 녹색·가운데는 붉은색 매화 칸. 그림 크기는 700×700 (아래 25는 바닥 그림자)
// 늘 같은 그림이므로 한 번만 만들어 두고 계속 쓴다 (Board.jsx)
import { POINTS, CORNER_POINTS, CENTER_POINT } from './boardLayout.js'

const S = 700 // 판 한 변
const FRAME = 16 // 나무 테두리 두께
const LIP = 6 // 테두리 안쪽 분홍 띠
const R = 21 // 보통 칸 반지름
const BIG = 27 // 모서리·가운데 칸 반지름

// 옅은 구름 무늬 자리 (칸과 선을 피해서)
const CLOUDS = [
  [250, 140, 1],
  [455, 140, -1],
  [165, 318, 1],
  [535, 330, -1],
  [250, 545, 1],
  [450, 545, -1],
]

// 구름 하나: 동글동글한 머리 + 안쪽 소용돌이 + 옆으로 흐르는 꼬리 선
function Cloud({ x, y, flip }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip} 1)`} className="ba-cloud">
      <path d="M-28 6 C-30 -4 -20 -10 -12 -6 C-10 -18 8 -22 14 -10 C22 -16 34 -10 30 0 C38 0 40 8 34 10" />
      <path d="M-4 0 C-4 -7 6 -7 6 -1 C6 3 1 3 1 0" />
      <path d="M12 -2 C12 -7 20 -7 20 -2" />
      <path d="M-58 14 H30 M-40 21 H52 M-70 7 H-34" />
    </g>
  )
}

// 매화: 꽃잎 다섯 장 + 꽃술
function Plum({ r }) {
  const petal = r * 0.4
  return (
    <g className="ba-plum">
      {[0, 1, 2, 3, 4].map((k) => {
        const a = (Math.PI * 2 * k) / 5 - Math.PI / 2
        return <circle key={k} cx={Math.cos(a) * r * 0.4} cy={Math.sin(a) * r * 0.4} r={petal} />
      })}
      <circle r={r * 0.16} className="ba-plum-heart" />
      {[0, 1, 2, 3, 4].map((k) => {
        const a = (Math.PI * 2 * k) / 5 - Math.PI / 2 + Math.PI / 5
        return <circle key={k} cx={Math.cos(a) * r * 0.26} cy={Math.sin(a) * r * 0.26} r={r * 0.05} className="ba-plum-dot" />
      })}
    </g>
  )
}

// 모서리 금색 문양 (ㄱ자 번개무늬). 왼쪽 위 기준으로 그리고 돌려서 네 모서리에 놓는다
function Fret({ x, y, rot }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} className="ba-fret">
      <path d="M0 34 V0 H34 M7 34 V7 H34 M14 26 V14 H26 V20 H20" />
    </g>
  )
}

function Cell({ x, y, kind }) {
  const r = kind === 'plain' ? R : BIG
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cy={3} r={r + 1} className="ba-cell-shadow" />
      <circle r={r} className={`ba-cell ba-cell-${kind}`} />
      <circle r={r - 4} className="ba-cell-shine" />
      {kind !== 'plain' && <Plum r={r} />}
    </g>
  )
}

const lo = POINTS[10]
const hi = POINTS[0]

export const BOARD_ART = (
  <g className="board-art">
    <defs>
      <linearGradient id="ba-wood" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8a3d3d" />
        <stop offset="1" stopColor="#5c2427" />
      </linearGradient>
      <radialGradient id="ba-paper" cx="0.5" cy="0.45" r="0.75">
        <stop offset="0" stopColor="#fbe9dc" />
        <stop offset="1" stopColor="#f1d2c2" />
      </radialGradient>
      <radialGradient id="ba-ivory" cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#fffcf4" />
        <stop offset="1" stopColor="#f4e2c2" />
      </radialGradient>
      <radialGradient id="ba-green" cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#a6c09c" />
        <stop offset="1" stopColor="#6f8e6a" />
      </radialGradient>
      <radialGradient id="ba-red" cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#d8604a" />
        <stop offset="1" stopColor="#a5362b" />
      </radialGradient>
    </defs>

    {/* 바닥 그림자 */}
    <rect x={8} y={14} width={S - 4} height={S + 6} rx={12} className="ba-ground" />
    {/* 나무 테두리와 나뭇결 */}
    <rect width={S} height={S} rx={8} fill="url(#ba-wood)" />
    <path className="ba-grain" d="M40 7 H300 M380 10 H660 M60 692 H330 M420 689 H640 M7 60 V320 M10 400 V640 M693 50 V290 M690 380 V650" />
    <rect x={2} y={2} width={S - 4} height={S - 4} rx={7} className="ba-frame-edge" />
    {/* 테두리 안쪽 분홍 띠, 한지 바탕 */}
    <rect x={FRAME} y={FRAME} width={S - 2 * FRAME} height={S - 2 * FRAME} className="ba-lip" />
    <rect x={FRAME + LIP} y={FRAME + LIP} width={S - 2 * (FRAME + LIP)} height={S - 2 * (FRAME + LIP)} fill="url(#ba-paper)" className="ba-paper" />
    {CLOUDS.map(([x, y, flip], i) => (
      <Cloud key={i} x={x} y={y} flip={flip} />
    ))}
    {/* 모서리 금색 문양 */}
    <Fret x={4} y={4} rot={0} />
    <Fret x={S - 4} y={4} rot={90} />
    <Fret x={S - 4} y={S - 4} rot={180} />
    <Fret x={4} y={S - 4} rot={270} />

    {/* 길: 네 변과 두 대각선 */}
    <path
      className="ba-line"
      d={`M${lo.x} ${lo.y} H${hi.x} V${hi.y} H${lo.x} Z M${lo.x} ${lo.y} L${hi.x} ${hi.y} M${hi.x} ${lo.y} L${lo.x} ${hi.y}`}
    />
    {/* 출발 화살표: 출발점(0번)과 1번 칸 사이, 가는 방향(위)을 가리킨다 */}
    <path className="ba-arrow" d={`M${hi.x} ${(POINTS[0].y + POINTS[1].y) / 2 - 9} l9 12 h-18 Z`} />

    {/* 칸 */}
    {Object.entries(POINTS).map(([pos, p]) => {
      const n = Number(pos)
      const kind = CORNER_POINTS.includes(n) ? 'green' : n === CENTER_POINT ? 'red' : 'plain'
      return <Cell key={pos} x={p.x} y={p.y} kind={kind} />
    })}
  </g>
)
