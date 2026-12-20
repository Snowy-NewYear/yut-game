// 윷판 가운데에 잠깐 뜨는 알림 (누르기를 막지 않고 저절로 사라진다)
// - "내 차례예요!": 차례가 나에게 넘어왔을 때
// - 윷 결과 (도·개·걸·윷·모·빽도·낙): 누가 던졌든 윷가락이 멈추면
// - 규칙 안내 ("상대 말을 잡았습니다! 한 번 더 던지세요" 등)
// (수정 요청 2026-12-20: 오른쪽 조작부 나무판 위에 뜨던 결과와 안내를 판 가운데로, '내 차례예요!'와 같은 모양으로)
// 여러 개가 한꺼번에 생기면 차례대로 하나씩 보여 준다.
import { useEffect, useRef, useState } from 'react'
import { shouldAnnounce } from './turnToast.js'

// 알림마다 보여 주는 시간 (밀리초)
const SHOW_MS = { turn: 1300, result: 1000, ruleTip: 1800 }

// current, phase, auto, mySeat: 차례 알림에 쓴다
// result: { key, label } 마지막 윷 결과 (key가 바뀌면 새로 던진 것)
// message: { key, text } 규칙 안내 (key가 바뀌고 글이 있으면 보여 준다)
export default function TurnToast({ current, phase, auto, mySeat, result, message }) {
  const [queue, setQueue] = useState([]) // 보여 줄 알림들 { id, kind, text }
  const idRef = useRef(0)
  const push = (kind, text) => setQueue((q) => [...q, { id: ++idRef.current, kind, text }])

  // 윷 결과: 처음 화면을 열 때 이미 있던 결과는 보여 주지 않는다
  const lastResult = useRef(result?.key)
  useEffect(() => {
    if (!result || result.key === lastResult.current) return
    lastResult.current = result.key
    if (result.label) push('result', result.label)
  }, [result?.key, result?.label])

  // 규칙 안내
  const lastMessage = useRef(message?.key)
  useEffect(() => {
    if (!message || message.key === lastMessage.current) return
    lastMessage.current = message.key
    if (message.text) push('ruleTip', message.text) // 'message'·'notice'는 다른 CSS와 이름이 겹쳐 배경·글씨색이 바뀌어서 ruleTip으로
  }, [message?.key, message?.text])

  // 내 차례
  const prev = useRef(null)
  useEffect(() => {
    if (shouldAnnounce(prev.current, { current, phase, auto }, mySeat)) push('turn', '내 차례예요!')
    prev.current = current
  }, [current, phase, auto, mySeat])

  // 게임이 끝나면 남은 알림을 지운다
  useEffect(() => {
    if (phase === 'over') setQueue([])
  }, [phase])

  // 맨 앞 알림을 정해진 시간만큼 보여 주고 다음으로
  const now = queue[0]
  useEffect(() => {
    if (!now) return
    const id = setTimeout(() => setQueue((q) => q.slice(1)), SHOW_MS[now.kind])
    return () => clearTimeout(id)
  }, [now?.id])

  return (
    <div className="turn-toast-box" role="status">
      {now && (
        <span key={now.id} className={`turn-toast ${now.kind}`}>
          {now.text}
        </span>
      )}
    </div>
  )
}
