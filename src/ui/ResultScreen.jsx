// 결과 화면: 우승자를 보여 준다 (사람이 모두 나가 끝난 게임이면 winner가 null)
// pieces: 그 게임의 말 개수 (3 또는 4). 서버가 결과와 함께 알려 준다
import NoticeScreen from './NoticeScreen.jsx'
import PieceIcon from './PieceIcon.jsx'

export default function ResultScreen({ winner, pieces = 4, onBack }) {
  const actions = [['로비로', onBack]]
  if (!winner) return <NoticeScreen text="게임이 끝났습니다" actions={actions} />
  return (
    <NoticeScreen text={`${winner.name} 우승!`} sub={`말 ${pieces}개를 가장 먼저 모두 완주시켰습니다`} actions={actions}>
      {/* 우승자의 말: 받침대 위 캐릭터 */}
      <PieceIcon color={winner.color} character={winner.character} size={90} />
    </NoticeScreen>
  )
}
