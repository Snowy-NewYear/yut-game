-- 풍등의 예전 공용 암호 없애기. ★ 새 풍등 화면이 올라가고 관리자 계정으로 잘 되는 것을 확인한 뒤에 실행한다.
-- 먼저 실행하면 그사이 풍등 관리를 할 수 없다.
begin;
drop function if exists public.sv_npc_save(text, text, jsonb);
drop function if exists public.sv_admin_reported(text);
drop function if exists public.sv_admin_lantern(text, bigint, text);
drop function if exists public.sv_admin_check(text);
drop table if exists public.sv_admin; -- 암호 표 (관리자 목록 sv_admins와 다른 표)
commit;
notify pgrst, 'reload schema';
