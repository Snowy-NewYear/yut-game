// 게임 화면의 자리 계산 (화면 크기 → 각 영역의 위치와 크기, px)
// 보내 주신 게임 화면 그림(1440×810)의 배치를 따른다: 왼쪽 윷판 | 완주 팻말과 출발 대기 | 오른쪽 조작부 | 맨 아래 플레이어 바
// 플레이어 바 높이를 먼저 빼고, 남은 자리에 윷판과 조작부를 맞춘다. 그래서 스크롤이 생기지 않는다.
// 화면(React)도 브라우저도 모르는 순수한 계산이라 자동 검사로 확인한다.
import { BOARD_W, BOARD_H } from './boardLayout.js'

const GAP = 6 // 영역 사이와 화면 가장자리 여백
export const GAUGE_H = 18 // 게이지 막대 자리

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

  // 맨 아래 플레이어 바
  const barH = Math.max(38, pick(38, 42, 76))
  const bar = { left, top: height - s.bottom - GAP - barH, width: right - left, height: barH }
  const areaBottom = bar.top - GAP
  const areaH = areaBottom - top // 윷판과 조작부가 쓸 높이

  // 오른쪽 조작부: PC에서는 그림처럼 아래를 조금 비운다
  const panelW = phone ? Math.round(Math.min(200, Math.max(150, width * 0.23))) : Math.max(200, Math.round(340 * k))
  const panelH = phone ? areaH : Math.min(areaH, Math.max(400, Math.round(588 * k)))
  const panel = { left: right - panelW, top, width: panelW, height: panelH }

  // 조작부 왼쪽 세로줄: 위에 나가기, 아래에 출발 대기, 그 위에 완주 팻말(완주할 수 있을 때만 보인다)
  const homeW = pick(72, 80, 146)
  const homeH = pick(76, 84, 152)
  const homeLeft = panel.left - GAP - homeW
  const lift = phone ? 0 : Math.round(34 * k) // 그림처럼 바닥에서 조금 띄운다
  const home = { left: homeLeft, top: areaBottom - lift - homeH, width: homeW, height: homeH }
  const finish = { left: homeLeft, top: home.top - GAP - homeH, width: homeW, height: homeH }
  const leaveW = Math.max(104, pick(104, 104, 148))
  const leaveH = Math.max(44, pick(44, 44, 54))
  const leave = { left: homeLeft + homeW - leaveW, top, width: leaveW, height: leaveH }

  // 윷판: 남은 자리에 맞춘다. 왼쪽 노치 자리에는 판의 테두리만 조금 걸친다 (칸은 걸치지 않는다)
  const maxH = areaH - leaveH - GAP
  const roomRight = homeLeft - GAP
  const maxW = phone ? Infinity : BOARD_W * k // PC에서는 그림과 같은 크기까지만
  const fit = (boardLeft) => Math.min(roomRight - boardLeft, (maxH * BOARD_W) / BOARD_H, maxW)
  const overhang = Math.min(Math.max(0, s.left), Math.round(fit(left) * 0.08))
  const boardW = Math.max(0, Math.floor(fit(left - overhang)))
  const boardH = Math.floor((boardW * BOARD_H) / BOARD_W)
  const spare = roomRight - (left - overhang) - boardW // 남는 폭은 양쪽에 똑같이
  const board = {
    left: left - overhang + Math.floor(spare / 2),
    top: areaBottom - Math.min(lift, maxH - boardH) - boardH,
    width: boardW,
    height: boardH,
  }

  // 완주한 말이 나가는 곳: 완주 팻말 가운데 (윷판 그림 좌표)
  const unit = BOARD_W / Math.max(1, boardW)
  const exit = {
    x: Math.round((finish.left + finish.width / 2 - board.left) * unit),
    y: Math.round((finish.top + finish.height / 2 - board.top) * unit),
  }

  // 조작부 안: 둘레 여백 + 차례 + 결과 + 멍석 + 게이지 + 버튼 + 간격 20
  // 멍석은 조작부 너비의 80%까지만: 낙으로 나간 가락이 오른쪽에 놓일 자리를 남긴다
  const buttonHeight = phone ? 60 : Math.max(64, Math.round(82 * k))
  const dot = Math.max(2, Math.round((buttonHeight * 3) / 82)) // 판 테두리의 도트 크기 (휴대폰 2, 큰 화면 3)
  const matSize = Math.max(0, Math.min(Math.floor(panelW * 0.8), panelH - (phone ? 18 + 22 + 34 : 34 + 34 + 44) - GAUGE_H - buttonHeight - 20))

  return { bar, board, finish, home, leave, panel, exit, buttonHeight, matSize, unit: dot }
}
