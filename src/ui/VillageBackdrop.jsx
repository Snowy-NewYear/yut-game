// 모든 화면 뒤에 깔리는 배경: 눈 내리는 밤의 한옥 마을
// - 마을 그림은 픽셀 그림 한 장(public/lobby/village.png)을 화면에 꽉 차게 늘린다
// - 그 위로 픽셀 눈송이가 천천히 내린다 (움직임 줄이기를 켠 사람에게는 눈이 내리지 않는다)
import { snowflakes } from './villageArt.js'
import { asset } from './assets.js'

const FLAKES = snowflakes(70)

export default function VillageBackdrop() {
  return (
    <div className="village" aria-hidden="true">
      <div className="village-scene" style={{ backgroundImage: `url(${asset('lobby/village.png')})` }} />
      {/* 게임 중에만 보이는 배경 (App.css에서 게임 화면이 있을 때 켠다) */}
      <div className="village-scene game-scene" style={{ backgroundImage: `url(${asset('game/bg.png')})` }} />
      <div className="snowfall">
        {FLAKES.map((f, i) => (
          <span
            key={i}
            className="flake"
            style={{
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              '--drift': `${f.drift}px`,
            }}
          />
        ))}
      </div>
    </div>
  )
}
