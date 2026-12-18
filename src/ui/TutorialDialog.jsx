// 게임 방법 창 (튜토리얼): 쪽마다 제목 · 작은 그림 · 설명 세 줄, 아래에 쪽 점과 [이전] [다음]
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
// 첫 쪽 윷가락 모양 (로비 장식과 같은 "개")
const STICKS = { faces: [true, false, true, true], out: [false, false, false, false] }

export default function TutorialDialog({ character, onClose }) {
  const [page, setPage] = useState(0)
  const nextRef = useRef(null)
  useEffect(() => nextRef.current?.focus(), [])
  const { title, pic, lines } = TUTORIAL_PAGES[page]
  const last = page === TUTORIAL_PAGES.length - 1
  return (
    <div className="dialog-back" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="tutorial-dialog" role="dialog" aria-modal="true" aria-label="게임 방법">
        <RoomFrame name="panel" />
        <button type="button" className="tutorial-x" aria-label="닫기" onClick={onClose}>
          ✕
        </button>
        <h2>
          <span className="tutorial-count">{page + 1}/{TUTORIAL_PAGES.length}</span>
          {title}
        </h2>
        <div className="tutorial-pic" aria-hidden="true">
          <Picture name={pic} character={character} />
        </div>
        <div className="tutorial-lines">
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <div className="tutorial-dots" aria-hidden="true">
          {TUTORIAL_PAGES.map((_, i) => (
            <i key={i} className={i === page ? 'on' : ''} />
          ))}
        </div>
        <div className="tutorial-buttons">
          <button type="button" className="settings-action" disabled={page === 0} onClick={() => setPage(turnPage(page, -1))}>
            <RoomFrame name="exit" />
            <span className="room-text">이전</span>
          </button>
          <button type="button" ref={nextRef} className="settings-close" onClick={() => (last ? onClose() : setPage(turnPage(page, 1)))}>
            <RoomFrame name="throw" />
            <span className="room-text">{last ? '시작하기' : '다음'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

// 쪽마다 작은 그림 (게임 화면에 나오는 것과 같은 그림으로)
function Picture({ name, character }) {
  const me = <PieceIcon color={ME} character={character} size={64} />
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
