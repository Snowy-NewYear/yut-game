// 로비, 대기실의 자리 계산 (화면 크기 → 각 부분의 위치와 크기)
// 휴대폰 가로(844×390)를 기준으로 짜고, 휴대폰에서는 조금 줄이고 PC처럼 큰 화면에서는 조금만 키워서(scale) 보여 준다.
// 구석 버튼(이름표·로그인·설정·초대코드)은 화면 구석에 붙고, 나머지는 가운데 덩어리(CL~CR)에 모인다.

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

// 왼쪽 위 구석 버튼(로비의 마을로)의 폭
const LEAVE_W = 120
// 설정 버튼은 연날리기 등 다른 마을 게임과 같은 실제 화면 38px. 맨 윗줄(이름표·마을로·로그인)도 이 높이에 맞춘다
const CORNER = 38

// 실제 화면에서 TAP(44px) 이상이 되는 높이 (그릴 크기 기준)
const tapSize = (scale) => Math.max(44, Math.ceil(TAP / scale))
// 실제 화면에서 38px가 되는 크기 (그릴 크기 기준)
const cornerSize = (scale) => Math.ceil(CORNER / scale)

const box = (left, top, width, height) => ({ left: Math.floor(left), top: Math.floor(top), width: Math.floor(width), height: Math.floor(height) })

// 로비: 보내 주신 로비 시안의 배치와 비율을 따른다 (시안 크기 × 1.1, 휴대폰 844×390 기준 그릴 크기)
// 왼쪽 무리(등불·현판·윷가락·캐릭터 네 마리)와 오른쪽 버튼 세 개를 한 덩어리로 화면 가운데에 둔다
// 맨 윗줄: 왼쪽 위 구석에 (마을로) · 이름표, 오른쪽 위 구석에 설정, 그 왼쪽에 로그인
// village: 맵(눈꽃마을) 안에서 열렸으면 왼쪽 위 구석에 "마을로" 버튼 자리를 만들고 이름표를 그만큼 오른쪽으로 민다
// 왼쪽 무리 안의 자리: 무리 가운데(gx)와 꼭대기(gy)에서 떨어진 [x, y, 폭, 높이]
const GROUP = {
  logo: [-107, 0, 202, 87],
  lanterns: [[-151, 25, 36, 56], [104, 25, 36, 56]],
  tray: [-48, 186, 96, 96],
  stands: [[-120, 134, 70, 76], [-124, 222, 70, 76], [48, 142, 70, 76], [54, 222, 70, 76]],
  left: 151, // 왼쪽 등불 끝까지
  height: 300,
}
// 오른쪽 버튼 세 개: 무리 가운데에서 dx만큼 오른쪽에서 시작한다
const BUTTONS = { w: 328, h: 68, gap: 32, dx: 234 }
export function lobbyLayout({ scale, L, T, R, B, CL, CR }, { village = false } = {}) {
  const corner = cornerSize(scale)
  const top = T + tapSize(scale) // 맨 윗줄 아래부터 가운데 덩어리
  const midY = (top + B) / 2
  const span = GROUP.left + BUTTONS.dx + BUTTONS.w
  const gx = (CL + CR) / 2 - span / 2 + GROUP.left
  const gy = midY - GROUP.height / 2
  const at = ([x, y, w, h]) => box(gx + x, gy + y, w, h)
  const stackH = BUTTONS.h * 3 + BUTTONS.gap * 2
  const nameX = village ? L + LEAVE_W + GAP : L
  return {
    ...(village && { village: box(L, T, LEAVE_W, corner) }),
    name: box(nameX, T, 160, corner),
    login: box(R - corner - GAP - 268, T, 268, corner),
    settings: box(R - corner, T, corner, corner),
    logo: at(GROUP.logo),
    lanterns: GROUP.lanterns.map(at),
    tray: at(GROUP.tray),
    stands: GROUP.stands.map(at),
    buttons: [0, 1, 2].map((i) => box(gx + BUTTONS.dx, midY - stackH / 2 + i * (BUTTONS.h + BUTTONS.gap), BUTTONS.w, BUTTONS.h)),
  }
}

// 대기실: 화면을 세 칸으로 나눈다 (보내 주신 대기실 시안)
// 위: 왼쪽 위 구석에 초대코드(복사 버튼), 가운데 방 이름, 오른쪽 위 구석에 설정 (나가기는 설정 창 안에)
// 가운데: 자리 네 장 / 아래: 패널 하나에 [안내 글 | 말 개수 고르기 | 시작]
const ROOM = { titleW: 250, titleH: 66, codeW: 200, codeH: 46, panelH: 82, startW: 190, startH: 60, piecesW: 250, piecesH: 52, pad: 14, seatGap: 12 }
export function roomLayout({ scale, L, T, R, B, CL, CR }) {
  const corner = cornerSize(scale)
  const rowMid = T + ROOM.titleH / 2 // 위쪽 줄의 세로 가운데: 셋의 가운데를 맞춘다
  const panel = box(CL, B - ROOM.panelH, CR - CL, ROOM.panelH)
  const seatTop = T + ROOM.titleH + 6
  const seatW = Math.floor((CR - CL - ROOM.seatGap * 3) / 4)
  const midY = panel.top + ROOM.panelH / 2
  const start = box(panel.left + panel.width - ROOM.pad - ROOM.startW, midY - ROOM.startH / 2, ROOM.startW, ROOM.startH)
  const pieces = box(start.left - 24 - ROOM.piecesW, midY - ROOM.piecesH / 2, ROOM.piecesW, ROOM.piecesH)
  return {
    code: box(L, rowMid - ROOM.codeH / 2, ROOM.codeW, ROOM.codeH), // 휴대폰에서 설정 버튼과 거의 같은 높이
    title: box((CL + CR - ROOM.titleW) / 2, T, ROOM.titleW, ROOM.titleH),
    settings: box(R - corner, rowMid - corner / 2, corner, corner),
    seats: [0, 1, 2, 3].map((i) => box(CL + i * (seatW + ROOM.seatGap), seatTop, seatW, panel.top - 14 - seatTop)),
    panel,
    hint: box(panel.left + ROOM.pad, panel.top + 6, pieces.left - 24 - panel.left - ROOM.pad, ROOM.panelH - 12),
    pieces,
    start,
  }
}

// 캐릭터 고르기 창: 제목, 캐릭터 두 줄, 닫기 버튼이 들어가는 크기로 화면 가운데에 띄운다
export function pickerBox({ T, B, CL, CR }) {
  const width = Math.min(CR - CL, 680)
  const height = Math.min(B - T, 320)
  return box((CL + CR - width) / 2, T + (B - T - height) / 2, width, height)
}
