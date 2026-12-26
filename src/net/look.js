// 맵(눈꽃마을)에서 꾸민 모습 그림을 찾아 주는 곳
// 맵이 옷 입은 내 캐릭터를 한 장에 그려 이 브라우저 저장소의 'svlook'에 둔다 (snow-village world/merge/game_look.js).
// 윷놀이는 맵과 같은 주소라 그대로 읽는다.
//
// svlook = { v:1, a:동물, w:입은 옷(sv_wear2 원문), cw, ch, ox, oy, img }
//   그림은 칸 cw×ch가 5칸(서기, 걷기 1~4) × 4줄(앞, 왼쪽, 오른쪽, 뒤). 윷놀이는 첫 칸(앞모습, 서기)만 쓴다.
//   칸 안의 (ox, oy)가 원래 32×32 동물 그림의 왼쪽 위다 (모자·날개가 몸 밖으로 나와도 안 잘리게 둘레가 있다)
import { useSyncExternalStore } from 'react'

export const COLUMNS = 5
export const ROWS = 4

// 저장된 글자를 검사해서 푼다. 모양이 조금이라도 이상하면 null (기본 동물로 그리게 된다)
export function parseLook(raw) {
  if (!raw) return null
  try {
    const l = JSON.parse(raw)
    if (l?.v !== 1 || typeof l.a !== 'string' || typeof l.w !== 'string') return null
    if (![l.cw, l.ch].every((n) => Number.isInteger(n) && n >= 32 && n <= 128)) return null
    if (![l.ox, l.oy].every((n) => Number.isInteger(n) && n >= 0 && n <= 64)) return null
    if (typeof l.img !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(l.img)) return null
    return l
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

// 지금 맵에서 입고 있는 옷 (맵이 저장한 글자 그대로). 없으면 빈 글자
export const myWear = (storage = globalThis.localStorage) => read(storage, 'sv_wear2') ?? ''

// 같은 글자를 매번 다시 풀지 않게 마지막 것을 기억한다
let last = { raw: null, look: null }

// 이 동물이 이 옷을 입은 그림. 동물과 옷이 둘 다 맞을 때만 준다 (다른 계정이나 예전 옷의 그림을 쓰지 않게). 없으면 null
export function getLook(character, wear, storage = globalThis.localStorage) {
  if (typeof wear !== 'string') return null
  const raw = read(storage, 'svlook')
  if (raw !== last.raw) last = { raw, look: parseLook(raw) }
  const { look } = last
  return look && look.a === character && look.w === wear ? look : null
}

// 맵이 뒤늦게 그림을 넣거나 바꾸면 화면도 다시 그린다
const subscribe = (onChange) => {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

export const useLook = (character, wear) => useSyncExternalStore(subscribe, () => getLook(character, wear), () => null)

// 서버에서 온 게임 정보의 내 자리에 내 옷을 붙인다
export function dressGame(view, wear) {
  if (!view?.state?.players?.[view.mySeat]) return view
  const players = view.state.players.map((p, i) => (i === view.mySeat ? { ...p, wear } : p))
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
