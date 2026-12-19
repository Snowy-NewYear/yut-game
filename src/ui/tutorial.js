// 윷놀이 게임 방법 (튜토리얼): 로비 오른쪽 위 "게임 방법" 버튼으로 (처음엔 왼쪽 위 ? 버튼이었다) 열고, 처음 온 사람에게는 로비에서 한 번 저절로 보여 준다
// (사용자 피드백 2026-12-18: "시작 튜토리얼 만들기 (왼쪽 위에 ? 버튼)")
// 쪽마다 { title, pic, lines }. pic은 TutorialDialog.jsx가 그리는 작은 그림 이름
export const TUTORIAL_PAGES = [
  {
    title: '윷 던지기',
    pic: 'sticks',
    lines: ['[윷 던지기]를 누르고 있다가 떼면 던져요', '도·개·걸·윷·모만큼 앞으로, 빽도는 뒤로 한 칸', '윷이나 모가 나오면 한 번 더 던져요'],
  },
  {
    title: '말 옮기기',
    pic: 'move',
    lines: ['반짝이는 말을 누르면 갈 수 있는 곳에', '반투명한 말이 미리 서요. 그 말을 누르면 이동!', '판 밖을 누르면 고른 것을 취소해요'],
  },
  {
    title: '잡기와 업기',
    pic: 'catch',
    lines: ['상대 말이 있는 칸에 서면 잡아요 (한 번 더 던지기)', '내 말이 있는 칸에 서면 업어서 함께 움직여요', '업힌 말 위에는 ×2처럼 개수가 보여요'],
  },
  {
    title: '지름길',
    pic: 'board',
    lines: ['모서리 칸이나 가운데 칸에 딱 멈추면', '다음에 대각선 지름길로 갈 수 있어요', '갈 수 있는 길에 반투명한 말이 모두 보여요'],
  },
  {
    title: '완주와 승리',
    pic: 'finish',
    lines: ['출발점을 지나쳐야 완주예요', '딱 맞게 도착하면 "완주 대기 중"으로 기다려요', '내 말을 모두 먼저 완주시키면 승리!'],
  },
]

const KEY = 'yut.tutorialSeen'

// 게임 방법을 이미 본 적 있는지 (저장소를 못 쓰면 본 것으로 친다: 매번 저절로 뜨지 않게)
export function tutorialSeen(storage = globalThis.localStorage) {
  try {
    return storage.getItem(KEY) === '1'
  } catch {
    return true
  }
}

// 게임 방법을 봤다고 적어 둔다
export function markTutorialSeen(storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, '1')
  } catch {
    // 저장할 수 없는 브라우저면 그냥 넘어간다
  }
}

// 쪽 넘기기: 처음 쪽에서 이전, 마지막 쪽에서 다음은 그대로
export const turnPage = (page, step) => Math.min(TUTORIAL_PAGES.length - 1, Math.max(0, page + step))
