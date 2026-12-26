// 결과 화면: 우승자를 보여 준다 (사람이 모두 나가 끝난 게임이면 winner가 null)
// - 우승 캐릭터가 받침대 위에 크게 서고, 머리에 픽셀 왕관을 쓴다
// - 양옆에서 픽셀 폭죽이 번갈아 터지고 반짝이가 깜빡인다 (움직임 줄이기를 켠 사람에게는 멈춘 그림)
// pieces: 그 게임의 말 개수 (3 또는 4). 서버가 결과와 함께 알려 준다
import { useEffect, useState } from 'react'
import { measureHeadTop, useLook } from '../net/look.js'
import NoticeScreen from './NoticeScreen.jsx'
import CharacterStand from './CharacterStand.jsx'
import { Fit, Plank, PlankButton } from './Plank.jsx'
import { CHARACTERS } from './characters.js'
import { asset } from './assets.js'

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

// 폭죽 그림 2장 (public/result/): 보내 준 그림의 폭죽을 한 칸씩 그대로 옮겨 그린 픽셀 그림
// 자리는 보내 준 그림과 똑같이 맞춘다: 왕관 꼭대기 가운데에서 얼마나 떨어졌는지(dx, dy)와 너비(w)를
// 그 그림 속 캐릭터 높이(258)를 기준으로 적어 두고, 화면의 캐릭터 크기에 맞춰 늘리거나 줄인다
const REF_H = 258
const FIREWORKS = [
  { src: 'result/firework-gold.png', dx: -302, dy: 121, w: 144, delay: 0 },
  { src: 'result/firework-coral.png', dx: 305, dy: 137, w: 116, delay: 0.9 },
]

// 반짝이 (작은 십자 별): 캐릭터 머리 양옆
const SPARK = ['..W..', '..W..', 'WWWWW', '..W..', '..W..']
const SPARKS = [
  { dx: -109, dy: 48, w: 22, delay: 0 },
  { dx: -143, dy: 171, w: 17, delay: 0.6 },
  { dx: 139, dy: 163, w: 20, delay: 1.1 },
  { dx: 112, dy: 190, w: 13, delay: 0.3 },
]

// 맵에서 꾸민 모습이면 모자까지 포함한 머리 꼭대기 (왕관을 모자 위에 얹는다). 기본 동물이면 null
function useHatTop(character, wear) {
  const look = useLook(character, wear)
  const [measured, setMeasured] = useState(null) // { look, top }
  useEffect(() => {
    if (!look) return
    let live = true
    measureHeadTop(look).then((top) => live && setMeasured({ look, top }), () => {}) // 못 재면 기본 자리에 둔다
    return () => {
      live = false
    }
  }, [look])
  return look && measured?.look === look ? measured.top : null
}

export default function ResultScreen({ winner, pieces = 4, onBack }) {
  const hatTop = useHatTop(winner?.character, winner?.wear)
  const actions = [['나가기', onBack]] // 나가기 = 로비로
  if (!winner) return <NoticeScreen text="게임이 끝났습니다" actions={actions} />
  const character = CHARACTERS.includes(winner.character) ? winner.character : 'rabbit'
  return (
    <Fit>
      {({ L, R, T, B }) => {
        // 위에서부터: 캐릭터(아래 일부가 팻말에 걸침) → 우승 팻말 → 나가기 버튼(로비로)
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
        const crownTop = -0.02 * size + ((hatTop ?? HEAD_TOP[character]) + 1) * u - crownH
        // 폭죽·반짝이 자리의 기준점(왕관 꼭대기 가운데)과 크기 비율
        const heroX = (L + R) / 2
        const heroY = top + crownTop
        const k = (size - crownTop) / REF_H
        return (
          <>
            {/* 뒤에서 터지는 폭죽과 반짝이 (자리는 왕관 꼭대기 가운데 기준) */}
            <div className="win-sky" aria-hidden="true">
              {FIREWORKS.map((f, i) => (
                <img
                  key={i}
                  src={asset(f.src)}
                  alt=""
                  className="win-firework"
                  style={{ left: heroX + f.dx * k, top: heroY + f.dy * k, width: f.w * k, animationDelay: `${f.delay}s` }}
                />
              ))}
              {SPARKS.map((sp, i) => (
                <Pixels
                  key={i}
                  rows={SPARK}
                  colors={{ W: '#ffe36e' }}
                  className="win-spark"
                  style={{ left: heroX + sp.dx * k, top: heroY + sp.dy * k, width: sp.w * k, height: sp.w * k, animationDelay: `${sp.delay}s` }}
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
              <CharacterStand character={character} wear={winner.wear} color={winner.color} size={size} />
              <Pixels rows={CROWN} colors={CROWN_COLORS} className="win-crown" style={{ left: crownLeft, top: crownTop, width: crownW, height: crownH }} />
            </div>

            <PlankButton box={{ left: Math.floor((L + R - bw) / 2), top: plankTop + plankH + 12, width: bw, height: buttonH }} tone="red" label="나가기" onClick={onBack} />
          </>
        )
      }}
    </Fit>
  )
}
