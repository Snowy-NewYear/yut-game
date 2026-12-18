// 대기실에서 이름 옆에 보여 줄 승률 글자
// record: 서버가 보낸 승률 정보
//   - 손님: { guest: true } → '손님'
//   - 로그인: { wins, losses } → 기록이 없으면 '첫 게임', 있으면 '8승 5패'
//   - 모름(컴퓨터 자리 등): null → ''
export function recordLabel(record) {
  if (!record) return ''
  if (record.guest) return '손님'
  const total = record.wins + record.losses
  if (total === 0) return '첫 게임'
  return `${record.wins}승 ${record.losses}패`
}

// 로비 이름표 아래에 보여 줄 내 승률 글자 (사용자 피드백 2026-12-18: "로비 캐릭터 정보에 승률 추가")
//   - 모름(로그인 기능 꺼짐·읽는 중·실패): null → ''
//   - 손님: { guest: true } → '손님'
//   - 로그인: 기록이 없으면 '첫 게임', 있으면 '승률 62% · 8승 5패'
export function winRateLabel(record) {
  if (!record) return ''
  if (record.guest) return '손님'
  const total = record.wins + record.losses
  if (total === 0) return '첫 게임'
  return `승률 ${Math.round((record.wins / total) * 100)}% · ${record.wins}승 ${record.losses}패`
}

// 승률 표(sv_winrate)의 줄들 중 내 줄(me) → { wins, losses }. 내 줄이 없으면(아직 안 해 봄) 0승 0패
export function pickMine(rows) {
  const me = (rows ?? []).find((r) => r.me)
  return me ? { wins: me.wins, losses: me.plays - me.wins } : { wins: 0, losses: 0 }
}
