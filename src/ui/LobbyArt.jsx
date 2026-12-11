// 로비의 픽셀 그림(public/lobby/*.png)을 까는 부품
// 그림마다 둘레에 여백이 있다 (그릴 때 크기로 24px = 그림에서 12칸): 눈 덮개와 그림자가 상자 밖으로 삐져나오는 자리
// 그림 한 칸은 화면에서 2px로 보인다 (그릴 때 크기 기준)
import { asset } from './assets.js'

const PAD = 24

// 테두리 판 (버튼, 현판): 그림 한 장을 상자(+둘레 여백)에 맞춰 늘린다
// (조각으로 나눠 늘리면 브라우저가 이음매에 가는 세로줄을 그려서 통째로 늘린다. 상자는 그린 크기와 거의 같다)
export function PixelFrame({ name }) {
  return <span className="pixel-frame" aria-hidden="true" style={{ inset: -PAD, backgroundImage: `url(${asset(`lobby/${name}.png`)})` }} />
}

// 작은 그림 한 장 (아이콘, 등불, 받침대, 매듭 술): drawn(그릴 때 내용 크기 [가로, 세로])을 width에 맞춰 늘린다
export function PixelImage({ name, drawn: [w, h], width, className = '' }) {
  const k = width / w
  return (
    <span className={`pixel-image ${className}`} aria-hidden="true" style={{ width, height: Math.round(h * k) }}>
      <img src={asset(`lobby/${name}.png`)} alt="" style={{ left: -PAD * k, top: -PAD * k, width: (w + PAD * 2) * k, height: (h + PAD * 2) * k }} />
    </span>
  )
}
