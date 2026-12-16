// 설정(효과음·배경음 크기)을 브라우저에 저장하고 불러온다. 다음에 들어와도 그대로다.
// 크기는 0~100 (설정 창의 슬라이더 값 그대로)

const KEY = 'yut-settings'
export const DEFAULT_SETTINGS = { effects: 80, music: 50 }

// 0~100 사이의 정수로 맞춘다. 숫자가 아니면 기본값
const level = (value, fallback) => {
  const n = Number(value)
  return Number.isFinite(n) ? Math.round(Math.min(100, Math.max(0, n))) : fallback
}

// storage: 저장소 (검사에서는 가짜를 넣는다). 저장된 것이 없거나 망가졌으면 기본값
export function loadSettings(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? 'null') ?? {}
    return {
      effects: level(saved.effects, DEFAULT_SETTINGS.effects),
      music: level(saved.music, DEFAULT_SETTINGS.music),
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings, storage = globalThis.localStorage) {
  try {
    storage?.setItem(KEY, JSON.stringify({ effects: level(settings.effects, DEFAULT_SETTINGS.effects), music: level(settings.music, DEFAULT_SETTINGS.music) }))
  } catch {
    // 저장할 수 없는 브라우저(사생활 보호 모드 등): 이번 접속 동안만 적용된다
  }
}

// 설정을 소리에 적용한다 (sound: sound.js의 소리)
export function applySettings(settings, sound) {
  sound.setEffectsVolume(settings.effects / 100)
  sound.setMusicVolume(settings.music / 100)
}
