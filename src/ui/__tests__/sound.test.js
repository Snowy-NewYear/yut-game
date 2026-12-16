// 효과음(sound.js) 자동 검사: 진짜 소리 대신 가짜 소리 장치로 확인한다
import { test, expect, vi } from 'vitest'
import { createSound, knockTimes } from '../sound.js'

function fakeAudio(state = 'running') {
  const started = []
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() })
  const node = () => ({
    connect: vi.fn((to) => to), gain: param(), frequency: param(), Q: param(),
    start: vi.fn((t) => started.push(t)), stop: vi.fn(),
  })
  const ctx = {
    state, currentTime: 5, sampleRate: 44100, destination: {},
    createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node,
    createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }),
    resume: vi.fn(async () => { ctx.state = 'running' }),
  }
  return { ctx, started, Ctor: vi.fn(function () { return ctx }) }
}

test('화면을 누르기 전에는 소리 장치를 만들지 않고 소리도 내지 않는다', () => {
  const { Ctor, started } = fakeAudio()
  const sound = createSound(() => Ctor)
  sound.knock()
  sound.step()
  expect(Ctor).not.toHaveBeenCalled()
  expect(started).toEqual([])
})

test('한 번 누른 뒤에는 윷 소리와 이동음이 난다', () => {
  const { Ctor, started } = fakeAudio()
  const sound = createSound(() => Ctor)
  sound.unlock()
  sound.unlock()
  expect(Ctor).toHaveBeenCalledTimes(1)
  sound.knock()
  expect(started.length).toBeGreaterThan(0)
  const n = started.length
  sound.step(0.2)
  expect(started.slice(n).every((t) => t >= 5.2)).toBe(true)
})

test('멈춰 있던 소리 장치는 누를 때 다시 켜고, 켜지기 전에는 소리를 쌓아 두지 않는다', async () => {
  const { ctx, Ctor, started } = fakeAudio('suspended')
  const sound = createSound(() => Ctor)
  sound.unlock()
  expect(ctx.resume).toHaveBeenCalled()
  ctx.state = 'suspended'
  sound.knock()
  expect(started).toEqual([])
})

test('소리를 낼 수 없는 기기에서도 오류가 나지 않는다', () => {
  for (const get of [() => undefined, () => function () { throw new Error('막힘') }]) {
    const sound = createSound(get)
    expect(() => { sound.unlock(); sound.knock(); sound.step() }).not.toThrow()
  }
})

test('소리를 내다 오류가 나도 게임은 멈추지 않는다', () => {
  const { ctx, Ctor } = fakeAudio()
  const sound = createSound(() => Ctor)
  sound.unlock()
  ctx.createGain = () => { throw new Error('고장') }
  expect(() => { sound.knock(); sound.step() }).not.toThrow()
})

test('윷 소리는 가락마다 떨어지는 때에 한 번씩 난다', () => {
  const plans = [0, 1, 2, 3].map((i) => ({ motion: { impact: 0.4 }, span: 1 - i * 0.1 }))
  const times = knockTimes(plans, 1400, (p) => p.motion.impact * p.span)
  expect(times).toHaveLength(4)
  expect(Math.round(times[0])).toBe(560)
  expect(times[3]).toBeLessThan(times[0])
})

// ---------- 소리 크기와 배경음 ----------
function fakeMusic() {
  return { loop: false, volume: 1, paused: true, play: vi.fn(function () { this.paused = false; return Promise.resolve() }), pause: vi.fn(function () { this.paused = true }) }
}

test('효과음 크기는 모든 효과음이 지나가는 크기 조절 장치에 적용된다', () => {
  const { ctx, Ctor } = fakeAudio()
  const gains = []
  const make = ctx.createGain
  ctx.createGain = () => { const g = make(); gains.push(g); return g }
  const sound = createSound(() => Ctor)
  sound.setEffectsVolume(0.3)
  sound.unlock()
  sound.knock()
  const master = gains.filter((g) => g.connect.mock.calls.some(([to]) => to === ctx.destination))
  expect(master).toHaveLength(1) // 효과음 크기 조절 장치는 하나만 스피커에 이어진다
  expect(master[0].gain.value).toBe(0.3)
  sound.setEffectsVolume(2)
  expect(master[0].gain.value).toBe(1)
})

test('배경음은 처음 누를 때 되풀이로 틀고, 크기를 0으로 하면 멈춘다', () => {
  const { Ctor } = fakeAudio()
  const music = fakeMusic()
  const sound = createSound(() => Ctor, () => music)
  sound.setMusicVolume(0.5)
  expect(music.play).not.toHaveBeenCalled()
  sound.unlock()
  expect(music.loop).toBe(true)
  expect(music.paused).toBe(false)
  sound.setMusicVolume(0)
  expect(music.paused).toBe(true)
  sound.setMusicVolume(0.7)
  expect(music.paused).toBe(false)
})

test('배경음 크기는 소리 장치의 크기 조절로 바꾼다 (아이폰은 오디오 요소 크기를 못 바꾼다)', () => {
  const { ctx, Ctor } = fakeAudio()
  ctx.createMediaElementSource = vi.fn(() => ({ connect: vi.fn() }))
  const gains = []
  const make = ctx.createGain
  ctx.createGain = () => { const g = make(); gains.push(g); return g }
  const music = fakeMusic()
  const sound = createSound(() => Ctor, () => music)
  sound.unlock()
  sound.setMusicVolume(0.25)
  expect(ctx.createMediaElementSource).toHaveBeenCalledWith(music)
  expect(gains.at(-1).gain.value).toBe(0.25)
  expect(music.volume).toBe(1)
})

test('화면이 가려지면 배경음을 멈추고 다시 보이면 이어서 튼다', () => {
  const { Ctor } = fakeAudio()
  const music = fakeMusic()
  const sound = createSound(() => Ctor, () => music)
  sound.unlock()
  sound.setHidden(true)
  expect(music.paused).toBe(true)
  sound.setHidden(false)
  expect(music.paused).toBe(false)
})

test('배경음을 틀 수 없어도 오류가 나지 않는다', () => {
  const { Ctor } = fakeAudio()
  const sound = createSound(() => Ctor, () => { throw new Error('파일 없음') })
  expect(() => { sound.unlock(); sound.setMusicVolume(1) }).not.toThrow()
})
