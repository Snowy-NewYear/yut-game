-- 관리자 등록: 아래 두 곳의 '관리자닉네임'을 관리자로 쓸 계정의 닉네임으로 바꿔서 실행한다.
-- 그 닉네임을 쓰는 사람이 딱 한 명일 때만 등록된다. 여러 명을 등록하려면 닉네임을 바꿔 한 번씩 실행한다.
insert into public.sv_admins (user_id)
select id from public.profiles
where nickname = '관리자닉네임'
  and (select count(*) from public.profiles where nickname = '관리자닉네임') = 1
on conflict do nothing;

-- 지금 관리자 목록 (등록이 됐으면 여기에 닉네임이 보인다)
select p.nickname as "관리자", a.user_id
from public.sv_admins a left join public.profiles p on p.id = a.user_id;
