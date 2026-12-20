// 오른쪽 조작부: 다섯 묶음을 위에서 아래로 같은 간격으로 놓는다 (높이는 gameLayout.js의 parts)
//  ① 차례 + 남은 시간(숫자 + 막대)  ② 나무판(윷가락)  ③ 모인 결과 칸들  ④ 출발 대기 말  ⑤ 게이지 + 버튼(또는 안내 문구)
// stage: 'throw'(던지기) | 'pick'(말 고르기) | 'target'(갈 곳 고르기) | 'wait'(기다림) | 'manual'(내 차례 자동 진행 중 → [자동 진행 끄기])
// 규칙 안내(낙, 잡기 등)는 윷판 가운데에 뜬다 (TurnToast.jsx). 윷 결과는 resultToast로 받아 나무판(윷가락) 위에 겹친다 (사용자 요청 2026-12-21)
// sticksProps: YutSticks에 그대로 넘기는 값, matSize: 나무판 크기, buttonHeight: 버튼 높이 (px)
// parts: 묶음별 높이 { head, timeBar, inner, pool, dock, gauge }
// dock: 출발 대기 말 줄 (HomeDock), pointDock: 대기 말 줄 왼쪽에 화살표를 띄울지 (게임 처음에 어떤 말을 누를지 알려 준다)
import { useState } from 'react'
import ThrowButton from './ThrowButton.jsx'
import { RoomFrame } from './LobbyArt.jsx'
import YutSticks from './YutSticks.jsx'
import { RESULT_LABELS } from '../rules/yut.js'

// 한 동작(던지기·말 고르기)에 주는 시간 (초). 서버의 turnMs(server/match.js)와 맞춘다. 남은 시간 막대의 꽉 찬 길이
const TURN_SECONDS = 15
// parts를 받지 못했을 때(검사 등) 쓰는 높이
const PARTS = { head: 22, timeBar: 6, inner: 4, pool: 30, dock: 36, gauge: 8 }

export default function ThrowPanel({ title, seconds, auto, pool, pointDock = false, stage, sticksProps, resultToast, matSize, buttonHeight, parts = PARTS, unit = 2, onThrow, onManual, waitingText, dock }) {
  const [holding, setHolding] = useState(false) // 던지기 버튼을 누르고 있는지
  const timed = seconds !== null && seconds !== undefined && !auto
  return (
    <>
      {/* ① 차례와 남은 시간 */}
      <div className="panel-status" style={{ gap: parts.inner }}>
        <div className="panel-head" style={{ height: parts.head }}>
          <span className="panel-title">{title}</span>
          {timed && (
            <span className={seconds <= 5 ? 'time-left urgent' : 'time-left'} role="timer">
              {seconds}초
            </span>
          )}
        </div>
        {/* 남은 시간 막대: 시간이 줄면 막대도 짧아진다. 5초 이하면 빨갛게 */}
        <div className="time-bar" style={{ height: parts.timeBar }} aria-hidden="true">
          {timed && (
            <div
              className={seconds <= 5 ? 'time-fill urgent' : 'time-fill'}
              style={{ width: `${Math.min(100, Math.max(0, (seconds / TURN_SECONDS) * 100))}%` }}
            />
          )}
        </div>
      </div>

      {/* ② 나무판: 윷가락. 자동 진행 중이면 그 표시 */}
      <div className="plate" style={{ width: matSize, height: matSize }}>
        <YutSticks {...sticksProps} size={matSize} look="game" />
        <div className="plate-notes">
          {auto && <span className="auto-note">자동 진행 중</span>}
        </div>
        {resultToast}
      </div>

      {/* ③ 모인 결과: 작은 칸으로 하나씩. 보여 주기만 한다 (어떤 결과를 쓸지는 갈 자리를 누르면 정해진다) */}
      <div className="panel-row" style={{ height: parts.pool }}>
        <span className="row-label">결과</span>
        <span className={pool.length >= 4 ? 'pool-line many' : 'pool-line'} aria-label="모인 결과">
          {pool.length === 0 && <span className="pool-empty">아직 없음</span>}
          {pool.map((r, i) => (
            <span key={i} className="chip static">
              {RESULT_LABELS[r]}
            </span>
          ))}
        </span>
      </div>

      {/* ④ 출발 대기 말 */}
      {dock && (
        <div className="panel-dock" style={{ height: parts.dock }}>
          {pointDock && <DockArrow />}
          {dock}
        </div>
      )}

      {/* ⑤ 게이지 막대 + 큰 버튼 자리.
          게이지는 누르는 동안 늘었다 줄었다 한다 (연출일 뿐 결과와 상관없다).
          던질 수 없을 때는 숨기지만, 다른 것이 움직이지 않게 자리는 남긴다 */}
      <div className="panel-action" style={{ gap: parts.inner }}>
        <div className="gauge-space" style={{ height: parts.gauge }} aria-hidden="true">
          {stage === 'throw' && (
            <div className="gauge">
              <div className={holding ? 'gauge-fill run' : 'gauge-fill'} />
            </div>
          )}
        </div>
        <div className="action" style={{ height: buttonHeight }}>
          {stage === 'throw' && <ThrowButton onHold={setHolding} onThrow={onThrow} unit={unit} />}
          {stage === 'manual' && (
            // 윷 던지기 버튼 자리에 같은 모양으로. 누르면 바로 내가 이어서 둔다
            <button type="button" className="throw manual" onClick={onManual}>
              <RoomFrame name="throw" unit={unit} />
              <span className="room-text">자동 진행 끄기</span>
            </button>
          )}
          {stage === 'pick' && <p className="say">반짝이는 말을 누르세요</p>}
          {stage === 'target' && <p className="say">갈 곳을 누르세요. 판 밖을 누르면 취소돼요</p>}
          {stage === 'wait' && <p className="say">{waitingText}</p>}
        </div>
      </div>
    </>
  )
}

// 대기 말 줄을 가리키는 픽셀 화살표 (조작부 바깥 왼쪽에서 오른쪽을 향해 살랑살랑)
const ARROW = ['....oo..', '....ooo.', 'oooooooo', 'oooooooo', '....ooo.', '....oo..']
function DockArrow() {
  return (
    <svg className="dock-arrow" viewBox="0 0 8 6" aria-hidden="true" shapeRendering="crispEdges">
      {ARROW.flatMap((row, y) => [...row].map((ch, x) => (ch === 'o' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null)))}
    </svg>
  )
}
