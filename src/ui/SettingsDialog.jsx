// 설정 창: 효과음·배경음 크기(슬라이더) → 닫기
// 크기를 바꾸면 바로 소리에 적용하고 브라우저에 저장한다 (다음에 들어와도 그대로)
// 나가기 버튼은 설정 창 밖으로 꺼냈다 (사용자 결정 2026-12-19): 로비·대기실·게임 모두 오른쪽 위 [나가기] (문구 통일·자리 옮김 2026-12-20)
import { useEffect, useRef, useState } from 'react'
import { RoomFrame } from './LobbyArt.jsx'
import { applySettings, loadSettings, saveSettings } from './settings.js'
import { sound } from './sound.js'

export default function SettingsDialog({ onClose }) {
  const [settings, setSettings] = useState(loadSettings)
  const closeRef = useRef(null)
  useEffect(() => closeRef.current?.focus(), [])
  const change = (key, value) => {
    const next = { ...settings, [key]: Number(value) }
    setSettings(next)
    saveSettings(next)
    applySettings(next, sound)
  }
  return (
    <div className="dialog-back" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="settings-dialog" role="dialog" aria-modal="true" aria-label="설정">
        <RoomFrame name="panel" />
        <h2>설정</h2>
        <VolumeRow label="효과음" value={settings.effects} onChange={(v) => change('effects', v)} />
        <VolumeRow label="배경음" value={settings.music} onChange={(v) => change('music', v)} />
        <button type="button" ref={closeRef} className="settings-close" onClick={onClose}>
          <RoomFrame name="throw" />
          <span className="room-text">닫기</span>
        </button>
      </div>
    </div>
  )
}

// 소리 크기 한 줄: [이름] [슬라이더] [숫자]
function VolumeRow({ label, value, onChange }) {
  return (
    <label className="settings-row">
      <span className="settings-label">{label}</span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={value}
        aria-label={`${label} 크기`}
        style={{ '--fill': `${value}%` }}
        onChange={(e) => onChange(e.target.value)}
      />
      <span className="settings-value">{value}</span>
    </label>
  )
}
