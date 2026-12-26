// 말 하나를 작은 그림으로 보여 주는 부품 (출발 대기, 플레이어 표시, 결과 화면에서 사용)
// 색 받침대 위에 선 캐릭터: 받침대 색으로 누구 말인지 구분한다
// - color: 플레이어 색, character: 캐릭터 이름(없으면 토끼), wear: 맵에서 입은 옷, size: 화면 크기(px)
import CharacterStand from './CharacterStand.jsx'

export default function PieceIcon({ color, character, wear, size = 30 }) {
  return <CharacterStand character={character} wear={wear} color={color} size={size} className="piece-icon" />
}
