// 캐릭터 그림 한 장. 맵에서 꾸민 모습이 있으면 그것을, 없으면 기본 동물을 같은 자리·같은 크기로 그린다
// (모자나 날개는 상자 밖으로 조금 나온다)
// - character: 캐릭터 이름, wear: 입은 옷(net/look.js), size: 원래 32칸 그림의 화면 크기(px)
import { COLUMNS, ROWS, useLook } from '../net/look.js'
import { characterImage } from './characters.js'

export default function CharacterArt({ character, wear, size, className = '' }) {
  const look = useLook(character, wear)
  if (!look) return <img src={characterImage(character)} className={`character-art ${className}`} width={size} height={size} alt="" />
  const k = size / 32
  return (
    <span className={`character-art ${className}`} style={{ width: size, height: size }}>
      <span
        className="character-look"
        style={{
          left: -look.ox * k,
          top: -look.oy * k,
          width: look.cw * k,
          height: look.ch * k,
          backgroundImage: `url(${look.img})`,
          backgroundSize: `${look.cw * COLUMNS * k}px ${look.ch * ROWS * k}px`,
        }}
      />
    </span>
  )
}

// 윷판(SVG) 안에 그릴 때. (x, y)와 size는 원래 32칸 그림의 자리와 크기
export function CharacterArtSvg({ character, wear, x, y, size }) {
  const look = useLook(character, wear)
  if (!look) return <image href={characterImage(character)} x={x} y={y} width={size} height={size} className="pixel-image-svg" />
  const k = size / 32
  return (
    <svg x={x - look.ox * k} y={y - look.oy * k} width={look.cw * k} height={look.ch * k} viewBox={`0 0 ${look.cw} ${look.ch}`}>
      <image href={look.img} width={look.cw * COLUMNS} height={look.ch * ROWS} className="pixel-image-svg" />
    </svg>
  )
}
