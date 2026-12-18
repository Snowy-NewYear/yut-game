// 결과 화면: 우승자를 보여 준다 (사람이 모두 나가 끝난 게임이면 winner가 null)
// - 우승 캐릭터가 받침대 위에 크게 서고, 머리에 픽셀 왕관을 쓴다
// - 뒤에서 픽셀 폭죽이 번갈아 터지고 반짝이가 깜빡인다 (움직임 줄이기를 켠 사람에게는 멈춘 그림)
// pieces: 그 게임의 말 개수 (3 또는 4). 서버가 결과와 함께 알려 준다
import NoticeScreen from './NoticeScreen.jsx'
import CharacterStand from './CharacterStand.jsx'
import { Fit, Plank, PlankButton } from './Plank.jsx'
import { CHARACTERS } from './characters.js'

// 왕관 그림 (한 글자 = 한 칸). G 금색, W 밝은 금색, D 진한 금색, R 빨간 보석
const CROWN = [
  'G....G....G',
  'GG..GWG..GG',
  'GGGGGGGGGGG',
  'GWGGGRGGGWG',
  'GGGGGGGGGGG',
  'DDDDDDDDDDD',
]
const CROWN_COLORS = { G: '#ffc928', W: '#fff3a8', D: '#c9861c', R: '#d8322a' }

// 캐릭터 그림(32칸)에서 왕관을 얹을 머리 윗줄. 귀·뿔 사이 머리 위에 앉도록 동물마다 맞췄다
const HEAD_TOP = { chicken: 3, cow: 5, dog: 7, dragon: 5, horse: 4, monkey: 7, mouse: 5, pig: 5, rabbit: 6, sheep: 3, snake: 6, tiger: 6 }

// 픽셀 그림 하나를 SVG 네모 칸들로 그린다
function Pixels({ rows, colors, className, style }) {
  const cells = []
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (colors[c]) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={colors[c]} />)
    }),
  )
  return (
    <svg className={className} style={style} viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {cells}
    </svg>
  )
}

// 폭죽 한 송이 (25×25칸): 가운데에서 10갈래 불꽃이 뻗어 나가다가 끝이 살짝 아래로 처진다
// C 안쪽(진한 색) → A 가운데 → B 끝(밝은 색), D 둘레에 흩어진 작은 불똥
const BURST = (() => {
  const n = 25
  const c = 12
  const grid = Array.from({ length: n }, () => Array(n).fill('.'))
  const put = (x, y, ch) => {
    if (x >= 0 && y >= 0 && x < n && y < n) grid[y][x] = ch
  }
  for (let i = 0; i < 10; i++) {
    const angle = ((i * 36 + 10) * Math.PI) / 180
    const far = i % 2 === 0 ? 10.5 : 8.5 // 긴 갈래와 짧은 갈래를 번갈아
    for (let t = 4.2; t <= far; t += 0.2) {
      const x = Math.round(c + Math.cos(angle) * t)
      const y = Math.round(c + Math.sin(angle) * t + 0.03 * t * t) // 끝으로 갈수록 아래로 처짐
      put(x, y, t > far - 1.6 ? 'B' : t < 5.6 ? 'C' : 'A')
    }
  }
  put(c, c, 'B') // 가운데 불씨
  // 둘레의 불똥: 갈래 사이 바깥쪽에 하나씩
  for (let i = 0; i < 10; i++) {
    const angle = ((i * 36 + 28) * Math.PI) / 180
    const r = i % 3 === 0 ? 11.5 : 9.5
    if (i % 2 === 1) put(Math.round(c + Math.cos(angle) * r), Math.round(c + Math.sin(angle) * r + 2), 'D')
  }
  return grid.map((r) => r.join(''))
})()

const FIREWORKS = [
  // 자리(화면 너비·높이에 대한 %), 크기(px), 색(가운데·끝·안쪽·불똥), 늦게 시작(초)
  { x: 27, y: 22, size: 115, color: ['#ffc83d', '#fff09a', '#f08a1c', '#ffd9a0'], delay: 0 },
  { x: 74, y: 22, size: 145, color: ['#ff7f6e', '#ffc2b5', '#e0483a', '#ffb3a6'], delay: 0.8 },
  { x: 11, y: 42, size: 110, color: ['#6fdcb4', '#d6fff0', '#2fa883', '#c4f5e2'], delay: 1.5 },
  { x: 89, y: 40, size: 160, color: ['#b98cff', '#eee0ff', '#7d54d6', '#e0ccff'], delay: 2.1 },
  { x: 60, y: 9, size: 95, color: ['#ffc83d', '#ffffff', '#f08a1c', '#fff3c4'], delay: 2.7 },
  { x: 40, y: 8, size: 90, color: ['#ff7f6e', '#ffffff', '#e0483a', '#ffd6cc'], delay: 1.2 },
]

// 반짝이 (작은 십자 별)
const SPARK = ['..W..', '..W..', 'WWWWW', '..W..', '..W..']
const SPARKS = [
  { x: 37, y: 14, size: 22, delay: 0 },
  { x: 64, y: 26, size: 18, delay: 0.6 },
  { x: 33, y: 33, size: 16, delay: 1.2 },
  { x: 68, y: 12, size: 14, delay: 0.3 },
]

export default function ResultScreen({ winner, pieces = 4, onBack }) {
  const actions = [['로비로', onBack]]
  if (!winner) return <NoticeScreen text="게임이 끝났습니다" actions={actions} />
  const character = CHARACTERS.includes(winner.character) ? winner.character : 'rabbit'
  return (
    <Fit>
      {({ L, R, T, B }) => {
        // 위에서부터: 캐릭터(아래 일부가 팻말에 걸침) → 우승 팻말 → 로비로 버튼
        const w = Math.min(540, R - L)
        const plankH = 150
        const buttonH = 60
        const overlap = 0.2 // 캐릭터 크기 중 팻말에 걸치는 비율
        const room = B - T - plankH - 12 - buttonH - 16
        const size = Math.max(90, Math.min(200, Math.floor(room / (1 - overlap))))
        const total = size * (1 - overlap) + plankH + 12 + buttonH
        const top = Math.floor((T + B - total) / 2)
        const left = Math.floor((L + R - w) / 2)
        const plankTop = Math.floor(top + size * (1 - overlap))
        const bw = Math.min(300, w)
        // 왕관 자리: 캐릭터 그림은 받침대 상자 안에서 왼쪽 10%, 위 -2%, 크기 80%로 그려진다
        const u = (size * 0.8) / 32 // 캐릭터 그림 한 칸의 크기
        const crownW = 11 * u * 1.1
        const crownH = 6 * u * 1.1
        const crownLeft = size / 2 - crownW / 2
        const crownTop = -0.02 * size + (HEAD_TOP[character] + 1) * u - crownH
        return (
          <>
            {/* 뒤에서 터지는 폭죽과 반짝이 */}
            <div className="win-sky" aria-hidden="true">
              {FIREWORKS.map((f, i) => (
                <Pixels
                  key={i}
                  rows={BURST}
                  colors={{ A: f.color[0], B: f.color[1], C: f.color[2], D: f.color[3] }}
                  className="win-firework"
                  style={{ left: `${f.x}%`, top: `${f.y}%`, width: f.size, height: f.size, animationDelay: `${f.delay}s` }}
                />
              ))}
              {SPARKS.map((s, i) => (
                <Pixels
                  key={i}
                  rows={SPARK}
                  colors={{ W: '#ffe36e' }}
                  className="win-spark"
                  style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s` }}
                />
              ))}
            </div>

            <Plank box={{ left, top: plankTop, width: w, height: plankH }} tone="hanji" seed={8} className="notice win-plank" role="status">
              <h1>
                {winner.name} <em>우승!</em>
              </h1>
              <p>말 {pieces}개를 가장 먼저 완주했어요!</p>
            </Plank>

            {/* 우승 캐릭터 + 왕관 (팻말 위에 걸쳐 선다) */}
            <div className="win-hero" style={{ left: Math.floor((L + R - size) / 2), top, width: size, height: size }}>
              <CharacterStand character={character} color={winner.color} size={size} />
              <Pixels rows={CROWN} colors={CROWN_COLORS} className="win-crown" style={{ left: crownLeft, top: crownTop, width: crownW, height: crownH }} />
            </div>

            <PlankButton box={{ left: Math.floor((L + R - bw) / 2), top: plankTop + plankH + 12, width: bw, height: buttonH }} tone="red" label="로비로" onClick={onBack} />
          </>
        )
      }}
    </Fit>
  )
}
