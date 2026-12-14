// 로비의 픽셀 그림(public/lobby/*.png)을 까는 부품
// 그림마다 둘레에 여백이 있다 (그릴 때 크기로 24px = 그림에서 12칸): 눈 덮개와 그림자가 상자 밖으로 삐져나오는 자리
// 그림 한 칸은 화면에서 2px로 보인다 (그릴 때 크기 기준)
import { useLayoutEffect, useRef, useState } from 'react'
import { asset } from './assets.js'
import { FRAMES, frameSvg, glyphSvg } from './frames.js'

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

// 대기실과 게임 화면의 판. 상자에 꽉 차게 깐다
// 버튼과 판(frames.js에 있는 이름)은 상자 크기를 재서 딱 맞게 새로 그린다. unit = 도트 하나의 크기
// 간판과 자리 카드는 픽셀 그림(public/room/*.png)이다. slice [위, 오른쪽, 아래, 왼쪽](그림 칸): 그만큼의 가장자리는 늘리지 않는다
export function RoomFrame({ name, slice, unit = 2 }) {
  if (FRAMES.includes(name)) return <DrawnFrame name={name} unit={unit} />
  const url = `url(${asset(`room/${name}.png`)})`
  if (!slice) return <span className="room-frame" aria-hidden="true" style={{ backgroundImage: url, backgroundSize: '100% 100%' }} />
  const widths = slice.map((n) => `${n * 2}px`).join(' ')
  return (
    <span
      className="room-frame"
      aria-hidden="true"
      style={{ borderStyle: 'solid', borderWidth: widths, borderImageSource: url, borderImageSlice: `${slice.join(' ')} fill`, borderImageWidth: widths }}
    />
  )
}

function DrawnFrame({ name, unit }) {
  const ref = useRef(null)
  const [size, setSize] = useState(null)
  // 그리기 직전에 한 번 재고, 크기가 바뀌면 다시 잰다
  useLayoutEffect(() => {
    const el = ref.current
    const measure = () => setSize((old) => (old?.w === el.offsetWidth && old?.h === el.offsetHeight ? old : { w: el.offsetWidth, h: el.offsetHeight }))
    measure()
    const watcher = new ResizeObserver(measure)
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [])
  const svg = size && size.w > 0 && size.h > 0 ? frameSvg(name, size.w, size.h, unit) : ''
  return <span ref={ref} className="room-frame" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
}

// 작은 도트 그림 하나 (예: 빼기 버튼의 x). k = 도트 하나의 크기
export function Glyph({ name, k }) {
  return <span className="glyph" aria-hidden="true" dangerouslySetInnerHTML={{ __html: glyphSvg(name, k) }} />
}
