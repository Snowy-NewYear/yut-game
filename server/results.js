// 한 판이 끝났을 때 누가 승이고 누가 패인지 정한다 (소켓·데이터베이스는 모른다)
//
// seats: 자리 목록 (순서 = 플레이어 번호). 자리마다
//   { kind: 'human' | 'bot', userId: 로그인한 계정 id 또는 null(손님/컴퓨터), status: 'playing' | 'away' | 'left' | 'bot' }
// winner: 우승한 자리 번호, 우승자 없이 끝났으면 null
//
// 규칙
// - 사람이 1명이라도 있는 판은 센다 (사람 1명 + 컴퓨터 판도 센다). 손님도 사람 수에 들어간다
// - 우승한 자리의 사람은 승, 나머지 사람은 모두 패 (2등도 패, 컴퓨터가 이기면 사람은 모두 패)
// - "게임 나가기"로 나간 사람(status 'left')은 그 자리가 컴퓨터로 이어져 이겨도 패
// - 우승자 없이 끝났으면(사람이 모두 나가거나 끊겨서 끝남) "게임 나가기"로 나간 사람만 패로 센다.
//   컴퓨터랑 혼자 하다가 지는 판을 나가기로 지울 수 없게 하려는 것. 끊긴 사람(away)은 기록하지 않는다
// - 잠깐 끊겼던 사람(away)은 우승자가 있으면 원래대로 센다
// - 로그인하지 않은 손님(userId 없음)은 기록하지 않는다
// 돌려주는 값: [{ userId, won }]
export function matchResults({ seats, winner }) {
  const noWinner = winner === null || winner === undefined
  const results = []
  seats.forEach((seat, index) => {
    if (seat.kind !== 'human' || !seat.userId) return
    if (noWinner && seat.status !== 'left') return // 우승자 없는 판: 나간 사람만 센다
    results.push({ userId: seat.userId, won: index === winner && seat.status !== 'left' })
  })
  return results
}
