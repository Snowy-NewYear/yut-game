// 말이 다 움직인 뒤 보여 줄 짧은 연출 고르기 (화면 연출일 뿐, 규칙과는 상관없다)
// move: 이동 기록(state.lastMove), state: 이동이 끝난 뒤의 게임 상태
// 돌려주는 값: null 또는 { seq, kind, at, ... }
//  - 'catch': at 칸에서 상대 말을 잡았다. victims: 잡힌 말들의 주인 번호 목록 (주인마다 하나)
//  - 'stack': at 칸에서 내 말끼리 업었다. count: 업은 뒤 모두 몇 개인지
//  - 'finish': 완주했다 (at은 'exit')
import { getGroupAt } from '../rules/game.js'

export function moveEffect(move, state) {
  if (!move) return null
  if (move.finishes) return { seq: move.seq, kind: 'finish', at: 'exit', owner: move.owner }
  const at = move.path.length > 0 ? move.path[move.path.length - 1] : move.from
  if (move.caught?.length > 0) {
    const victims = [...new Set(move.caught.map((id) => state.pieces[id].owner))]
    return { seq: move.seq, kind: 'catch', at, victims, count: move.caught.length }
  }
  const count = getGroupAt(state, at).length
  if (count > move.pieceIds.length) return { seq: move.seq, kind: 'stack', at, count }
  return null
}
