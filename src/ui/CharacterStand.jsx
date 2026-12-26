// 색 받침대 위에 선 캐릭터 (대기실 자리, 윷판 말, 출발 대기, 플레이어 표시, 결과 화면)
// 받침대 색으로 누구 것인지 구분한다 (같은 캐릭터를 여러 명이 골라도 된다)
// - character: 캐릭터 이름, wear: 맵에서 입은 옷(없으면 기본 동물), color: 플레이어 색(빨강·파랑·초록·노랑 중 하나), size: 화면 크기(px, 정사각형)
import { PLAYER_COLORS } from '../rules/game.js'
import { CHARACTERS } from './characters.js'
import CharacterArt from './CharacterArt.jsx'
import { PixelImage } from './LobbyArt.jsx'

const PEDESTALS = ['red', 'blue', 'green', 'yellow'] // PLAYER_COLORS와 같은 순서

export const pedestalOf = (color) => PEDESTALS[Math.max(0, PLAYER_COLORS.indexOf(color))]

export default function CharacterStand({ character, wear, color, size = 30, className = '' }) {
  const name = CHARACTERS.includes(character) ? character : 'rabbit'
  return (
    <span className={`character-stand ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <PixelImage name={`ped-${pedestalOf(color)}`} drawn={[80, 34]} width={Math.round(size * 0.92)} className="character-stand-ped" />
      <CharacterArt character={name} wear={wear} size={Math.round(size * 0.8)} />
    </span>
  )
}
