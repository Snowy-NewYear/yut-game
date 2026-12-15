-- 승률 랭킹 (눈꽃마을 "실시간 랭킹" 게시판의 윷놀이·썰매 탭)
-- Supabase 대시보드 → SQL Editor → New query 에 이 내용을 모두 붙여 넣고 Run.
-- 여러 번 실행해도 괜찮다. 먼저 schema.sql(윷놀이 표)이 실행되어 있어야 한다.
-- 설계: docs/superpowers/specs/2026-12-15-ranking-design.md

-- ───────── 1. 전적 표(game_results)에 "어느 게임인지" 칸 ─────────
-- 지금까지의 기록과 칸을 비워 둔 새 기록은 모두 윷놀이('yut')가 된다.
-- 썰매('pond')는 나중에 온라인 썰매 서버가 직접 적어 넣는다.
alter table public.game_results add column if not exists game text not null default 'yut';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'game_results_game_check') then
    alter table public.game_results add constraint game_results_game_check check (game in ('yut', 'pond'));
  end if;
end $$;

create index if not exists game_results_game_idx on public.game_results (game);

-- ───────── 2. 게시판용 읽기 창구 sv_winrate(게임) ─────────
-- 전적 표는 서버만 읽을 수 있으므로, 이 함수가 대신 읽어서 "닉네임·승 수·판 수·내 줄인지"만 알려 준다.
-- 계정 id는 밖으로 내보내지 않는다. 본인인지는 로그인 정보(auth.uid())와 비교한 결과(me)로만 알려 준다.
-- security definer: 함수를 만든 사람(관리자) 권한으로 표를 읽는다.
-- 정렬: 승률 높은 순 → 판 수 많은 순 → 닉네임 순. 5판 미만 걸러내기는 게시판이 한다(내 줄은 보여 줘야 해서).
create or replace function public.sv_winrate(p_game text)
returns table (nick text, wins integer, plays integer, me boolean)
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(p.nickname, '마을 친구') as nick,
         (count(*) filter (where r.won))::int as wins,
         count(*)::int as plays,
         coalesce(r.user_id = auth.uid(), false) as me
  from public.game_results r
  left join public.profiles p on p.id = r.user_id
  where r.game = p_game
  group by r.user_id, p.nickname
  order by (count(*) filter (where r.won))::numeric / count(*) desc,
           count(*) desc,
           coalesce(p.nickname, '마을 친구')
  limit 3000;
$$;

-- 손님(공개 키)과 로그인한 사람 모두 이 함수만 부를 수 있다 (표 자체는 여전히 막혀 있다)
revoke all on function public.sv_winrate(text) from public;
grant execute on function public.sv_winrate(text) to anon, authenticated;
