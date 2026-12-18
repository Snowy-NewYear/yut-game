// 게임 방법(tutorial.js) 자동 검사
import { test, expect } from 'vitest'
import { TUTORIAL_PAGES, tutorialSeen, markTutorialSeen, turnPage } from '../tutorial.js'

const memory = () => {
  const data = {}
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v) }
}

test('쪽마다 제목, 그림, 설명 세 줄', () => {
  expect(TUTORIAL_PAGES.length).toBe(5)
  for (const page of TUTORIAL_PAGES) {
    expect(page.title).toBeTruthy()
    expect(page.pic).toBeTruthy()
    expect(page.lines).toHaveLength(3)
  }
})

test('처음에는 안 본 것, 본 뒤에는 본 것으로 기억한다', () => {
  const st = memory()
  expect(tutorialSeen(st)).toBe(false)
  markTutorialSeen(st)
  expect(tutorialSeen(st)).toBe(true)
})

test('저장소를 못 쓰면 본 것으로 친다 (매번 저절로 뜨지 않게)', () => {
  expect(tutorialSeen({ getItem: () => { throw new Error('막힘') } })).toBe(true)
  markTutorialSeen({ setItem: () => { throw new Error('막힘') } })
})

test('쪽 넘기기는 처음과 끝을 넘지 않는다', () => {
  expect(turnPage(0, -1)).toBe(0)
  expect(turnPage(0, 1)).toBe(1)
  expect(turnPage(TUTORIAL_PAGES.length - 1, 1)).toBe(TUTORIAL_PAGES.length - 1)
})
