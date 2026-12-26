-- 관리자 계정 1단계 (맵 · 풍등 만들기)
-- Supabase → SQL Editor에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮다 (승인을 기다리는 글을 건드리지 않는다).
-- 이것만 실행하면 아직 관리자는 없다. 그다음 admin-register.sql로 관리자 계정을 등록한다.
-- 풍등의 예전 공용 암호는 그대로 둔다. 새 화면이 올라간 뒤 admin-lock.sql로 없앤다.

begin;

-- 1) 관리자 목록. 화면에서는 "내가 관리자인지"만 알 수 있고, 등록·삭제는 SQL Editor에서만 한다
create table if not exists public.sv_admins (user_id uuid primary key);
alter table public.sv_admins enable row level security;
revoke all on public.sv_admins from anon, authenticated;
grant select on public.sv_admins to authenticated;
drop policy if exists "admins see self" on public.sv_admins;
create policy "admins see self" on public.sv_admins for select using (auth.uid() = user_id);

create or replace function public.sv_is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.sv_admins where user_id = auth.uid()) $$;
grant execute on function public.sv_is_admin() to anon, authenticated;

-- 2) 동물 자랑 승인제
-- 승인 칸(status)을 처음 만들 때만 그전 글을 공개로 둔다. 이미 있으면 기다리는 글은 그대로 기다린다
alter table public.sv_board add column if not exists user_id uuid default auth.uid();
do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'sv_board' and column_name = 'status') then
    alter table public.sv_board add column status text not null default 'wait';
    update public.sv_board set status = 'ok' where kind = 'pet';
  end if;
end $$;

-- 보기: 승인된 글 + 내 글 + 관리자 / 쓰기: 승인 대기로만 / 승인·반려·삭제: 관리자
drop policy if exists "board read pet" on public.sv_board;
create policy "board read pet" on public.sv_board for select
  using ((kind = 'pet' and (status = 'ok' or auth.uid() = user_id)) or public.sv_is_admin());
drop policy if exists "board write" on public.sv_board;
create policy "board write" on public.sv_board for insert with check (status = 'wait');
drop policy if exists "board admin update" on public.sv_board;
create policy "board admin update" on public.sv_board for update
  using (public.sv_is_admin()) with check (public.sv_is_admin());
drop policy if exists "board admin delete" on public.sv_board;
create policy "board admin delete" on public.sv_board for delete using (public.sv_is_admin());
grant update, delete on public.sv_board to authenticated; -- 실제로 되는 사람은 위 규칙이 정한다

-- 올리기(번호를 돌려줌) · 내 글 승인 상태 보기(손님도)
create or replace function public.sv_board_post(p_kind text, p_nick text, p_cat text, p_body text, p_img text)
returns bigint language plpgsql security definer set search_path = public as $$
declare nid bigint;
begin
  if p_kind <> 'pet' then raise exception 'bad kind'; end if;
  insert into public.sv_board(kind, nick, cat, body, img, user_id, status)
  values (p_kind, left(p_nick, 12), p_cat, p_body, p_img, auth.uid(), 'wait') returning id into nid;
  return nid;
end $$;
grant execute on function public.sv_board_post(text, text, text, text, text) to anon, authenticated;
create or replace function public.sv_board_status(ids bigint[])
returns table(id bigint, status text) language sql stable security definer set search_path = public as
$$ select b.id, b.status from public.sv_board b where b.id = any(ids) and b.kind = 'pet' $$;
grant execute on function public.sv_board_status(bigint[]) to anon, authenticated;

-- 3) 풍등 관리: 공용 암호 대신 관리자 계정인지 확인하는 새 함수들
-- 마을 사람 풍등 고치기
create or replace function public.sv_adm_npc_save(p_key text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.sv_is_admin() then return false; end if;
  if p_key not in ('monkey', 'snowman', 'yangsun', 'snake', 'nyang', 'rabbit', 'hunjang', 'horse', 'dog', 'halmae') then
    return false;
  end if;
  insert into public.sv_npc_lanterns (key, data, updated_at) values (p_key, p_data, now())
  on conflict (key) do update set data = excluded.data, updated_at = now();
  return true;
end $$;

-- 신고 3개 이상 모아 보기
create or replace function public.sv_adm_reported()
returns table (id bigint, nick text, design jsonb, created_at timestamptz, report_count int, reasons text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.sv_is_admin() then return; end if;
  return query
    select l.id, l.nick, l.design, l.created_at, l.report_count,
      (select string_agg(r.reason || ' ' || r.n, ', ')
       from (select reason, count(*) as n from public.sv_lantern_reports
             where lantern_id = l.id group by reason order by count(*) desc) r)
    from public.sv_lanterns l
    where l.report_count >= 3
    order by l.report_count desc, l.created_at desc
    limit 200;
end $$;

-- 풍등 내리기(delete) 또는 문제없음(clear: 신고 지우기)
create or replace function public.sv_adm_lantern(p_id bigint, p_action text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.sv_is_admin() then return false; end if;
  if p_action = 'delete' then
    delete from public.sv_lanterns where id = p_id;
  elsif p_action = 'clear' then
    delete from public.sv_lantern_reports where lantern_id = p_id;
    update public.sv_lanterns set report_count = 0 where id = p_id;
  else
    return false;
  end if;
  return true;
end $$;

grant execute on function public.sv_adm_npc_save(text, jsonb) to authenticated;
grant execute on function public.sv_adm_reported() to authenticated;
grant execute on function public.sv_adm_lantern(bigint, text) to authenticated;

commit;

-- 화면이 새 함수를 바로 알아보게 한다
notify pgrst, 'reload schema';

-- 결과 확인: 관리자 수, 승인을 기다리는 글 수
select (select count(*) from public.sv_admins) as "관리자 수",
       (select count(*) from public.sv_board where kind = 'pet' and status = 'wait') as "기다리는 자랑 글";
