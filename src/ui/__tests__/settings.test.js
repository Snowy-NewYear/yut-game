// 설정(효과음·배경음 크기) 저장·불러오기 자동 검사
import { test, expect, vi } from 'vitest'
import { loadSettings, saveSettings, applySettings, DEFAULT_SETTINGS } from '../settings.js'

const fakeStorage = (start = {}) => {
  const data = { ...start }
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v }, data }
}

test('저장된 것이 없으면 기본값', () => {
  expect(loadSettings(fakeStorage())).toEqual(DEFAULT_SETTINGS)
})

test('저장한 크기를 다음에 그대로 불러온다', () => {
  const storage = fakeStorage()
  saveSettings({ effects: 30, music: 0 }, storage)
  expect(loadSettings(storage)).toEqual({ effects: 30, music: 0 })
})

test('망가진 값은 기본값, 범위를 넘으면 0~100으로 맞춘다', () => {
  expect(loadSettings(fakeStorage({ 'yut-settings': '{망가짐' }))).toEqual(DEFAULT_SETTINGS)
  expect(loadSettings(fakeStorage({ 'yut-settings': '{"effects":150,"music":-3}' }))).toEqual({ effects: 100, music: 0 })
  expect(loadSettings(fakeStorage({ 'yut-settings': '{"effects":"큼"}' }))).toEqual(DEFAULT_SETTINGS)
})

test('저장할 수 없는 브라우저에서도 오류가 나지 않는다', () => {
  const broken = { getItem: () => { throw new Error('막힘') }, setItem: () => { throw new Error('막힘') } }
  expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS)
  expect(() => saveSettings({ effects: 1, music: 1 }, broken)).not.toThrow()
})

test('설정을 소리에 0~1 크기로 적용한다', () => {
  const sound = { setEffectsVolume: vi.fn(), setMusicVolume: vi.fn() }
  applySettings({ effects: 40, music: 100 }, sound)
  expect(sound.setEffectsVolume).toHaveBeenCalledWith(0.4)
  expect(sound.setMusicVolume).toHaveBeenCalledWith(1)
})
