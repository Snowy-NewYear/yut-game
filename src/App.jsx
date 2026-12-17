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

// 맵(눈꽃마을) 안에서 열렸으면 설정 창에 "마을로 돌아가기" 버튼을 단다 (주소로 바로 열면 없음)
const inVillage = isInVillage()
const onVillage = inVillage ? () => exitToVillage() : undefined
// 맵 안에서는 로그인을 맵 입구에서 하므로, 윷놀이 자체의 로그인·로그아웃 버튼을 숨긴다
const canSignIn = authEnabled && !inVillage
// 저장된 이름이 규칙(8글자)보다 길 때 띄우는 안내
const TOO_LONG = '8글자까지만 돼요, 다시 정해 주세요'

export default function App() {
  // 맵 안이면 맵에서 정한 손님 이름을 이어받는다
  const [identity, setIdentity] = useState(() => getIdentity({ inVillage }))
  const auth = useAuth()

  // 개발용 윷 던지기 연습 화면: 주소 뒤에 ?yut-test
  if (new URLSearchParams(window.location.search).has('yut-test')) return <YutTestScreen />

  // 저장된 로그인을 읽는 중
  if (!auth.ready) return <NoticeScreen text="로그인 확인 중…" />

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
  if (status === 'waking') return <NoticeScreen text="서버를 깨우는 중…" sub="처음 접속하면 1분쯤 걸릴 수 있어요" />
  if (status === 'connecting' || !place) return <NoticeScreen text="서버에 연결하는 중…" />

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

  if (server.gameOver) return <ResultScreen winner={server.gameOver.winner} pieces={server.gameOver.pieces} onBack={server.clearGameOver} />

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
        onVillage={
          inVillage
            ? () => {
                send('room:leave') // 방에서 먼저 나간 뒤 마을로
                exitToVillage()
              }
            : undefined
        }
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
        onLeave={() => send('game:leave')}
        onVillage={
          inVillage
            ? () => {
                // 게임을 나간 뒤(내 자리는 컴퓨터가 둔다) 마을로 돌아간다
                send('game:leave')
                exitToVillage()
              }
            : undefined
        }
      />
    )
  }
  return (
    <EntranceScreen
      name={me?.loggedIn ? me.nickname : identity.name}
      loggedIn={Boolean(me?.loggedIn)}
      onSignIn={canSignIn && me?.authEnabled ? auth.signIn : undefined}
      onSignOut={inVillage ? undefined : auth.signOut}
      onVillage={onVillage}
      error={server.roomError}
      onQuick={() => send('quick:join')}
      onCreate={(isPublic) => send('room:create', { isPublic })}
      onJoin={(code) => send('room:join', { code })}
    />
  )
}
