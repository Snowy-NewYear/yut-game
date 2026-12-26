// 게임 방법 창 (튜토리얼): 위에 '게임 방법' 이름표, 쪽마다 '① 제목' · 작은 그림 · 설명 세 줄, 아래에 [이전] [다음]
// (수정 요청 2026-12-20: 쪽수 '1/5'와 쪽 점은 뺐다. 다른 마을 게임과 같은 짜임)
// 마지막 쪽의 [다음] 자리는 [시작하기](창 닫기). 오른쪽 위 ✕, 창 밖을 누르거나 Esc로도 닫는다
// 쪽 내용은 tutorial.js
import { useEffect, useRef, useState } from 'react'
import { RoomFrame } from './LobbyArt.jsx'
import PieceIcon from './PieceIcon.jsx'
import YutSticks from './YutSticks.jsx'
import { asset } from './assets.js'
import { TUTORIAL_PAGES, turnPage } from './tutorial.js'
import { PLAYER_COLORS } from '../rules/game.js'

// 그림 속 말: 빨강 = 나, 파랑 = 상대
const ME = PLAYER_COLORS[0]
const YOU = PLAYER_COLORS[1]
// 쪽 번호 글자 (① ② ③ …)
const NUMBERS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧']
// 첫 쪽 윷가락 모양 (로비 장식과 같은 "개")
const STICKS = { faces: [true, false, true, true], out: [false, false, false, false] }

export default function TutorialDialog({ character, wear, onClose }) {
  const [page, setPage] = useState(0)
  // 창이 열리면 창 자체에 초점을 둔다 (Esc로 닫을 수 있게). [다음]에 두면 노란 초점 테두리가 생겨서 뺐다
  const boxRef = useRef(null)
  useEffect(() => boxRef.current?.focus(), [])
  const { title, pic, lines } = TUTORIAL_PAGES[page]
  const last = page === TUTORIAL_PAGES.length - 1
  return (
    <div className="dialog-back" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="tutorial-dialog" ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="게임 방법">
        <RoomFrame name="panel" />
        <button type="button" className="tutorial-x" aria-label="닫기" onClick={onClose}>
          ✕
        </button>
        {/* 위 테두리에 걸친 '게임 방법' 이름표 */}
        <span className="tutorial-tag">게임 방법</span>
        <h2>
          {NUMBERS[page]} {title}
        </h2>
        <div className="tutorial-pic" aria-hidden="true">
          <Picture name={pic} character={character} wear={wear} />
        </div>
        <div className="tutorial-lines">
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <div className="tutorial-buttons">
          <button type="button" className="settings-action" disabled={page === 0} onClick={() => setPage(turnPage(page, -1))}>
            <RoomFrame name="exit" />
            <span className="room-text">이전</span>
          </button>
          {/* [다음]은 은은하게 반짝여서 눌러 넘기라고 알려 준다 */}
          <button type="button" className="settings-close tutorial-next" onClick={() => (last ? onClose() : setPage(turnPage(page, 1)))}>
            <RoomFrame name="throw" />
            <span className="room-text">{last ? '시작하기' : '다음'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

// 쪽마다 작은 그림 (게임 화면에 나오는 것과 같은 그림으로)
function Picture({ name, character, wear }) {
  const me = <PieceIcon color={ME} character={character} wear={wear} size={64} />
  if (name === 'sticks') return <YutSticks sticks={STICKS} rolling={false} rollKey={0} size={124} />
  if (name === 'move')
    return (
      <span className="tutorial-row">
        <span className="tutorial-glow">{me}</span>
        <span className="tutorial-arrow">→</span>
        <span className="tutorial-ghost">{me}</span>
      </span>
    )
  if (name === 'catch')
    return (
      <span className="tutorial-row">
        <span className="tutorial-pair">
          {me}
          <PieceIcon color={YOU} character="pig" size={64} />
          <b>잡기!</b>
        </span>
        <span className="tutorial-pair">
          <span className="tutorial-badge-wrap">
            {me}
            <span className="tutorial-badge">×2</span>
          </span>
          <b>업기</b>
        </span>
      </span>
    )
  if (name === 'board') return <img className="tutorial-board" src={asset('game/yut-board.png')} alt="" />
  // finish: 도착점의 말과 "완주 대기 중", 옆에 완주 팻말
  return (
    <span className="tutorial-row">
      <span className="tutorial-pair">
        {me}
        <b>완주 대기 중</b>
      </span>
      <span className="tutorial-arrow">→</span>
      <span className="tutorial-finish">완주!</span>
    </span>
  )
}
