// 게임 방법 창(TutorialDialog.jsx) 자동 검사
// 수정 요청 2026-12-20: 쪽수(1/5)와 쪽 점을 빼고, 위에 '게임 방법' 이름표와 '① 제목'
import { test, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import TutorialDialog from '../TutorialDialog.jsx'

const html = renderToStaticMarkup(<TutorialDialog character="rabbit" onClose={() => {}} />)

test('위에 게임 방법 이름표, 제목 앞에 동그라미 번호', () => {
  expect(html).toContain('tutorial-tag')
  expect(html).toContain('① 윷 던지기')
})

test('쪽수와 쪽 점은 없다', () => {
  expect(html).not.toContain('1/5')
  expect(html).not.toContain('tutorial-dots')
})

test('[다음]은 반짝이는 버튼이다', () => {
  expect(html).toContain('tutorial-next')
})
