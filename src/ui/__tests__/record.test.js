// 대기실 승률 글자(record.js) 검사
import { test, expect } from 'vitest'
import { pickMine, recordLabel, winRateLabel } from '../record.js'

test('아직 모르거나 컴퓨터 자리면 빈 글자', () => {
  expect(recordLabel(undefined)).toBe('')
  expect(recordLabel(null)).toBe('')
})

test('손님', () => {
  expect(recordLabel({ guest: true })).toBe('손님')
})

test('기록이 아직 없으면 첫 게임', () => {
  expect(recordLabel({ wins: 0, losses: 0 })).toBe('첫 게임')
})

test('기록이 있으면 짧게 승·패 수만', () => {
  expect(recordLabel({ wins: 8, losses: 5 })).toBe('8승 5패')
  expect(recordLabel({ wins: 0, losses: 3 })).toBe('0승 3패')
})

test('로비 이름표의 승률 글자', () => {
  expect(winRateLabel(null)).toBe('')
  expect(winRateLabel({ guest: true })).toBe('손님')
  expect(winRateLabel({ wins: 0, losses: 0 })).toBe('첫 게임')
  expect(winRateLabel({ wins: 8, losses: 5 })).toBe('승률 62% · 8승 5패')
})

test('승률 표에서 내 줄만 골라 승·패로 바꾼다', () => {
  expect(pickMine([{ wins: 3, plays: 3, me: false }, { wins: 7, plays: 11, me: true }])).toEqual({ wins: 7, losses: 4 })
  expect(pickMine([])).toEqual({ wins: 0, losses: 0 })
  expect(pickMine(null)).toEqual({ wins: 0, losses: 0 })
})
