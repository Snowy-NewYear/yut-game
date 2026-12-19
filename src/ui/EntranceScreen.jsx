// 로비: 빠른 대전 · 방 만들기(공개/비공개) · 초대코드로 입장
import { useEffect, useState } from 'react'
import { Fit } from './Plank.jsx'
import { lobbyLayout, plateScale } from './lobbyLayout.js'
import CodeScreen from './CodeScreen.jsx'
import LoginButtons from './LoginButtons.jsx'
import YutSticks from './YutSticks.jsx'
import { PixelFrame, PixelImage, RoomFrame } from './LobbyArt.jsx'
import SettingsButton from './SettingsButton.jsx'
import SettingsDialog from './SettingsDialog.jsx'
import TutorialDialog from './TutorialDialog.jsx'
import { markTutorialSeen, tutorialSeen } from './tutorial.js'
import { asset } from './assets.js'
import { myCharacter, characterImage } from './characters.js'
import { myYutRecord } from '../net/auth.js'
import { winRateLabel } from './record.js'

// 현판 아래에 놓인 윷가락과 양옆 받침대 위의 캐릭터 (장식). 순서: 왼쪽 위·아래, 오른쪽 위·아래
const DECO_STICKS = { faces: [true, false, true, true], out: [false, false, false, false] }
const DECO_STANDS = [['chicken', 'blue'], ['tiger', 'red'], ['snake', 'green'], ['pig', 'yellow']]

// onCreate(isPublic): 방 만들기, onQuick(): 빠른 대전, onJoin(code): 초대코드로 입장
// loggedIn: 로그인했는지, onSignIn: 로그인 버튼(로그인을 쓸 수 있을 때만), onSignOut: 로그아웃 (없으면 버튼을 숨긴다: 맵 안)
// onVillage: 맵(눈꽃마을) 안에서 열렸을 때만 받는다. 있으면 왼쪽 위에 "← 마을" 버튼이 생긴다
// startMenu: 처음에 펼쳐 둘 메뉴 (null이면 버튼 세 개, 'create' 방 만들기, 'code' 초대코드로 입장)
export default function EntranceScreen({ startMenu = null, onJoin, error, ...rest }) {
  const [menu, setMenu] = useState(startMenu)
  if (menu === 'code') return <CodeScreen error={error} onJoin={onJoin} onBack={() => setMenu(null)} />
  return <Lobby {...rest} creating={menu === 'create'} setMenu={setMenu} />
}

function Lobby({ name, onQuick, onCreate, loggedIn = false, onSignIn, onSignOut, onVillage, creating, setMenu }) {
  const [settings, setSettings] = useState(false) // 설정 창을 열었는지
  const [record, setRecord] = useState(null) // 내 승률 (이름표 아래 작은 글자)
  // 게임 방법 창: 처음 온 사람에게는 로비에서 한 번 저절로 연다 (그 뒤로는 오른쪽 위 게임 방법 버튼으로)
  const [tutorial, setTutorial] = useState(() => !tutorialSeen())
  const [first, setFirst] = useState(tutorial) // 지금 열린 창이 처음 저절로 연 것인지
  // 게임 방법 버튼 알려 주기: 처음 저절로 연 게임 방법을 닫으면 한 번, 화면을 어둡게 하고 그 버튼을 화살표로 가리킨다
  // (사용자 요청 2026-12-18: "검은화면 돼서 물음표 알려주는 걸 윷놀이 … 에도", 얼음썰매와 같은 안내)
  const [coach, setCoach] = useState(false)
  const closeTutorial = () => {
    markTutorialSeen()
    setTutorial(false)
    if (first) setCoach(true)
    setFirst(false)
  }
  const openTutorial = () => {
    setCoach(false)
    setTutorial(true)
  }
  // 로그인 상태가 바뀔 때마다 내 승률을 다시 읽는다
  useEffect(() => {
    let alive = true
    myYutRecord().then((r) => alive && setRecord(r))
    return () => {
      alive = false
    }
  }, [loggedIn])
  // 방 만들기를 누르면 같은 자리의 팻말이 공개방/비공개방으로 바뀐다. 인원은 대기실에서 방장이 컴퓨터로 조절한다
  const items = creating
    ? [
        { label: '공개방', sub: '누구나 들어와요', icon: 'sun', onClick: () => onCreate(true) },
        { label: '비공개방', sub: '초대코드로만 들어와요', icon: 'lock', onClick: () => onCreate(false) },
        { label: '뒤로', onClick: () => setMenu(null) },
      ]
    : [
        { label: '빠른 대전', icon: 'bolt', main: true, onClick: () => onQuick() },
        { label: '방 만들기', icon: 'home', onClick: () => setMenu('create') },
        { label: '초대코드로 입장', icon: 'key', onClick: () => setMenu('code') },
      ]
  return (
    <>
    <Fit>
      {(fit) => {
        const at = lobbyLayout(fit)
        const k = plateScale(fit)
        return (
          <>
            <NamePlate box={at.name} k={k}>
              <span className="name-text">
                <span className="name-main">{name}</span>
                {winRateLabel(record) && <span className="name-sub">{winRateLabel(record)}</span>}
              </span>
            </NamePlate>
            {/* 왼쪽 위: 마을로 나가기 (대기실의 ← 로비 버튼과 같은 남색 판) */}
            {onVillage && (
              <button type="button" className="corner-button" style={at.village} aria-label="마을로 돌아가기" onClick={onVillage}>
                <RoomFrame name="exit" />
                <span className="room-text">← 마을</span>
              </button>
            )}
            <SettingsButton box={at.settings} onClick={() => setSettings(true)} />
            <HelpButton box={at.help} lit={coach} onClick={openTutorial} />
            {coach && <HelpCoach box={at.help} onClose={() => setCoach(false)} />}
            <div className="login-corner" style={at.login}>
              {loggedIn ? (
                onSignOut && <button type="button" className="login plain" aria-label="로그아웃" onClick={onSignOut}>
                  로그아웃
                </button>
              ) : (
                onSignIn && <LoginButtons onSignIn={onSignIn} />
              )}
            </div>
            <div className="sign" style={{ ...at.logo, fontSize: Math.round(at.logo.height * 0.52) }}>
              <PixelFrame name="sign" />
              <h1>윷놀이</h1>
            </div>
            {at.lanterns.map((box, i) => (
              <span key={i} className="lantern" style={{ left: box.left, top: box.top }} aria-hidden="true">
                <PixelImage name="lantern" drawn={[50, 80]} width={box.width} />
              </span>
            ))}
            <div className="lobby-art" style={at.tray} aria-hidden="true">
              <YutSticks sticks={DECO_STICKS} rolling={false} rollKey={0} size={at.tray.width} />
            </div>
            {at.stands.map((box, i) => (
              <Stand key={DECO_STANDS[i][0]} box={box} animal={DECO_STANDS[i][0]} color={DECO_STANDS[i][1]} order={i} />
            ))}
            {items.map((item, i) => (
              <LobbyButton key={item.label} box={at.buttons[i]} {...item} />
            ))}
          </>
        )
      }}
    </Fit>
    {settings && <SettingsDialog onClose={() => setSettings(false)} />}
    {tutorial && <TutorialDialog character={myCharacter()} onClose={closeTutorial} />}
    </>
  )
}

// 오른쪽 위 이름표: 내 캐릭터 + 이름 (+ 승률). 가운데만 가로로 늘어나는 픽셀 이름표 (높이 44 고정, 칸 가운데에 둔다)
// k: 이름표만 더 키우는 배율 (왼쪽 위 구석을 기준으로 키운다)
function NamePlate({ box, k = 1, children }) {
  const top = k === 1 ? box.top + Math.floor((box.height - 44) / 2) : box.top
  return (
    <div
      className="name-plate"
      style={{
        left: box.left,
        top,
        width: box.width,
        transform: k === 1 ? undefined : `scale(${k})`,
      }}
    >
      {/* 이름표 아래에 매단 복주머니: 테두리보다 먼저 그려서 끈 끝이 테두리 뒤에 걸린 것처럼 보이게 한다 */}
      <img className="name-plate-tassel" src={asset('lobby/nameplate-tassel.png')} width="16" height="32" alt="" />
      {/* 그림을 늘리지 않고 코드로 그린 금색 테두리 (로비·초대코드 버튼과 같은 모양) → 어느 크기에서도 선명하다 */}
      <RoomFrame name="exit" />
      <img className="name-plate-char" src={characterImage(myCharacter())} width="30" height="30" alt="" />
      {children}
    </div>
  )
}

// 게임 방법 버튼: 펼친 책 그림(픽셀) + "게임 방법" 글자. 설정 버튼과 같은 보라색 판
// 책 그림 (사용자 선택 2026-12-19, 시안 3 "펼친 책"): b 갈색 표지, p 크림색 책장, s 접힌 가운데 그림자, l 글줄
const BOOK = [
  '..ppp....ppp..',
  '.pppppssppppp.',
  'bpllllssllllpb',
  'bpppppsspppppb',
  'bpllllssllllpb',
  'bpppppsspppppb',
  'bplllpsslllppb',
  'bpppppsspppppb',
  'bbbbbbppbbbbbb',
  '.bbbbbbbbbbbb.',
]
const BOOK_COLORS = { b: '#8b4a22', p: '#fff3d6', s: '#d9b57a', l: '#b58a55' }
// lit: 게임 방법 버튼 알려 주기 중이면 어두운 화면 위로 올라와 빛난다
function HelpButton({ box, lit = false, onClick }) {
  const icon = Math.round(box.height * 0.5) // 책 그림 높이
  return (
    <button
      type="button"
      className={lit ? 'settings-button help-button help-lit' : 'settings-button help-button'}
      style={{ ...box, fontSize: Math.round(box.height * 0.42) }}
      aria-label="게임 방법"
      onClick={onClick}
    >
      <svg viewBox="0 0 14 10" width={Math.round(icon * 1.4)} height={icon} aria-hidden="true" shapeRendering="crispEdges">
        {BOOK.flatMap((row, y) => [...row].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={BOOK_COLORS[c]} />)))}
      </svg>
      <span className="help-button-text">게임 방법</span>
    </button>
  )
}

// 처음 게임 방법을 닫은 뒤 한 번: 화면을 어둡게 하고 게임 방법 버튼을 화살표로 가리킨다
// 버튼이 오른쪽 위에 있어서 안내 글은 버튼 오른쪽 끝에 맞춰 왼쪽으로 펼친다. 아무 데나 누르면 닫힌다
// box: 게임 방법 버튼 자리 (로비 무대 좌표)
function HelpCoach({ box, onClose }) {
  const mid = box.left + box.width / 2
  return (
    <>
      <div className="help-coach" role="dialog" aria-label="게임 방법 다시 보기 안내" onClick={onClose} />
      <svg
        className="help-coach-arrow"
        style={{ left: mid - 18, top: box.top + box.height + 8 }}
        viewBox="-1 -1 12 13"
        width="36"
        height="44"
        aria-hidden="true"
      >
        <polygon points="5,0 10,5 7,5 7,11 3,11 3,5 0,5" fill="#fff3d6" stroke="#3f3392" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <div className="help-coach-text" style={{ left: box.left + box.width, top: box.top + box.height + 62, transform: 'translateX(-100%)' }} onClick={onClose}>
        <p>
          오른쪽 위 <b>게임 방법</b> 버튼으로
          <br />
          언제든 게임 방법을 다시 볼 수 있어요
        </p>
        <small>화면을 누르면 닫혀요</small>
      </div>
    </>
  )
}

// 받침대 위에 선 캐릭터 (장식). 캐릭터는 받침대 위에서 방방 뛴다 (order: 뛰는 박자를 엇갈리게 하는 순서)
// (사용자 피드백 2026-12-18: "시작 화면에 캐릭터 방방 뛰게 + 윷 튀어오르게")
function Stand({ box, animal, color, order = 0 }) {
  return (
    <span className="stand" style={{ ...box, '--i': order }} aria-hidden="true">
      <img src={characterImage(animal)} width={Math.round(box.width * 0.81)} height={Math.round(box.width * 0.81)} alt="" />
      <PixelImage name={`ped-${color}`} drawn={[80, 34]} width={Math.round(box.width * 0.86)} />
    </span>
  )
}

// 로비 버튼: 금테 두른 크림색 픽셀 판. icon: 작은 그림 이름, sub: 작은 설명 글
// main: 가장 중요한 버튼(빠른 대전)은 같은 판을 윷 던지기·시작처럼 주황색으로
function LobbyButton({ box, label, sub, icon, main = false, onClick }) {
  return (
    <button type="button" aria-label={label} className={main ? 'lobby-button main' : 'lobby-button'} style={box} onClick={onClick}>
      {/* 빠른 대전은 다른 버튼과 같은 그림을 주황으로 칠한 판 (scripts/make-main-button.py) */}
      <PixelFrame name={main ? 'button-main' : 'button'} />
      {icon && <PixelImage name={`icon-${icon}`} drawn={[34, 34]} width={Math.round(box.height * 0.55)} />}
      <span className="lobby-button-text">
        <span className="lobby-button-label">{label}</span>
        {sub && <span className="lobby-button-sub">{sub}</span>}
      </span>
    </button>
  )
}
