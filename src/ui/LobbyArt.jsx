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

// 대기실 판 (public/room/*.png, 보내 주신 대기실 그림에서 잘라 만든 픽셀 그림): 상자에 꽉 차게 깐다. 그림 한 칸 = 화면 2px
// slice [위, 오른쪽, 아래, 왼쪽](그림 칸): 그만큼의 가장자리(장식·글자 없는 곳)는 늘리지 않고 가운데만 늘린다. 없으면 통째로 늘린다
// folder: 그림 폴더 (대기실 room, 게임 화면 game). thin: 가장자리 두께 배율 (작은 화면에서 테두리를 얇게)
export function RoomFrame({ name, slice, folder = 'room', thin = 1 }) {
  const url = `url(${asset(`${folder}/${name}.png`)})`
  if (!slice) return <span className="room-frame" aria-hidden="true" style={{ backgroundImage: url, backgroundSize: '100% 100%' }} />
  const widths = slice.map((n) => `${n * 2 * thin}px`).join(' ')
  return (
    <span
      className="room-frame"
      aria-hidden="true"
      style={{ borderStyle: 'solid', borderWidth: widths, borderImageSource: url, borderImageSlice: `${slice.join(' ')} fill`, borderImageWidth: widths }}
    />
  )
}
