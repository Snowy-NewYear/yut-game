// 배경 위로 내리는 픽셀 눈송이
// (배경 그림 자체는 public/lobby/village.png 한 장이다: VillageBackdrop.jsx)
import { seeded } from './pixelArt.js'

// 내리는 눈송이 목록: [{ left(화면 가로 %), size(px), duration(초), delay(초), drift(px), opacity }]
export function snowflakes(count, seed = 3) {
  const rand = seeded(seed)
  return Array.from({ length: count }, () => ({
    left: rand() * 100,
    size: 2 + Math.floor(rand() * 3) * 2, // 2, 4, 6px (작을수록 멀리 있는 눈)
    duration: 8 + rand() * 10,
    delay: -rand() * 18, // 처음부터 화면 곳곳에 눈이 있도록 미리 내리고 있던 것처럼 시작
    drift: (rand() - 0.5) * 60,
    opacity: 0.5 + rand() * 0.5,
  }))
}
