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
  // phone: 휴대폰 가로처럼 실제 화면 높이가 낮은 화면 (휴대폰은 시안대로 작게, PC는 예전처럼 크게 그린다)
  const phone = height < 500
  // corner: 구석 버튼(설정 등)의 실제 화면 크기 px. 휴대폰은 다른 마을 게임과 같은 38, PC는 화면 높이에 맞춰 크게
  return { scale, W, H, L, T: edge('top'), R, B: Math.floor(H - edge('bottom')), CL, CR, CH: CENTER.h, phone, corner: cornerPx(height) }
}

// 설정 버튼은 연날리기 등 다른 마을 게임과 같은 실제 화면 38px. 맨 윗줄(이름표·게임 방법·마을로)도 이 높이에 맞춘다
const CORNER = 38

// 실제 화면에서 TAP(44px) 이상이 되는 높이 (그릴 크기 기준)
const tapSize = (scale) => Math.max(44, Math.ceil(TAP / scale))
// 구석 버튼의 실제 화면 크기 (px): 휴대폰 38, PC는 화면 높이의 7% (54~76)
export const cornerPx = (height) => (height < 500 ? CORNER : Math.min(76, Math.max(54, Math.round(height * 0.07))))
// 그 크기를 그릴 크기로 바꾼 값
const cornerSize = (scale, px = CORNER) => Math.ceil(px / scale)

const box = (left, top, width, height) => ({ left: Math.floor(left), top: Math.floor(top), width: Math.floor(width), height: Math.floor(height) })

// 이름표(기본 높이 44)를 키우는 배율: 휴대폰·PC 모두 이름표 높이가 맨 윗줄 버튼(설정·게임 방법·나가기) 높이와
// 같아지게 한다 (예전엔 PC에서 더 크게 키워서 버튼보다 높았다 → 위쪽 줄 세로 길이 통일, 수정 요청 2026-12-21)
const PLATE_H = 44
export function plateScale({ scale, corner }) {
  return cornerSize(scale, corner) / PLATE_H
}

// 맨 윗줄 버튼 글자 크기: 버튼 높이에 같은 비율로 (게임 방법·나가기 글자 크기를 맞춘다, 수정 요청 2026-12-21)
export const cornerFont = (height) => Math.round(height * 0.36)

// 로비: 보내 주신 로비 시안의 배치와 비율을 따른다 (시안 크기 × 1.1, 휴대폰 844×390 기준 그릴 크기)
// 왼쪽 무리(등불·현판·윷가락·캐릭터 네 마리)와 오른쪽 버튼 세 개를 한 덩어리로 화면 가운데에 둔다
// 맨 윗줄: 왼쪽 위 구석에 설정, 오른쪽 위 구석에 마을로 나가기(맵 안일 때), 그 왼쪽에 게임 방법 버튼과 이름표
// (사용자 결정 2026-12-20: 모든 게임에서 설정은 왼쪽 위, 나가기는 오른쪽 위)
// 왼쪽 무리 안의 자리: 무리 가운데(gx)와 꼭대기(gy)에서 떨어진 [x, y, 폭, 높이]
const GROUP = {
  logo: [-107, 0, 202, 87],
  lanterns: [[-151, 25, 36, 56], [104, 25, 36, 56]],
  tray: [-48, 186, 96, 96],
  stands: [[-120, 134, 70, 76], [-124, 222, 70, 76], [48, 142, 70, 76], [54, 222, 70, 76]],
  left: 151, // 왼쪽 등불 끝까지
  height: 300,
}
// 로비의 나가기 버튼 폭: 버튼 높이의 2.2배 (휴대폰에서 100 정도. PC에서는 커진 글자가 들어가게 같이 넓어진다)
const villageW = (corner) => Math.round(corner * 2.2)
// 오른쪽 버튼 세 개: 무리 가운데에서 dx만큼 오른쪽에서 시작한다
// 버튼은 예전(328×68)보다 15%쯤 작게, 예전 버튼 자리의 가운데에 둔다 (수정 요청 2026-12-22: 메뉴 버튼 크기 축소)
const BUTTONS = { w: 328, h: 68, gap: 32, dx: 234 } // 예전 버튼 자리 (왼쪽 무리와의 배치 기준)
const SMALL = { w: 280, h: 58 } // 실제로 그리는 버튼 크기
// village: 마을로 나가기 버튼이 있는지 (맵 안에서 열었을 때). 없으면 게임 방법 버튼이 오른쪽 끝에 붙는다
export function lobbyLayout(fit, { village = true } = {}) {
  const { scale, L, T, R, B, CL, CR, phone = true, corner: px } = fit
  const corner = cornerSize(scale, px)
  const top = T + Math.max(tapSize(scale), corner) // 맨 윗줄 아래부터 가운데 덩어리
  // 맨 윗줄: 설정 · … · 이름표 · 게임 방법 · 나가기 (로그인 버튼은 두지 않는다: 로그인은 마을 입구에서)
  // (사용자 결정 2026-12-20: 설정은 왼쪽 위, 나가기는 오른쪽 위. 게임 방법과 이름표는 나가기 왼쪽에 그대로)
  const settings = box(L, T, corner, corner)
  const exitW = villageW(corner)
  const exit = box(R - exitW, T, exitW, corner)
  // 게임 방법 버튼(책 그림 + "게임 방법" 글자): 나가기 버튼 바로 왼쪽(나가기가 없으면 오른쪽 끝). 높이는 설정 버튼과 같고 폭은 글자가 들어가게 3.2배
  const helpW = Math.round(corner * 3.2)
  const help = box((village ? exit.left - GAP : R) - helpW, T, helpW, corner)
  // 이름표: 게임 방법 버튼 왼쪽. 폭은 이름 아래 승률 글자(승률 62% · 8승 5패)가 들어가는 만큼 (PC에서는 이름표가 커진 만큼 더 왼쪽에서 시작)
  const NAME_W = 196
  const name = box(help.left - 10 - Math.ceil(NAME_W * plateScale(fit)), T, NAME_W, corner)
  const corners = {
    village: exit, // 나가기(마을로) (맵 안에서 열었을 때만 보인다)
    name,
    help,
    settings,
  }
  if (!phone) return { ...corners, ...pcLobby(fit, top) }
  const midY = (top + B) / 2
  const span = GROUP.left + BUTTONS.dx + BUTTONS.w
  const gx = (CL + CR) / 2 - span / 2 + GROUP.left
  const gy = midY - GROUP.height / 2
  const at = ([x, y, w, h]) => box(gx + x, gy + y, w, h)
  // 버튼 높이는 줄여도 누르는 크기(실제 화면 44px)보다 작아지지 않게
  const bh = Math.max(SMALL.h, tapSize(scale))
  const stackH = bh * 3 + BUTTONS.gap * 2
  const bx = gx + BUTTONS.dx + (BUTTONS.w - SMALL.w) / 2 // 예전 버튼 자리의 가로 가운데
  return {
    ...corners,
    logo: at(GROUP.logo),
    lanterns: GROUP.lanterns.map(at),
    tray: at(GROUP.tray),
    stands: GROUP.stands.map(at),
    buttons: [0, 1, 2].map((i) => box(bx, midY - stackH / 2 + i * (bh + BUTTONS.gap), SMALL.w, bh)),
  }
}

// PC(큰 화면) 로비 가운데: 예전 로비 배치 그대로 (왼쪽에 큰 현판·등불·윷가락·캐릭터, 오른쪽에 버튼 세 개)
const BUTTON_GAP = 28 // 버튼 사이: 위에 쌓인 눈과 아래 그림자가 닿지 않게
const LANTERN = { w: 50, h: 80, gap: 12 } // 현판 옆 등불 (등불과 현판 사이 gap)
function pcLobby({ B, CL, CR, CH }, top) {
  // 가운데 덩어리: 너무 길어지지 않게 높이를 정하고 위아래 가운데에 둔다
  const area = Math.min(B - top, CH - 70)
  const y = top + Math.floor((B - top - area) / 2)
  // 예전 버튼 자리(폭 330·높이 80까지): 왼쪽 무리의 배치는 이 자리를 기준으로 그대로 둔다
  const bw = Math.min(330, (CR - CL) * 0.4)
  const bh = Math.min(80, (area - 8 - BUTTON_GAP * 2) / 3)
  const bx = CR - Math.floor(bw)
  // 실제 버튼은 15%쯤 작게(폭 280·높이 64까지) 해서 예전 자리의 가운데에 둔다 (수정 요청 2026-12-22: 메뉴 버튼 크기 축소)
  const sw = Math.min(280, bw)
  const sh = Math.min(64, bh)
  const stackMid = y + 8 + (Math.floor(bh) * 3 + BUTTON_GAP * 2) / 2
  const sTop = stackMid - (Math.floor(sh) * 3 + BUTTON_GAP * 2) / 2
  const sx = bx + (bw - sw) / 2
  const leftW = bx - CL - 24
  const leftMid = CL + leftW / 2
  const logoW = Math.min(400, leftW - 2 * (LANTERN.w + LANTERN.gap))
  const logoH = Math.min(150, area * 0.38)
  const logoX = leftMid - logoW / 2
  const lanternH = Math.min(LANTERN.h, Math.round(logoH * 0.55))
  const lanternW = Math.round((lanternH * LANTERN.w) / LANTERN.h)
  const lanternY = y + Math.round(logoH * 0.3)
  const tray = Math.floor(Math.min(220, area - logoH - 12, leftW / 1.92))
  const trayX = leftMid - tray / 2
  const trayY = y + logoH + 10
  const standW = Math.round(tray * 0.42)
  const standH = Math.round(tray * 0.46)
  const standGap = Math.round(tray * 0.04)
  const stand = (side, row) =>
    box(side ? trayX + tray + standGap : trayX - standGap - standW, trayY + Math.round(tray * (row ? 0.52 : 0.06)), standW, standH)
  return {
    logo: box(logoX, y, logoW, logoH),
    lanterns: [box(logoX - LANTERN.gap - lanternW, lanternY, lanternW, lanternH), box(logoX + logoW + LANTERN.gap + 1, lanternY, lanternW, lanternH)],
    tray: box(trayX, trayY, tray, tray),
    stands: [stand(0, 0), stand(0, 1), stand(1, 0), stand(1, 1)],
    buttons: [0, 1, 2].map((i) => box(sx, sTop + i * (Math.floor(sh) + BUTTON_GAP), sw, sh)),
  }
}

// 대기실: 화면을 세 칸으로 나눈다 (보내 주신 대기실 시안)
// 위: 왼쪽 위 구석에 설정과 초대코드(복사 버튼), 가운데 방 이름, 오른쪽 위 구석에 로비로 나가기 (사용자 결정 2026-12-20)
// 가운데: 자리 네 장 / 아래: 패널 하나에 [안내 글 | 말 개수 고르기 | 시작]
const ROOM = { titleW: 250, titleH: 66, codeW: 200, codeH: 46, panelH: 82, startW: 190, startH: 60, piecesW: 250, piecesH: 52, pad: 14, seatGap: 12 }
const ROOM_LEAVE_W = 100 // 나가기 버튼 폭 (로비의 나가기와 같은 폭)
export function roomLayout({ scale, L, T, R, B, CL, CR, CH, corner: px }) {
  const corner = cornerSize(scale, px)
  const codeH = Math.max(ROOM.codeH, corner) // 로비로·초대코드 칸 높이: 설정 버튼보다 작지 않게
  const rowH = Math.max(ROOM.titleH, codeH) // 위쪽 줄 높이
  const rowMid = T + rowH / 2 // 위쪽 줄의 세로 가운데: 셋의 가운데를 맞춘다
  const panel = box(CL, B - ROOM.panelH, CR - CL, ROOM.panelH)
  const seatW = Math.floor((CR - CL - ROOM.seatGap * 3) / 4)
  // 자리 카드: 큰 화면에서 위아래로 길게 늘어나지 않게 높이를 제한하고, 남는 자리에서 위아래 가운데에 둔다
  const room = panel.top - 14 - (T + rowH + 6)
  const seatH = Math.min(room, CH - 150)
  const seatTop = T + rowH + 6 + Math.floor((room - seatH) / 2)
  const midY = panel.top + ROOM.panelH / 2
  const start = box(panel.left + panel.width - ROOM.pad - ROOM.startW, midY - ROOM.startH / 2, ROOM.startW, ROOM.startH)
  const pieces = box(start.left - 24 - ROOM.piecesW, midY - ROOM.piecesH / 2, ROOM.piecesW, ROOM.piecesH)
  const title = box((CL + CR - ROOM.titleW) / 2, rowMid - ROOM.titleH / 2, ROOM.titleW, ROOM.titleH)
  // 초대코드 칸: 좁은 휴대폰에서는 방 이름 간판에 닿지 않게 줄인다 (줄면 화면에서 "초대코드" 글자를 뺀다)
  const codeLeft = L + corner + GAP
  const codeW = Math.min(ROOM.codeW, title.left - GAP - codeLeft)
  return {
    leave: box(R - ROOM_LEAVE_W, rowMid - codeH / 2, ROOM_LEAVE_W, codeH), // 나가기(로비로)
    code: box(codeLeft, rowMid - codeH / 2, codeW, codeH),
    title,
    settings: box(L, rowMid - corner / 2, corner, corner),
    seats: [0, 1, 2, 3].map((i) => box(CL + i * (seatW + ROOM.seatGap), seatTop, seatW, seatH)),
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
