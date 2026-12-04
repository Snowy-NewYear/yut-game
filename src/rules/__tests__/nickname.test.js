// 닉네임 규칙(nickname.js) 검사: 앞뒤 공백을 빼고 1~8글자만. 길면 자르지 않고 null(거절)
import { test, expect } from 'vitest'
import { NICK_MAX, validNickname } from '../nickname.js'

test('최대 글자 수는 8이다', () => {
  expect(NICK_MAX).toBe(8)
})

test('앞뒤 공백을 뺀 이름을 돌려준다', () => {
  expect(validNickname('  연진  ')).toBe('연진')
})

test('7글자, 8글자는 그대로, 9글자는 거절한다 (자르지 않는다)', () => {
  expect(validNickname('여덟글자이름임')).toBe('여덟글자이름임')
  expect(validNickname('가나다라마바사아')).toBe('가나다라마바사아')
  expect(validNickname('가나다라마바사아자')).toBe(null)
})

test('이모지도 한 글자로 센다 (데이터베이스 char_length와 같게)', () => {
  expect(validNickname('🐰'.repeat(8))).toBe('🐰'.repeat(8))
  expect(validNickname('🐰'.repeat(9))).toBe(null)
})

test('빈 이름, 공백뿐인 이름, 글자가 아닌 값은 거절한다', () => {
  expect(validNickname('')).toBe(null)
  expect(validNickname('   ')).toBe(null)
  expect(validNickname(null)).toBe(null)
  expect(validNickname(undefined)).toBe(null)
  expect(validNickname(42)).toBe(null)
})
