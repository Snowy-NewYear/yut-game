// 앱 전체: 닉네임 → 서버 연결 → 서버가 알려 준 위치(로비/방/게임)에 맞는 화면
import { useState } from 'react'
import { getIdentity, saveName } from './net/identity.js'
import { useServer } from './net/useServer.js'
import { useAuth, authEnabled } from './net/auth.js'
import NameScreen from './ui/NameScreen.jsx'
import EntranceScreen from './ui/EntranceScreen.jsx'
import RoomScreen from './ui/RoomScreen.jsx'
import ResultScreen from './ui/ResultScreen.jsx'
import NoticeScreen from './ui/NoticeScreen.jsx'
import GameScreen from './ui/GameScreen.jsx'
import YutTestScreen from './ui/YutTestScreen.jsx'
import { isInVillage, exitToVillage } from './net/village.js'

// 맵(눈꽃마을) 안에서 열렸으면 로비 왼쪽 위에 "← 마을" 버튼을 단다 (주소로 바로 열면 없음)
const inVillage = isInVillage()
const onVillage = inVillage ? () => exitToVillage() : undefined
// 로그인 확인·서버 연결을 기다리는 안내창에도 [나가기]를 둔다: 서버가 깰 때까지 갇혀 있지 않게 (사용자 요청 2026-12-26)
// 주소로 바로 열었으면 돌아갈 마을이 없어서 두지 않는다
const waitActions = onVillage ? [['나가기', onVillage]] : []
// 맵 안에서는 로그인을 맵 입구에서 하므로, 윷놀이 자체의 로그인·로그아웃 버튼을 숨긴다
const canSignIn = authEnabled && !inVillage
// 저장된 이름이 규칙(8글자)보다 길 때 띄우는 안내
const TOO_LONG = '8글자까지만 돼요, 다시 정해 주세요'
// [다시 하기]를 눌렀는데 방에 들어갈 수 없을 때
const AGAIN_ERRORS = {
  STARTED: '친구들이 이미 시작했어요',
  FULL: '방이 꽉 찼어요 (4명)',
  EXPIRED: '다시 모일 수 있는 시간이 지났어요',
}

export default function App() {
  // 맵 안이면 맵에서 정한 손님 이름을 이어받는다
  const [identity, setIdentity] = useState(() => getIdentity({ inVillage }))
  const auth = useAuth()

  // 개발용 윷 던지기 연습 화면: 주소 뒤에 ?yut-test
  if (new URLSearchParams(window.location.search).has('yut-test')) return <YutTestScreen />

  // 저장된 로그인을 읽는 중
  if (!auth.ready) return <NoticeScreen text="로그인 확인 중…" actions={waitActions} />

  // 손님이고 닉네임이 없으면 닉네임부터 (로그인한 사람은 닉네임을 서버 계정에서 가져온다)
  if (!auth.session && !identity.name) {
    return (
      <NameScreen
        onSave={(name) => {
          saveName(name)
          setIdentity(getIdentity({ inVillage }))
        }}
        onSignIn={canSignIn ? auth.signIn : undefined}
        notice={identity.nameTooLong ? TOO_LONG : undefined}
      />
    )
  }
  return <Online identity={identity} auth={auth} />
}

// 서버에 연결된 뒤의 화면들
function Online({ identity, auth }) {
  const server = useServer(identity, auth.session)
  const { status, place, send, me } = server

  if (status === 'replaced') return <NoticeScreen text="다른 창에서 접속했습니다" />
  if (status === 'waking') return <NoticeScreen text="서버를 깨우는 중…" sub="처음 접속하면 1분쯤 걸릴 수 있어요" actions={waitActions} />
  if (status === 'connecting' || !place) return <NoticeScreen text="서버에 연결하는 중…" actions={waitActions} />

  // 처음 로그인한 사람: 게임에서 쓸 닉네임을 정한다 (계정에 저장)
  if (me?.loggedIn && !me.nickname) {
    return (
      <NameScreen
        account
        notice={me.nameTooLong ? TOO_LONG : undefined}
        onSave={(name) => send('profile:name', { name })}
      />
    )
  }

  if (server.gameOver) {
    const { winner, pieces, rematch } = server.gameOver
    return <ResultScreen winner={winner} pieces={pieces} onBack={server.clearGameOver} onAgain={rematch ? () => send('room:again') : undefined} />
  }

  // [다시 하기]가 안 됐다: 까닭을 알려 주고 로비로
  if (server.againError) return <NoticeScreen text={AGAIN_ERRORS[server.againError] ?? '다시 모일 수 없어요'} actions={[['로비로', server.clearAgainError]]} />

  if (server.resumeOffer) {
    return (
      <NoticeScreen
        text="진행 중인 게임이 있어요"
        actions={[
          ['이어하기', () => send('game:resume')],
          ['나가기', () => send('game:leave')],
        ]}
      />
    )
  }

  if (place === 'room') {
    return (
      <RoomScreen
        view={server.room}
        onStart={() => send('room:start')}
        onLeave={() => send('room:leave')}
        onBot={(add) => send('room:bot', { add })}
        onCharacter={(character) => send('room:character', { character })}
        onPieces={(pieces) => send('room:pieces', { pieces })}
      />
    )
  }
  if (place === 'game') {
    if (!server.game) return <NoticeScreen text="게임을 불러오는 중…" />
    return (
      <GameScreen
        view={server.game}
        mySeat={server.game.mySeat}
        onAction={(action) => send('game:action', { action })}
        onManual={() => send('game:manual')}
        onLeave={() => send('game:leave')}
        emojis={server.emojis}
        onEmoji={(emoji) => send('game:emoji', { emoji })}
      />
    )
  }
  return (
    <EntranceScreen
      name={me?.loggedIn ? me.nickname : identity.name}
      loggedIn={Boolean(me?.loggedIn)}
      onVillage={onVillage}
      error={server.roomError}
      onQuick={() => send('quick:join')}
      onCreate={(isPublic) => send('room:create', { isPublic })}
      onJoin={(code) => send('room:join', { code })}
    />
  )
}
