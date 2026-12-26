// 이모지 버튼과 고르는 창 (조작부 왼쪽 아래)
// 버튼을 누르면 창이 열리고, 다시 누르면 닫힌다. 이모지를 고르거나, 창 밖을 누르거나, Esc를 눌러도 닫힌다.
// 창 밖을 누른 것은 막지 않는다: 창이 열린 채 [윷 던지기]를 누르면 창이 닫히면서 윷도 바로 던져진다
import { useEffect, useRef, useState } from 'react'
import { EMOJIS, EMOJI_COOLDOWN_MS } from '../rules/emojis.js'
import { asset } from './assets.js'

// 이모지 그림 한 개 (32×32 픽셀아트)
export function EmojiImage({ id, size }) {
  return <img className="emoji-img" src={asset(`emoji/${id}.png`)} width={size} height={size} alt="" draggable={false} />
}

// box: gameLayout.js의 emoji (버튼과 창의 자리, 이모지 크기), onSend(id): 고른 이모지를 서버에 보낸다
export default function EmojiButton({ box, onSend }) {
  const [open, setOpen] = useState(false)
  const [resting, setResting] = useState(false) // 방금 보내서 잠깐 쉬는 중
  const rootRef = useRef(null)
  const timerRef = useRef(null)

  // 그림을 미리 받아 둔다 (처음 창을 열거나 말풍선이 뜰 때 빈칸으로 깜빡이지 않게)
  useEffect(() => {
    for (const { id } of EMOJIS) new Image().src = asset(`emoji/${id}.png`)
    return () => clearTimeout(timerRef.current)
  }, [])

  useEffect(() => {
    if (!open) return
    const onDown = (e) => !rootRef.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const pick = (id) => {
    setOpen(false)
    setResting(true)
    timerRef.current = setTimeout(() => setResting(false), EMOJI_COOLDOWN_MS)
    onSend(id)
  }

  return (
    <div className="emoji-box" ref={rootRef}>
      <button
        type="button"
        className="settings-button emoji-button"
        style={box.button}
        aria-label="이모지"
        title="이모지"
        aria-expanded={open}
        disabled={resting}
        onClick={() => setOpen((o) => !o)}
      >
        <EmojiImage id="party" size={box.icon} />
      </button>
      {open && <EmojiPicker box={box} onPick={pick} />}
    </div>
  )
}

// 고르는 창: 2개씩 세 줄
export function EmojiPicker({ box, onPick }) {
  return (
    <div className="emoji-picker" style={{ ...box.picker, gridTemplateColumns: `repeat(2, ${box.cell}px)`, gridAutoRows: box.cell }}>
      {EMOJIS.map(({ id, label }) => (
        <button key={id} type="button" aria-label={label} title={label} onClick={() => onPick(id)}>
          <EmojiImage id={id} size={box.icon} />
        </button>
      ))}
    </div>
  )
}
