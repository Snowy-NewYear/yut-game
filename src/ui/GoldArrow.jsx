// "이 말을 움직일 수 있어요"를 알려 주는 금색 픽셀 화살표 (사용자 결정 2026-12-26)
// 윷판 위 내 말의 머리 위(아래를 가리킴)와 대기 말 줄 왼쪽(오른쪽을 가리킴)에 같은 그림을 쓴다
import { useHatTop } from '../net/look.js'

// 아래를 가리키는 그림. o: 금색, w: 밝은 면, d: 그늘. 테두리는 아래에서 저절로 두른다
const DOWN = [
  '...wooo...',
  '...wood...',
  '...wood...',
  '...wood...',
  '...wood...',
  'wwwwoodddd',
  '.wooooood.',
  '..wooood..',
  '...oood...',
  '....od....',
]
const FILL = { o: '#ffc93c', w: '#fff3b8', d: '#f0952e' }
const LINE = '#5a2a1c'
export const ARROW_CELLS = DOWN.length // 가로세로 모두 10칸 (테두리까지 12칸)

// 점마다 [x, y, 색]. 그림 둘레의 빈칸에는 테두리 점을 놓는다
const filled = (x, y) => (DOWN[y]?.[x] ?? '.') !== '.'
const DOTS = []
for (let y = -1; y <= ARROW_CELLS; y++) {
  for (let x = -1; x <= ARROW_CELLS; x++) {
    if (filled(x, y)) DOTS.push([x, y, FILL[DOWN[y][x]]])
    else if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) DOTS.push([x, y, LINE])
  }
}

// turned: true면 가로세로를 바꿔서 오른쪽을 가리킨다 (밝은 면은 위쪽이 된다)
export default function GoldArrow({ turned = false, ...box }) {
  return (
    <svg {...box} viewBox={`-1 -1 ${ARROW_CELLS + 2} ${ARROW_CELLS + 2}`} aria-hidden="true" shapeRendering="crispEdges">
      {DOTS.map(([x, y, fill]) => (
        <rect key={`${x} ${y}`} x={turned ? y : x} y={turned ? x : y} width="1.05" height="1.05" fill={fill} />
      ))}
    </svg>
  )
}

const SIZE = 43.2 // 윷판 좌표 크기 (한 칸 3.6)
const TIP = -66 // 보통 때 화살표 끝의 높이: 머리 바로 위 (칸 가운데가 0)
const MAX_LIFT = 20 // 높은 모자일 때 더 올리는 한계 (더 올리면 뒤 칸의 말을 가린다)

// 화살표 끝의 높이. hatTop: 모자 꼭대기가 32칸 그림의 몇째 줄인지(모르면 null), pointY: 말이 선 칸의 y
// 맨 윗줄에서는 화면 밖으로 잘리므로 올리지 않는다 (모자에 조금 겹친다)
export function arrowTip(hatTop, pointY) {
  if (hatTop === null || pointY < 100) return TIP
  return Math.max(TIP - MAX_LIFT, Math.min(TIP, -70 + (hatTop * 76) / 32))
}

// 윷판 위 말 하나의 화살표. p: 말이 선 칸의 자리, player: 말 주인 (모자 높이를 알려고)
export function PieceArrow({ p, player }) {
  const tip = arrowTip(useHatTop(player.character, player.wear), p.y)
  return (
    <g transform={`translate(${p.x} ${p.y + tip})`}>
      <g className="piece-arrow">
        <GoldArrow x={-SIZE / 2} y={-SIZE * (11 / 12)} width={SIZE} height={SIZE} />
      </g>
    </g>
  )
}
