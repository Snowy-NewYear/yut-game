// 실제 Supabase 저장소가 전적 표에서 윷놀이 기록(game = 'yut')만 읽는지 검사
// (Supabase 도구를 가짜로 바꿔서, 어떤 요청을 만드는지만 본다)
import { test, expect, vi } from 'vitest'

const calls = [] // 가짜 도구가 받은 요청 [이름, 값]
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => {
    // from().select().eq().in() 처럼 이어 부르는 모양을 흉내 낸다. 마지막에 await하면 빈 결과
    const chain = {}
    for (const name of ['from', 'select', 'eq', 'in', 'insert']) {
      chain[name] = (...args) => {
        calls.push([name, ...args])
        return chain
      }
    }
    chain.then = (ok) => ok({ data: [], error: null })
    return chain
  },
}))

const { createSupabaseStore } = await import('../store.js')

test('승·패는 윷놀이 기록(game = yut)만 센다 (같은 표의 썰매 기록은 빼고)', async () => {
  const s = createSupabaseStore({ url: 'https://x.supabase.co', serviceKey: 'k' })
  await s.getRecords(['u1'])
  expect(calls).toContainEqual(['eq', 'game', 'yut'])
})
