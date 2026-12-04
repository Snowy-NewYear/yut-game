// 닉네임 규칙 (서버와 화면이 함께 쓴다)
// - 앞뒤 공백을 뺀 뒤 1~8글자만 쓸 수 있다.
// - 9글자 이상은 잘라서 받지 않고 거절한다 (null). 화면이 다시 정하게 한다.
// - 글자 수는 데이터베이스(char_length)와 똑같이 센다: 이모지 하나도 한 글자.

export const NICK_MAX = 8

// 쓸 수 있는 이름이면 공백을 뺀 이름, 아니면 null
export function validNickname(name) {
  if (typeof name !== 'string') return null
  const text = name.trim()
  const length = [...text].length // 이모지처럼 두 칸짜리 글자도 한 글자로 센다
  return length >= 1 && length <= NICK_MAX ? text : null
}
