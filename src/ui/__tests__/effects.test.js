// 이동 뒤 연출 고르기(effects.js) 자동 검사
import { test, expect } from 'vitest'
import { moveEffect } from '../effects.js'
import { createGame } from '../../rules/game.js'

const place = (s, id, pos, status = 'board') => ({
  ...s,
  pieces: s.pieces.map((p) => (p.id === id ? { ...p, status, pos } : p)),
})

test('이동 기록이 없으면 연출 없음', () => {
  expect(moveEffect(null, createGame(['가', '나']))).toBe(null)
})

test('완주하면 완주 연출', () => {
  const fx = moveEffect({ seq: 3, owner: 0, pieceIds: [0], from: 19, path: [0], finishes: true, caught: [] }, createGame(['가', '나']))
  expect(fx).toEqual({ seq: 3, kind: 'finish', at: 'exit', owner: 0 })
})

test('잡으면 잡은 칸과 잡힌 사람', () => {
  let s = createGame(['가', '나'])
  s = place(s, 0, 3)
  const fx = moveEffect({ seq: 1, owner: 0, pieceIds: [0], from: 1, path: [2, 3], finishes: false, caught: [4] }, s)
  expect(fx).toMatchObject({ kind: 'catch', at: 3, victims: [1], count: 1 })
})

test('업으면 업은 칸과 모두 몇 개인지', () => {
  let s = createGame(['가', '나'])
  s = place(place(s, 0, 3), 1, 3)
  const fx = moveEffect({ seq: 2, owner: 0, pieceIds: [0], from: 1, path: [2, 3], finishes: false, caught: [] }, s)
  expect(fx).toMatchObject({ kind: 'stack', at: 3, count: 2 })
})

test('그냥 옮기기만 하면 연출 없음', () => {
  let s = createGame(['가', '나'])
  s = place(s, 0, 3)
  expect(moveEffect({ seq: 2, owner: 0, pieceIds: [0], from: 1, path: [2, 3], finishes: false, caught: [] }, s)).toBe(null)
})
