// 캐릭터 고르기 창: 대기실에서 내 자리를 누르면 뜬다. 12종 모두 고를 수 있다 (다른 사람과 같아도 된다)
// - box: 창 자리, current: 지금 내 캐릭터, onPick(이름), onClose()
import { CHARACTERS, CHARACTER_NAMES, characterImage } from './characters.js'
import { RoomFrame } from './LobbyArt.jsx'

export default function CharacterPicker({ box, current, onPick, onClose }) {
  return (
    <div className="picker" role="dialog" aria-label="캐릭터 고르기" style={box}>
      <RoomFrame name="seat" slice={[40, 44, 40, 44]} />
      <h2>캐릭터 고르기</h2>
      <div className="picker-grid">
        {CHARACTERS.map((name) => (
          <button
            key={name}
            type="button"
            className={name === current ? 'picker-cell mine' : 'picker-cell'}
            aria-label={CHARACTER_NAMES[name]}
            aria-pressed={name === current}
            onClick={() => onPick(name)}
          >
            <img src={characterImage(name)} alt="" />
            <span>{CHARACTER_NAMES[name]}</span>
          </button>
        ))}
      </div>
      <button type="button" className="room-pill picker-close" aria-label="닫기" onClick={onClose}>
        <RoomFrame name="bot-button" slice={[0, 12, 0, 12]} />
        <span className="room-text">닫기</span>
      </button>
    </div>
  )
}
