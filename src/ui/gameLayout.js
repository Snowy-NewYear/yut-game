// 게임 화면의 자리 계산 (화면 크기 → 각 영역의 위치와 크기, px)
// 배치: [← 나가기] [정사각형 윷판] [설정 버튼] [조작부 (출발 대기 말은 윷 던지기 버튼 위)] / 맨 아래 플레이어 바
// 플레이어 바 높이를 먼저 빼고, 남은 자리에 윷판과 조작부를 맞춘다. 그래서 스크롤이 생기지 않는다.
// 화면(React)도 브라우저도 모르는 순수한 계산이라 자동 검사로 확인한다.
import { BOARD_W, BOARD_H, POINTS } from './boardLayout.js'
import { cornerPx } from './lobbyLayout.js'

const GAP = 6 // 영역 사이와 화면 가장자리 여백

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

  // 오른쪽 조작부: 플레이어 바 바로 위까지 세로를 다 쓴다
  const panelW = phone ? Math.round(Math.min(215, Math.max(170, width * 0.25))) : Math.max(200, Math.round(340 * k))
  const panelH = areaH
  const panel = { left: right - panelW, top, width: panelW, height: panelH }

  // 위쪽 버튼 두 개 (사용자 결정 2026-12-20: 모든 게임에서 설정은 왼쪽 위, 나가기는 오른쪽 위)
  // - 설정: 왼쪽 위 구석. 로비·대기실과 같은 크기
  // - 나가기: 오른쪽 조작부('내 차례' 판) 바로 왼쪽 위. 높이는 설정 버튼과 같고 폭은 문 그림과 "나가기" 글자가 들어가게
  const size = cornerPx(height)
  const settings = { left, top, width: size, height: size }
  const leaveW = Math.round(size * 2.3)
  const leave = { left: panel.left - GAP - leaveW, top, width: leaveW, height: size }

  // 윷판: 설정 버튼 오른쪽부터 나가기 버튼 왼쪽까지, 높이에 맞춘 정사각형. 남는 폭은 양쪽에 똑같이
  // 맨 윗줄 칸의 말은 칸보다 위로 솟아 있어서, 판 위쪽에 말 머리가 들어갈 자리(headroom)를 남긴다
  // (수정 요청 2026-12-20: 맨 위 칸의 말이 화면 위에서 잘림)
  const roomLeft = settings.left + settings.width + GAP
  const roomRight = leave.left - GAP
  const headroom = Math.round(areaH * 0.07)
  const boardH = Math.max(0, Math.floor(Math.min(areaH - headroom, ((roomRight - roomLeft) * BOARD_H) / BOARD_W)))
  const boardW = Math.floor((boardH * BOARD_W) / BOARD_H)
  const board = {
    left: roomLeft + Math.floor((roomRight - roomLeft - boardW) / 2),
    top: top + headroom + Math.floor((areaH - headroom - boardH) / 2),
    width: boardW,
    height: boardH,
  }

  // 조작부 안: 다섯 묶음을 위에서 아래로 같은 간격으로 놓는다
  //  ① 차례 + 남은 시간 막대  ② 나무판(윷가락)  ③ 모인 결과 칸들  ④ 출발 대기 말  ⑤ 게이지 + 윷 던지기 버튼(또는 안내 문구)
  // 나무판이 남는 자리를 가장 많이 가져가고(약 40%), 나머지 묶음은 정해진 높이다.
  // 나무판은 조작부 너비의 80%까지만: 낙으로 나간 가락이 오른쪽에 놓일 자리를 남긴다
  // PC에서는 화면 크기에 맞춰 줄과 버튼도 함께 커진다 (조작부가 길어진 만큼 빈 간격만 늘지 않게)
  const pc = (base, size) => Math.max(base, Math.round(size * k))
  const buttonHeight = phone ? 60 : pc(64, 96)
  const dot = Math.max(2, Math.round((buttonHeight * 3) / 82)) // 버튼 테두리의 도트 크기 (휴대폰 2, 큰 화면 3)
  const padY = small ? 10 : phone ? 12 : 34 // 조작부 위아래 안쪽 여백 합
  const head = small ? 18 : phone ? 22 : pc(34, 42) // 차례와 남은 시간 줄
  const timeBar = small ? 4 : phone ? 6 : pc(10, 12) // 남은 시간 막대
  const inner = small ? 3 : phone ? 4 : 6 // 묶음 안 간격
  const pool = small ? 26 : phone ? 30 : pc(44, 60) // 모인 결과 줄
  const dock = small ? 34 : phone ? 36 : pc(48, 66) // 출발 대기 줄
  const gauge = small ? 6 : phone ? 8 : 14 // 게이지 막대
  const minGap = small ? 4 : phone ? 5 : 14 // 묶음 사이 가장 작은 간격
  const status = head + inner + timeBar
  const action = gauge + inner + buttonHeight
  const fixed = padY + status + pool + dock + action + minGap * 4
  const matSize = Math.max(0, Math.min(Math.floor(panelW * 0.8), panelH - fixed))
  // 남는 높이는 묶음 사이 네 간격에 똑같이 나눈다
  const gap = Math.floor((panelH - padY - status - matSize - pool - dock - action) / 4)
  const parts = { padTop: Math.round(padY / 2), head, timeBar, inner, pool, dock, gauge, gap }

  // 완주 팻말: 완주할 수 있는 말을 골랐을 때만, 도착점(0번 칸, 윷판 오른쪽 아래) 바로 오른쪽에 작게 나온다.
  // 윷판 오른쪽 빈자리에 넣고, 자리가 모자라면 윷판 가장자리에 살짝 걸친다 (PC는 조금 더 크게)
  const finishW = small ? 44 : phone ? 52 : Math.min(104, Math.max(64, Math.round(96 * k)))
  const finishH = Math.round((finishW * 76) / 72)
  const boardRight = board.left + board.width
  const spare = roomRight - boardRight - GAP // 윷판 오른쪽 빈자리 폭
  const goalY = board.top + Math.round((POINTS[0].y * board.height) / BOARD_H) // 도착점 높이
  const finish = {
    left: spare >= finishW ? boardRight + GAP : roomRight - finishW,
    top: Math.min(areaBottom - finishH, Math.max(top, goalY - Math.round(finishH / 2))),
    width: finishW,
    height: finishH,
  }

  // 이모지 버튼: 조작부 바로 왼쪽 아래 (설정 버튼과 같은 크기). 고르는 창은 그 위로 열린다 (2개씩 세 줄).
  // 윷판과 조작부 사이의 빈자리라 윷판을 가리지 않는다. 이모지와 말풍선은 윷판 위의 말보다 작게 (사용자 결정 2026-12-26)
  const cell = phone ? 36 : 44 // 창에서 이모지 하나를 누르는 칸
  const frame = 16 // 창의 테두리와 안쪽 여백 (양쪽 합)
  const emojiButton = { left: panel.left - GAP - size, top: areaBottom - size, width: size, height: size }
  const pickerH = cell * 3 + frame
  const emoji = {
    button: emojiButton,
    picker: { left: panel.left - GAP - (cell * 2 + frame), top: emojiButton.top - 8 - pickerH, width: cell * 2 + frame, height: pickerH },
    cell,
    icon: phone ? 24 : 32, // 버튼과 창의 이모지 크기
    bubble: Math.min(phone ? 28 : 40, Math.floor((board.width * 64) / 588) - 1), // 말풍선 크기 (플레이어 바). 윷판 위의 말(윷판 588px에 64px)보다 늘 작게
  }

  // 완주한 말이 나가는 곳: 완주 팻말 가운데 (윷판 그림 좌표)
  const unit = BOARD_W / Math.max(1, boardW)
  const exit = {
    x: Math.round((finish.left + finish.width / 2 - board.left) * unit),
    y: Math.round((finish.top + finish.height / 2 - board.top) * unit),
  }

  // waitingBelow: "완주 대기 중" 글자를 도착점 칸 바로 아래(판 테두리)에 작게 쓸지 (PC). 휴대폰은 지금처럼 판 안쪽에
  return { bar, board, emoji, finish, leave, settings, panel, exit, buttonHeight, matSize, dockHeight: dock, parts, unit: dot, waitingBelow: !phone }
}
