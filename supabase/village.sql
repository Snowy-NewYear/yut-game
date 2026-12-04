-- 눈꽃마을(맵) 연결용 데이터베이스 설정
-- Supabase 대시보드 → SQL Editor → New query 에 이 내용을 모두 붙여 넣고 Run.
-- 여러 번 실행해도 괜찮게 만들어 두었다 (이미 있으면 건너뛰거나 새로 바꾼다).
-- 먼저 schema.sql(윷놀이 표)이 실행되어 있어야 한다.

-- ───────── 1. 계정 닉네임(profiles): 최대 8글자 ─────────
-- 표 자체에 "1~8글자만" 규칙을 건다. 이미 저장된 긴 이름 때문에 실패하지 않도록,
-- 기존 줄은 검사하지 않고(not valid) 새로 쓰거나 바꿀 때만 검사한다.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_nickname_len') then
    alter table public.profiles
      add constraint profiles_nickname_len check (char_length(btrim(nickname)) between 1 and 8) not valid;
  end if;
end $$;

-- 맵 화면이 로그인한 사람의 "자기 닉네임만" 읽고 쓸 수 있게 허락한다.
-- (공개 키로는 남의 닉네임을 읽거나 바꿀 수 없다. 전적 표 game_results는 계속 서버만 쓴다)
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles own select" on public.profiles;
drop policy if exists "profiles own insert" on public.profiles;
drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own select" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "profiles own insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles own update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- ───────── 2. 맵 계정 저장(sv_saves): 로그인한 사람의 맵 기록 ─────────
-- (맵 저장소 docs/온라인_설정.md 와 같은 내용)
create table if not exists public.sv_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.sv_saves enable row level security;
drop policy if exists "sv own select" on public.sv_saves;
drop policy if exists "sv own insert" on public.sv_saves;
drop policy if exists "sv own update" on public.sv_saves;
create policy "sv own select" on public.sv_saves for select using (auth.uid() = user_id);
create policy "sv own insert" on public.sv_saves for insert with check (auth.uid() = user_id);
create policy "sv own update" on public.sv_saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- 이 프로젝트는 "새 표에 자동으로 권한 주기"가 꺼져 있어서 직접 준다
grant select, insert, update on public.sv_saves to authenticated;

-- ───────── 3. 맵 게시판(sv_board): 애완동물 자랑 · 건의 ─────────
create table if not exists public.sv_board (
  id bigserial primary key,
  kind text not null check (kind in ('pet','fb')),
  nick text, cat text, body text not null check (char_length(body) <= 400),
  img text check (img is null or char_length(img) < 400000),
  created_at timestamptz not null default now()
);
alter table public.sv_board enable row level security;
drop policy if exists "board read pet" on public.sv_board;
drop policy if exists "board write" on public.sv_board;
create policy "board read pet" on public.sv_board for select using (kind = 'pet');
create policy "board write" on public.sv_board for insert with check (true);
grant select, insert on public.sv_board to anon, authenticated;
grant usage, select on sequence public.sv_board_id_seq to anon, authenticated;
