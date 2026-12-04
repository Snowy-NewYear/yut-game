// 닉네임 정하기
// - 손님: 처음 한 번만. 이 기기가 기억한다. 아래에 카카오·구글 로그인 버튼도 보여 준다 (onSignIn이 있을 때)
// - 로그인한 사람(account): 처음 로그인했을 때 게임에서 쓸 닉네임을 정한다. 계정에 저장되어 다른 기기에서도 같다
// - notice: 위에 띄울 안내 (저장된 이름이 8글자보다 길어서 다시 정해야 할 때)
// 한글은 폰 키보드가 꼭 필요해서, 이 화면만 폰 방향을 그대로 쓴다 (키보드가 옆으로 눕지 않게)
import { useState } from 'react'
import { useUpright } from './Stage.jsx'
import LoginButtons from './LoginButtons.jsx'
import { NICK_MAX, validNickname } from '../rules/nickname.js'

export default function NameScreen({ onSave, account = false, onSignIn, notice }) {
  useUpright()
  const [name, setName] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const text = validNickname(name) // 규칙(1~8글자)에 맞을 때만 저장한다
    if (text) onSave(text)
  }

  return (
    <div className="name-screen">
      <form className="name-card" onSubmit={submit}>
        <h1 className="name-logo">윷놀이</h1>
        {notice && <p className="name-notice">{notice}</p>}
        <label className="name-field">
          <span>{account ? `게임에서 쓸 닉네임을 정해 주세요 (최대 ${NICK_MAX}글자)` : `닉네임을 정해 주세요 (최대 ${NICK_MAX}글자)`}</span>
          <input value={name} maxLength={NICK_MAX} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="submit" className="name-enter" disabled={!validNickname(name)}>
          들어가기
        </button>
        {onSignIn && (
          <div className="name-login">
            <p>로그인하면 승률이 기록돼요</p>
            <LoginButtons onSignIn={onSignIn} />
          </div>
        )}
      </form>
    </div>
  )
}
