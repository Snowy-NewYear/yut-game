// 맵(눈꽃마을)에서 꾸민 모습 그림을 찾아 주는 곳
// 그림은 늘 맵이 그린다 (snow-village world/merge/game_look.js). 얻는 길은 두 가지다.
//   1) 지금 내 모습: 맵이 이 브라우저 저장소의 'svlook'에 미리 넣어 둔다. 윷놀이는 맵과 같은 주소라 그대로 읽는다
//   2) 상대의 모습, 동물을 바꾼 내 모습: 맵 안(iframe)에서 열렸으면 맵에게 "이 동물에 이 옷"을 물어본다
// 그림이 없거나 아직 안 왔으면 기본 동물로 그린다.
//
// svlook = { v:1, a:동물, w:입은 옷(sv_wear2 원문), cw, ch, ox, oy, img }
//   그림은 칸 cw×ch가 5칸(서기, 걷기 1~4) × 4줄(앞, 왼쪽, 오른쪽, 뒤). 윷놀이는 첫 칸(앞모습, 서기)만 쓴다.
//   칸 안의 (ox, oy)가 원래 32×32 동물 그림의 왼쪽 위다 (모자·날개가 몸 밖으로 나와도 안 잘리게 둘레가 있다)
import { useEffect, useState, useSyncExternalStore } from 'react'
import { cleanWear } from '../rules/wear.js'
import { isInVillage, sendToVillage } from './village.js'

export const COLUMNS = 5
export const ROWS = 4

// 그림 정보를 검사한다. 모양이 조금이라도 이상하면 null (기본 동물로 그리게 된다)
function checkLook(l) {
  if (l?.v !== 1 || typeof l.a !== 'string' || typeof l.w !== 'string') return null
  if (![l.cw, l.ch].every((n) => Number.isInteger(n) && n >= 32 && n <= 128)) return null
  if (![l.ox, l.oy].every((n) => Number.isInteger(n) && n >= 0 && n <= 64)) return null
  if (typeof l.img !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(l.img)) return null
  return l
}

// 저장된 글자를 풀어서 검사한다
export function parseLook(raw) {
  try {
    return raw ? checkLook(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

const read = (storage, key) => {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null // 저장소를 못 쓰는 브라우저
  }
}

// 지금 맵에서 입고 있는 옷 (rules/wear.js 모양). 없으면 빈 글자
export const myWear = (storage = globalThis.localStorage) => cleanWear(read(storage, 'sv_wear2'))

// 같은 글자를 매번 다시 풀지 않게 마지막 것을 기억한다
let last = { raw: null, look: null, wear: '' }

// 맵이 답해 준 그림들: '동물|옷' → 그림 정보. 물어보고 기다리는 중이면 null
const answers = new Map()
const keyOf = (character, wear) => `${character}|${wear}`

// 이 동물이 이 옷을 입은 그림. 동물과 옷이 둘 다 맞을 때만 준다 (다른 계정이나 예전 옷의 그림을 쓰지 않게). 없으면 null
export function getLook(character, wear, storage = globalThis.localStorage) {
  if (!wear) return null // 입은 옷이 없거나 컴퓨터
  const raw = read(storage, 'svlook')
  if (raw !== last.raw) {
    const look = parseLook(raw)
    last = { raw, look, wear: cleanWear(look?.w) }
  }
  if (last.look?.a === character && last.wear === wear) return last.look
  return answers.get(keyOf(character, wear)) ?? null
}

// 그림이 새로 생기면 화면도 다시 그린다 (맵이 저장소를 바꿨을 때, 맵의 답이 왔을 때)
const listeners = new Set()
const subscribe = (onChange) => {
  listeners.add(onChange)
  window.addEventListener('storage', onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onChange)
  }
}

// 맵의 답을 받는다. 우리를 연 맵이 보낸, 우리가 물어본 그림만 쓴다
export function takeAnswer(event, win = window) {
  const { data } = event
  if (data?.sv !== 1 || data.type !== 'look' || event.source !== win.parent || event.origin !== win.location.origin) return
  const look = checkLook(data.look)
  const key = look && keyOf(look.a, look.w)
  if (!key || !answers.has(key)) return
  answers.set(key, look)
  listeners.forEach((onChange) => onChange())
}

// 맵에게 "이 동물에 이 옷"의 그림을 부탁한다. 같은 것은 한 번만 묻는다
export function askLook(character, wear, win = window) {
  const key = keyOf(character, wear)
  if (answers.has(key) || !isInVillage(win)) return
  if (answers.size === 0) win.addEventListener('message', (event) => takeAnswer(event, win))
  answers.set(key, null)
  sendToVillage({ type: 'look', animal: character, wear }, win)
}

// 화면 부품에서 쓴다: 그림이 있으면 바로 주고, 없으면 맵에 물어본 뒤 오면 다시 그린다
export function useLook(character, wear) {
  const look = useSyncExternalStore(subscribe, () => getLook(character, wear), () => null)
  useEffect(() => {
    if (wear && !look) askLook(character, wear)
  }, [character, wear, look])
  return look
}

// 서버에서 온 게임 정보의 자리마다 입은 옷을 붙인다. 내 자리는 늘 이 브라우저의 내 옷
// wears: 서버가 알려 준 자리마다의 옷 (예전 서버면 없다 → 나만 입는다)
export function dressGame(view, mine) {
  if (!view?.state?.players?.[view.mySeat]) return view
  const players = view.state.players.map((p, i) => ({ ...p, wear: i === view.mySeat ? mine : view.wears?.[i] ?? '' }))
  return { ...view, state: { ...view.state, players } }
}

// 앞모습에서 머리(모자 포함) 꼭대기가 원래 32칸 그림의 몇째 줄인지. 모자가 위로 솟으면 음수다.
// pixels: 칸의 가운데 16칸 너비를 떠낸 점들(RGBA), oy: 칸 안에서 원래 그림이 시작하는 줄
export function headTop(pixels, oy) {
  let i = 3
  while (i < pixels.length && pixels[i] < 200) i += 4
  return i < pixels.length ? Math.floor(i / 64) - oy : null
}

// 옷 그림을 불러와 머리 꼭대기를 잰다 (결과 화면에서 왕관을 모자 위에 얹을 때)
export async function measureHeadTop(look) {
  const img = new Image()
  img.src = look.img
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 16 // 날개는 빼고 머리가 있는 가운데만 본다
  canvas.height = look.ch
  const g = canvas.getContext('2d')
  g.drawImage(img, look.ox + 8, 0, 16, look.ch, 0, 0, 16, look.ch)
  return headTop(g.getImageData(0, 0, 16, look.ch).data, look.oy)
}

// 맵에서 꾸민 모습이면 모자까지 포함한 머리 꼭대기 (왕관이나 화살표를 모자 위에 얹는다). 기본 동물이면 null
export function useHatTop(character, wear) {
  const look = useLook(character, wear)
  const [measured, setMeasured] = useState(null) // { look, top }
  useEffect(() => {
    if (!look) return
    let live = true
    measureHeadTop(look).then((top) => live && setMeasured({ look, top }), () => {}) // 못 재면 기본 자리에 둔다
    return () => {
      live = false
    }
  }, [look])
  return look && measured?.look === look ? measured.top : null
}
