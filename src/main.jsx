// React 시작점: index.html의 #root 자리에 배경과 App 화면을 그린다.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import VillageBackdrop from './ui/VillageBackdrop.jsx'
import Stage from './ui/Stage.jsx'
import { installFullscreen } from './ui/fullscreen.js'
import { installSoundUnlock, sound } from './ui/sound.js'
import { applySettings, loadSettings } from './ui/settings.js'
import { isInVillage, askOrientation, pauseVillageMusic } from './net/village.js'
import './fonts/fonts.css'
import './App.css'

if (isInVillage()) {
  // 맵(눈꽃마을) 안의 창은 전체화면·화면 방향을 스스로 못 바꾼다. 맵에게 가로로 바꿔 달라고 부탁한다
  askOrientation('landscape')
  pauseVillageMusic() // 윷놀이 배경음이 따로 있으니 마을 음악은 쉬게 한다
} else {
  installFullscreen() // 휴대폰에서 처음 누를 때 전체화면으로
}
applySettings(loadSettings(), sound) // 지난번에 정한 효과음·배경음 크기
installSoundUnlock() // 화면을 한 번 누르면 효과음과 배경음이 켜지게

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* 무대: 휴대폰을 세로로 들어도 무조건 가로로 보여 준다 */}
    <Stage>
      {/* 모든 화면 뒤의 배경: 눈 내리는 한옥 마을 */}
      <VillageBackdrop />
      <App />
    </Stage>
  </StrictMode>,
)
