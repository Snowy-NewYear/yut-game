// 로비, 대기실의 자리 계산 (화면 크기 → 각 부분의 위치와 크기)
// 휴대폰 가로(844×390)를 기준으로 짜고, 휴대폰에서는 조금 줄이고 PC처럼 큰 화면에서는 조금만 키워서(scale) 보여 준다.
// 구석 버튼(이름표·로그인·나가기·시작)은 화면 구석에 붙고, 나머지는 가운데 덩어리(CL~CR)에 모인다.

const GAP = 8
const BASE = { w: 844, h: 390 } // 이보다 크면 키운다
const MIN = { w: 667, h: 331 } // 이보다 작으면 줄인다
const DOWN = 0.85 // 전체를 이만큼 작게 보여 준다 (원래 크기는 너무 컸다)
const MAX_UP = 1.25 // 큰 화면에서도 이보다 크게 키우지 않는다
const CENTER = { w: BASE.w / DOWN, h: BASE.h / DOWN } // 가운데 덩어리의 최대 크기 (그릴 크기 기준)
const TAP = 44 // 누르는 버튼의 실제 화면 최소 크기(px)

// 화면 → { scale, W, H: 그릴 크기, L, T, R, B: 노치를 피한 안쪽, CL, CR: 가운데 덩어리의 왼쪽·오른쪽 끝, CH: 가운데 덩어리의 최대 높이 }
export function fitScreen({ width, height, safe = {} }) {
  const shrink = Math.min(width / MIN.w, height / MIN.h)
  const grow = shrink < 1 ? shrink : Math.max(1, Math.min(width / BASE.w, height / BASE.h))
  const scale = Math.min(MAX_UP, grow * DOWN)
  const side = (name) => Math.max(14, Math.ceil((safe[name] ?? 0) / scale))
  const edge = (name) => GAP + Math.ceil((safe[name] ?? 0) / scale)
  const W = width / scale
  const H = height / scale
  const L = side('left')
  const R = Math.floor(W - side('right'))
  // 넓은 화면에서도 가운데 내용이 양옆 끝으로 퍼지지 않게 가운데에 모은다
  const CL = Math.max(L, Math.floor((W - CENTER.w) / 2) + 14)
  const CR = Math.min(R, Math.ceil((W + CENTER.w) / 2) - 14)
  return { scale, W, H, L, T: edge('top'), R, B: Math.floor(H - edge('bottom')), CL, CR, CH: CENTER.h }
}

// 실제 화면에서 TAP(44px) 이상이 되는 높이 (그릴 크기 기준)
// 왼쪽 위 구석 버튼(대기실 나가기, 로비 마을로)의 폭
const LEAVE_W = 120

const tapSize = (scale) => Math.max(44, Math.ceil(TAP / scale))

const box = (left, top, width, height) => ({ left: Math.floor(left), top: Math.floor(top), width: Math.floor(width), height: Math.floor(height) })

// 로비: 왼쪽 위 구석에 이름, 오른쪽 위 구석에 로그인 / 가운데 덩어리 왼쪽에 현판(양옆에 등불)과 윷가락(양옆에 캐릭터), 오른쪽에 버튼 세 개
// village: 맵(눈꽃마을) 안에서 열렸으면 왼쪽 위 구석에 "마을로" 버튼 자리를 만들고 이름 팻말을 그만큼 오른쪽으로 민다
const BUTTON_GAP = 28 // 버튼 사이: 위에 쌓인 눈과 아래 그림자가 닿지 않게
const LANTERN = { w: 50, h: 80, gap: 12 } // 현판 옆 등불 (등불과 현판 사이 gap)
export function lobbyLayout({ scale, L, T, R, B, CL, CR, CH }, { village = false } = {}) {
  const topH = tapSize(scale) // 맨 윗줄(이름·로그인·마을로) 높이
  const top = T + Math.max(54, topH + 2)
  // 가운데 덩어리: 너무 길어지지 않게 높이를 정하고 위아래 가운데에 둔다
  const area = Math.min(B - top, CH - 70)
  const y = top + Math.floor((B - top - area) / 2)
  // 오른쪽 버튼 세 개 (맨 위 버튼 위에도 눈이 쌓일 자리 8을 둔다)
  const bw = Math.min(330, (CR - CL) * 0.4)
  const bh = Math.min(80, (area - 8 - BUTTON_GAP * 2) / 3)
  const bx = CR - Math.floor(bw)
  const leftW = bx - CL - 24
  const leftMid = CL + leftW / 2
  // 현판과 양옆 등불
  const logoW = Math.min(400, leftW - 2 * (LANTERN.w + LANTERN.gap))
  const logoH = Math.min(150, area * 0.38)
  const logoX = leftMid - logoW / 2
  const lanternH = Math.min(LANTERN.h, Math.round(logoH * 0.55))
  const lanternW = Math.round((lanternH * LANTERN.w) / LANTERN.h)
  const lanternY = y + Math.round(logoH * 0.3)
  // 윷가락 판과 양옆 캐릭터 (왼쪽 위·아래, 오른쪽 위·아래)
  const tray = Math.floor(Math.min(220, area - logoH - 12, leftW / 1.92))
  const trayX = leftMid - tray / 2
  const trayY = y + logoH + 10
  const standW = Math.round(tray * 0.42)
  const standH = Math.round(tray * 0.46)
  const standGap = Math.round(tray * 0.04)
  const stand = (side, row) =>
    box(side ? trayX + tray + standGap : trayX - standGap - standW, trayY + Math.round(tray * (row ? 0.52 : 0.06)), standW, standH)
  const villageW = LEAVE_W // 대기실의 "나가기" 버튼과 같은 크기
  const nameX = village ? L + villageW + GAP : L
  return {
    ...(village && { village: box(L, T, villageW, topH) }),
    name: box(nameX, T, 200, topH),
    login: box(R - 268, T, 268, topH),
    logo: box(logoX, y, logoW, logoH),
    lanterns: [box(logoX - LANTERN.gap - lanternW, lanternY, lanternW, lanternH), box(logoX + logoW + LANTERN.gap + 1, lanternY, lanternW, lanternH)],
    tray: box(trayX, trayY, tray, tray),
    stands: [stand(0, 0), stand(0, 1), stand(1, 0), stand(1, 1)],
    buttons: [0, 1, 2].map((i) => box(bx, y + 8 + i * (Math.floor(bh) + BUTTON_GAP), bw, bh)),
  }
}

// 대기실: 왼쪽 위 구석에 나가기, 오른쪽 아래 구석에 시작
// 가운데 덩어리: 위에 방 이름·초대코드, 가운데 자리 네 장, 아래에 안내 글과 말 개수 고르기
export function roomLayout({ scale, L, T, R, B, CL, CR, CH }) {
  const codeW = 228
  const titleW = Math.min(300, CR - CL - 2 * (codeW + 12))
  const y = T + 84 // 위쪽: 나가기, 현판(매화), 초대코드
  const startH = 76
  const startW = 220
  const gap = 10
  const w = Math.floor((CR - CL - gap * 3) / 4)
  // 자리 카드는 쓸 수 있는 높이의 80%까지만, 그리고 너무 길어지지 않게. 위아래 가운데에 둔다
  const room = B - y - startH - 10
  const seatH = Math.min(Math.round(room * 0.8), CH - 170)
  const seatY = y + Math.floor((room - seatH) / 2)
  // 아래 줄: [안내 말풍선] [말 개수 고르기] [시작]. 말 개수는 시작 버튼 바로 왼쪽
  const rowY = seatY + seatH + 10
  const rowRight = Math.min(CR, R - startW - 12)
  const piecesW = 250
  const piecesH = 56
  return {
    leave: box(L, T, LEAVE_W, tapSize(scale)),
    title: box((CL + CR - titleW) / 2, seatY - 84, titleW, 74),
    code: box(CR - codeW, seatY - 70, codeW, 54),
    seats: [0, 1, 2, 3].map((i) => box(CL + i * (w + gap), seatY, w, seatH)),
    hint: box(CL, rowY, rowRight - piecesW - 12 - CL, startH - 10),
    pieces: box(rowRight - piecesW, rowY, piecesW, piecesH),
    start: box(R - startW, B - startH, startW, startH),
  }
}

// 캐릭터 고르기 창: 제목, 캐릭터 두 줄, 닫기 버튼이 들어가는 크기로 화면 가운데에 띄운다
export function pickerBox({ T, B, CL, CR }) {
  const width = Math.min(CR - CL, 680)
  const height = Math.min(B - T, 320)
  return box((CL + CR - width) / 2, T + (B - T - height) / 2, width, height)
}
