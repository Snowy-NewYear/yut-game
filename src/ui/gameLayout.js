// 게임 화면의 자리 계산 (화면 크기 → 각 영역의 위치와 크기, px)
// 휴대폰: 보내 주신 게임 화면 시안을 따른다: 왼쪽 윷판 | 오른쪽 조작부(출발 대기 말 포함) | 맨 아래 플레이어 바
// PC(큰 화면): 예전 배치 그대로: 윷판 | 완주 팻말과 출발 대기 상자 | 조작부 | 플레이어 바
// 둘 다 왼쪽 위 구석에 설정 버튼
// 플레이어 바 높이를 먼저 빼고, 남은 자리에 윷판과 조작부를 맞춘다. 그래서 스크롤이 생기지 않는다.
// 화면(React)도 브라우저도 모르는 순수한 계산이라 자동 검사로 확인한다.
import { BOARD_W, BOARD_H } from './boardLayout.js'
import { cornerPx } from './lobbyLayout.js'

const GAP = 6 // 영역 사이와 화면 가장자리 여백
export const GAUGE_H = 18 // 게이지 막대 자리
export const SETTINGS = 38 // 설정 버튼: 다른 마을 게임과 같은 38px

// safe: 노치처럼 피해야 하는 가장자리 폭
export function gameLayout({ width, height, safe = {} }) {
  const s = { left: 0, right: 0, top: 0, bottom: 0, ...safe }
  const phone = height < 500 // 휴대폰 가로
  const small = height < 350 // 작은 휴대폰이거나 주소창이 보일 때
  const k = Math.min(width / 1440, height / 810) // 그림 크기 → 이 화면 크기
  const pick = (a, b, c) => (small ? a : phone ? b : Math.round(c * k))

  const left = s.left + GAP
  const right = width - s.right - GAP
  const top = s.top + GAP

  // 맨 아래 플레이어 바: 휴대폰에서도 이름과 완주 수를 한 줄로 크게
  const barH = Math.max(40, pick(40, 46, 76))
  const bar = { left, top: height - s.bottom - GAP - barH, width: right - left, height: barH }
  const areaBottom = bar.top - GAP
  const areaH = areaBottom - top // 윷판과 조작부가 쓸 높이

  // 오른쪽 조작부 (출발 대기 말까지 안에 넣는다): PC에서는 그림처럼 아래를 조금 비운다
  const panelW = phone ? Math.round(Math.min(215, Math.max(170, width * 0.25))) : Math.max(200, Math.round(340 * k))
  const panelH = phone ? areaH : Math.min(areaH, Math.max(400, Math.round(588 * k)))
  const panel = { left: right - panelW, top, width: panelW, height: panelH }

  // 설정 버튼: 왼쪽 위 구석 (오른쪽 윷 던지는 자리와 겹치지 않게). 윷판 그림의 빈 왼쪽 위 모서리에 놓인다
  const settingsSize = cornerPx(height) // 로비·대기실과 같은 크기 (휴대폰 38, PC는 화면 높이의 7%)
  const settings = { left, top, width: settingsSize, height: settingsSize }

  if (!phone) return pcLayout({ s, k, left, right, top, areaBottom, areaH, bar, panel, panelW, panelH, settings })

  // 윷판: 조작부 왼쪽을 다 쓴다. 왼쪽 노치 자리에는 판의 테두리만 조금 걸친다 (칸은 걸치지 않는다)
  const lift = phone ? 0 : Math.round(34 * k) // 그림처럼 바닥에서 조금 띄운다
  const roomRight = panel.left - GAP
  const maxW = phone ? Infinity : BOARD_W * k // PC에서는 그림과 같은 크기까지만
  const fit = (boardLeft) => Math.min(roomRight - boardLeft, (areaH * BOARD_W) / BOARD_H, maxW)
  const overhang = Math.min(Math.max(0, s.left), Math.round(fit(left) * 0.08))
  const boardW = Math.max(0, Math.floor(fit(left - overhang)))
  const boardH = Math.floor((boardW * BOARD_H) / BOARD_W)
  const spare = roomRight - (left - overhang) - boardW // 남는 폭은 양쪽에 똑같이
  const board = {
    left: left - overhang + Math.floor(spare / 2),
    top: areaBottom - Math.min(lift, areaH - boardH) - boardH,
    width: boardW,
    height: boardH,
  }

  // 조작부 안: 둘레 여백 + 차례 + 남은 시간 막대 + (모인 결과) + 나무판 + 출발 대기 + 게이지 + 버튼 + 간격
  // 휴대폰에서는 모인 결과를 나무판 위쪽에 겹쳐 보여 준다 (App.css)
  // 나무판은 조작부 너비의 80%까지만: 낙으로 나간 가락이 오른쪽에 놓일 자리를 남긴다
  const buttonHeight = phone ? 60 : Math.max(64, Math.round(82 * k))
  const dot = Math.max(2, Math.round((buttonHeight * 3) / 82)) // 판 테두리의 도트 크기 (휴대폰 2, 큰 화면 3)
  const head = phone ? (small ? 20 : 22) : 34 // 차례와 남은 시간 줄
  const timeBar = phone ? (small ? 6 : 8) : 10 // 남은 시간 막대
  const pool = phone ? 0 : 34 // 모인 결과 줄
  const dock = phone ? (small ? 34 : 40) : 48 // 출발 대기 줄
  const gaps = phone ? (small ? 18 : 24) : 28
  const fixed = 18 + head + timeBar + pool + dock + gaps
  const matSize = Math.max(0, Math.min(Math.floor(panelW * 0.8), panelH - fixed - GAUGE_H - buttonHeight))

  // 완주 팻말: 완주할 수 있는 말을 골랐을 때만 나무판 위에 겹쳐 보인다 (그때는 윷가락을 볼 일이 없다)
  const matTop = panel.top + 10 + head + timeBar + pool + (phone ? (small ? 6 : 8) : 12)
  const finishH = Math.max(44, Math.round(matSize * 0.8))
  const finishW = Math.round((finishH * 72) / 76)
  const finish = { left: panel.left + Math.round((panelW - finishW) / 2), top: matTop + Math.round((matSize - finishH) / 2), width: finishW, height: finishH }

  // 완주한 말이 나가는 곳: 완주 팻말 가운데 (윷판 그림 좌표)
  const unit = BOARD_W / Math.max(1, boardW)
  const exit = {
    x: Math.round((finish.left + finish.width / 2 - board.left) * unit),
    y: Math.round((finish.top + finish.height / 2 - board.top) * unit),
  }

  return { bar, board, finish, settings, panel, exit, buttonHeight, matSize, dockHeight: dock, unit: dot }
}

// PC(큰 화면) 배치: 예전 게임 화면과 같다. 조작부 왼쪽 세로줄에 완주 팻말(위)과 출발 대기 상자(아래)
function pcLayout({ s, k, left, top, areaBottom, areaH, bar, panel, panelW, panelH, settings }) {
  const homeW = Math.round(146 * k)
  const homeH = Math.round(152 * k)
  const homeLeft = panel.left - GAP - homeW
  const lift = Math.round(34 * k) // 그림처럼 바닥에서 조금 띄운다
  const home = { left: homeLeft, top: areaBottom - lift - homeH, width: homeW, height: homeH }
  const finish = { left: homeLeft, top: home.top - GAP - homeH, width: homeW, height: homeH }

  // 윷판: 남은 자리에 맞춘다 (그림과 같은 크기까지만). 위쪽은 설정 버튼 자리를 남긴다
  const maxH = areaH - settings.height - GAP
  const roomRight = homeLeft - GAP
  const fit = (boardLeft) => Math.min(roomRight - boardLeft, (maxH * BOARD_W) / BOARD_H, BOARD_W * k)
  const overhang = Math.min(Math.max(0, s.left), Math.round(fit(left) * 0.08))
  const boardW = Math.max(0, Math.floor(fit(left - overhang)))
  const boardH = Math.floor((boardW * BOARD_H) / BOARD_W)
  const spare = roomRight - (left - overhang) - boardW
  const board = {
    left: left - overhang + Math.floor(spare / 2),
    top: areaBottom - Math.min(lift, maxH - boardH) - boardH,
    width: boardW,
    height: boardH,
  }

  const unit = BOARD_W / Math.max(1, boardW)
  const exit = {
    x: Math.round((finish.left + finish.width / 2 - board.left) * unit),
    y: Math.round((finish.top + finish.height / 2 - board.top) * unit),
  }

  // 조작부 안: 둘레 여백 + 차례 + 남은 시간 막대 + 결과 + 나무판 + 게이지 + 버튼 + 간격
  const buttonHeight = Math.max(64, Math.round(82 * k))
  const dot = Math.max(2, Math.round((buttonHeight * 3) / 82))
  const matSize = Math.max(0, Math.min(Math.floor(panelW * 0.8), panelH - (34 + 34 + 10 + 44) - GAUGE_H - buttonHeight - 24))

  return { bar, board, finish, home, settings, panel, exit, buttonHeight, matSize, unit: dot }
}
