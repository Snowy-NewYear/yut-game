// 설정 버튼: 톱니바퀴 버튼 (실제 화면에서 38×38px)
// 판은 나가기 버튼과 같은 남색 + 금색 테두리 (윷놀이 위쪽 버튼 통일, 수정 요청 2026-12-21)
// box: 자리 (left, top, width, height). 로비·대기실처럼 통째로 줄여 그리는 화면에서는 줄인 뒤 38px가 되는 크기를 받는다

// 다른 마을 게임과 같은 톱니바퀴: 11×11 도트
const GEAR = '....ooo.... .oo.ooo.oo. .ooooooooo. ..ooooooo.. oooo...oooo oooo...oooo oooo...oooo ..ooooooo.. .ooooooooo. .oo.ooo.oo. ....ooo....'.split(' ')

import { RoomFrame } from './LobbyArt.jsx'

export default function SettingsButton({ box, onClick }) {
  const icon = Math.round(box.width * 0.58)
  return (
    <button type="button" className="settings-button" style={box} aria-label="설정" title="설정" onClick={onClick}>
      <RoomFrame name="exit" />
      <svg viewBox="0 0 11 11" width={icon} height={icon} aria-hidden="true" shapeRendering="crispEdges">
        {GEAR.flatMap((row, y) => [...row].map((c, x) => (c === 'o' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null)))}
      </svg>
    </button>
  )
}
