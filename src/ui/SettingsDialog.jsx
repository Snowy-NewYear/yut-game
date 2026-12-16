// 설정 창: 효과음·배경음 크기(슬라이더) → 로비로 나가기 · 마을로 돌아가기 → 닫기
// 크기를 바꾸면 바로 소리에 적용하고 브라우저에 저장한다 (다음에 들어와도 그대로)
// onLobby: 대기실·게임에서만 (로비로 나가기), onVillage: 맵(눈꽃마을) 안에서 열었을 때만 (마을로 돌아가기)
import { useEffect, useRef, useState } from 'react'
import { RoomFrame } from './LobbyArt.jsx'
import { applySettings, loadSettings, saveSettings } from './settings.js'
import { sound } from './sound.js'

export default function SettingsDialog({ onClose, onLobby, onVillage }) {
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
        {(onLobby || onVillage) && (
          <div className="settings-actions">
            {onLobby && (
              <button type="button" className="settings-action" onClick={onLobby}>
                <RoomFrame name="exit" />
                <span className="room-text">로비로 나가기</span>
              </button>
            )}
            {onVillage && (
              <button type="button" className="settings-action" onClick={onVillage}>
                <RoomFrame name="exit" />
                <span className="room-text">마을로 돌아가기</span>
              </button>
            )}
          </div>
        )}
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
