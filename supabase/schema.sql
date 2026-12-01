-- 사일랑郞 앱 데이터베이스
-- Supabase 화면 왼쪽 "SQL Editor" > "New query"에 이 파일 내용을 통째로 붙여넣고 "Run"을 누르면 됩니다.
-- 한 번만 실행하면 됩니다. (다시 실행해도 기존 기록은 지워지지 않습니다)

-- ───────── 표(테이블) ─────────
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  phone text default '',
  cls text default '',
  area text default '',
  role text not null default 'member' check (role in ('member','treasurer','admin')),
  status text not null default 'active' check (status in ('active','removed')),
  removed_reason text,
  removed_at timestamptz,
  user_id uuid unique references auth.users(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists settings (
  id int primary key default 1 check (id = 1),
  dues_amount int not null default 20000,
  dues_day int not null default 25,
  start_ym text not null default '2027-01',
  bank_name text default '',
  account_no text default '',
  account_holder text default '',
  rotation jsonb not null default '[]'::jsonb
);

create table if not exists join_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  kakao_name text default '',
  created_at timestamptz default now(),
  unique (user_id)
);

create table if not exists dues (
  member_id uuid references members(id) on delete cascade,
  ym text not null,
  paid boolean not null,
  updated_at timestamptz default now(),
  primary key (member_id, ym)
);

create table if not exists polls (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  deadline date,
  closed_option uuid,
  created_at timestamptz default now()
);
create table if not exists poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references polls(id) on delete cascade,
  label text not null,
  day date,
  sort int default 0
);
create table if not exists votes (
  option_id uuid references poll_options(id) on delete cascade,
  member_id uuid references members(id) on delete cascade,
  primary key (option_id, member_id)
);

create table if not exists meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  day date not null,
  time text default '',
  place text default '',
  poll_id uuid references polls(id) on delete set null,
  created_at timestamptz default now()
);
create table if not exists rsvp (
  meeting_id uuid references meetings(id) on delete cascade,
  member_id uuid references members(id) on delete cascade,
  answer text not null check (answer in ('참석','불참','미정')),
  primary key (meeting_id, member_id)
);

create table if not exists notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text default '',
  pinned boolean default false,
  author uuid references members(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  kind text not null default '부고',
  who text not null,
  body text default '',
  status text not null default 'pending' check (status in ('pending','approved')),
  reported_by uuid references members(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  uploader uuid references members(id) on delete set null,
  created_at timestamptz default now()
);

-- ───────── 권한 확인 함수 ─────────
create or replace function my_member_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from members where user_id = auth.uid() and status = 'active'
$$;
create or replace function my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from members where user_id = auth.uid() and status = 'active'
$$;
create or replace function is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where user_id = auth.uid() and status = 'active')
$$;
create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(my_role() in ('admin','treasurer'), false)
$$;

-- 로그인했지만 아직 연결 안 된 사람에게 "이름 고르기" 목록을 보여줌
create or replace function unclaimed_members() returns table (id uuid, name text)
language sql stable security definer set search_path = public as $$
  select m.id, m.name from members m
  where m.user_id is null and m.status = 'active' and auth.uid() is not null
  order by m.name
$$;

-- 내 상태 확인: linked / removed / pending / none
create or replace function my_status() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select json_build_object('state', case when status='active' then 'linked' else 'removed' end, 'member_id', id, 'name', name)
       from members where user_id = auth.uid()),
    (select json_build_object('state','pending','member_id', r.member_id, 'name', m.name)
       from join_requests r join members m on m.id = r.member_id where r.user_id = auth.uid()),
    json_build_object('state','none'))
$$;

-- 가입 요청. 관리자 이름을 고른 첫 사람은 (아직 연결된 관리자가 없을 때만) 바로 연결
create or replace function request_join(p_member uuid, p_kakao_name text) returns text
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then return 'linked'; end if;
  if not exists (select 1 from members where id = p_member and user_id is null and status = 'active') then
    raise exception '이미 연결된 이름입니다';
  end if;
  select role into r from members where id = p_member;
  if r = 'admin' and not exists (select 1 from members where role = 'admin' and user_id is not null) then
    update members set user_id = auth.uid() where id = p_member;
    delete from join_requests where user_id = auth.uid();
    return 'linked';
  end if;
  insert into join_requests (user_id, member_id, kakao_name) values (auth.uid(), p_member, coalesce(p_kakao_name,''))
  on conflict (user_id) do update set member_id = excluded.member_id, kakao_name = excluded.kakao_name, created_at = now();
  return 'pending';
end $$;

create or replace function approve_join(p_request uuid) returns void
language plpgsql security definer set search_path = public as $$
declare q join_requests;
begin
  if not is_staff() then raise exception '권한이 없습니다'; end if;
  select * into q from join_requests where id = p_request;
  if q.id is null then raise exception '요청이 없습니다'; end if;
  if exists (select 1 from members where id = q.member_id and user_id is not null) then
    raise exception '이미 다른 계정과 연결된 이름입니다';
  end if;
  if (select role from members where id = q.member_id) = 'admin' and my_role() <> 'admin' then
    raise exception '관리자 계정은 관리자만 연결할 수 있습니다';
  end if;
  update members set user_id = q.user_id where id = q.member_id;
  delete from join_requests where id = p_request;
end $$;

-- 연결 해제(휴대폰·카카오 계정을 바꿨을 때)
create or replace function unlink_member(p_member uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception '권한이 없습니다'; end if;
  if (select role from members where id = p_member) = 'admin' and my_role() <> 'admin' then
    raise exception '관리자 계정은 관리자만 바꿀 수 있습니다';
  end if;
  update members set user_id = null where id = p_member;
end $$;

-- 본인 연락처 수정
create or replace function update_my_profile(p_phone text, p_cls text, p_area text) returns void
language sql security definer set search_path = public as $$
  update members set phone = coalesce(p_phone,''), cls = coalesce(p_cls,''), area = coalesce(p_area,'')
  where user_id = auth.uid() and status = 'active'
$$;

-- 회원이 탈퇴하거나 역할이 바뀌는 것을 막는 규칙: 관리자 계정은 관리자만 수정
create or replace function guard_member_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is null then return new; end if; -- SQL Editor에서 직접 고칠 때
  if (old.role = 'admin' or new.role = 'admin') and my_role() <> 'admin' then
    raise exception '관리자 계정은 관리자만 수정할 수 있습니다';
  end if;
  if old.user_id is distinct from new.user_id and not (old.user_id is not null and new.user_id is null) then
    -- user_id 연결은 approve_join / request_join 으로만 (함수는 security definer라 이 검사를 통과하지 않음)
    if current_user not in ('postgres','supabase_admin') then
      raise exception '계정 연결은 가입 승인으로만 할 수 있습니다';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists members_guard on members;
create trigger members_guard before update on members for each row execute function guard_member_update();

-- 회원도 볼 수 있는 모임 통장 합계 (입금 확인된 회비 총액)
create or replace function dues_total() returns bigint
language sql stable security definer set search_path = public as $$
  select case when is_member() then
    (select count(*) from dues where paid) * (select dues_amount from settings where id = 1)
  else 0 end
$$;

-- ───────── 접근 규칙(RLS) ─────────
alter table members enable row level security;
alter table settings enable row level security;
alter table join_requests enable row level security;
alter table dues enable row level security;
alter table polls enable row level security;
alter table poll_options enable row level security;
alter table votes enable row level security;
alter table meetings enable row level security;
alter table rsvp enable row level security;
alter table notices enable row level security;
alter table events enable row level security;
alter table photos enable row level security;

do $$ declare t text; begin
  foreach t in array array['members','settings','join_requests','dues','polls','poll_options','votes','meetings','rsvp','notices','events','photos'] loop
    execute format('drop policy if exists "read" on %I', t);
    execute format('drop policy if exists "staff write" on %I', t);
    execute format('drop policy if exists "own write" on %I', t);
  end loop;
end $$;

-- 읽기: 승인된 회원만 (탈퇴 회원·외부인은 아무것도 못 봄)
create policy "read" on members for select using (is_member());
create policy "read" on settings for select using (is_member());
create policy "read" on dues for select using (is_staff() or member_id = my_member_id());
create policy "read" on polls for select using (is_member());
create policy "read" on poll_options for select using (is_member());
create policy "read" on votes for select using (is_member());
create policy "read" on meetings for select using (is_member());
create policy "read" on rsvp for select using (is_member());
create policy "read" on notices for select using (is_member());
create policy "read" on events for select using (is_member() and (status = 'approved' or is_staff() or reported_by = my_member_id()));
create policy "read" on photos for select using (is_member());
create policy "read" on join_requests for select using (is_staff() or user_id = auth.uid());

-- 쓰기: 관리자·총무
create policy "staff write" on members for update using (is_staff()) with check (is_staff());
drop policy if exists "staff insert" on members;
create policy "staff insert" on members for insert with check (is_staff() and role <> 'admin');
create policy "staff write" on settings for update using (is_staff()) with check (is_staff());
create policy "staff write" on dues for all using (is_staff()) with check (is_staff());
create policy "staff write" on polls for all using (is_staff()) with check (is_staff());
create policy "staff write" on poll_options for all using (is_staff()) with check (is_staff());
create policy "staff write" on meetings for all using (is_staff()) with check (is_staff());
create policy "staff write" on notices for all using (is_staff()) with check (is_staff());
create policy "staff write" on events for all using (is_staff()) with check (is_staff());
create policy "staff write" on photos for delete using (is_staff());
create policy "staff write" on join_requests for delete using (is_staff() or user_id = auth.uid());

-- 쓰기: 회원 본인 것
create policy "own write" on votes for all using (member_id = my_member_id()) with check (member_id = my_member_id());
create policy "own write" on rsvp for all using (member_id = my_member_id()) with check (member_id = my_member_id());
create policy "own write" on events for insert with check (is_member() and reported_by = my_member_id() and status = 'pending');
create policy "own write" on photos for all using (uploader = my_member_id()) with check (uploader = my_member_id());

-- ───────── 사진 저장소 ─────────
insert into storage.buckets (id, name, public) values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "silo photos read" on storage.objects;
drop policy if exists "silo photos upload" on storage.objects;
drop policy if exists "silo photos delete" on storage.objects;
create policy "silo photos read" on storage.objects for select using (bucket_id = 'photos' and public.is_member());
create policy "silo photos upload" on storage.objects for insert with check (bucket_id = 'photos' and public.is_member());
create policy "silo photos delete" on storage.objects for delete using (bucket_id = 'photos' and (public.is_staff() or owner = auth.uid()));

-- ───────── 처음 데이터: 회원 17명, 관리자·총무, 회비 설정 ─────────
insert into members (name, role) values
  ('강수연','member'),('고상섬','member'),('고우석','admin'),('공병일','member'),('김동연','member'),
  ('김명규','member'),('김종현','member'),('박태용','member'),('심경한','member'),('연정환','member'),
  ('오호영','treasurer'),('유경태','member'),('이교은','member'),('이재승','member'),('임정곤','member'),
  ('조형권','member'),('허격','member')
on conflict (name) do nothing;

insert into settings (id, dues_amount, dues_day, start_ym, bank_name, account_no, account_holder, rotation)
values (1, 20000, 25, '2027-01', '', '', '오호영',
  '[{"yr":"2027~2029","name":"오호영","st":"현재 총무"},{"yr":"2030~2032","name":"미정","st":"다음 차례"}]'::jsonb)
on conflict (id) do nothing;

-- 서버가 잠들지 않게 매일 확인하는 용도 (아무 정보도 내보내지 않음)
create or replace function ping() returns text language sql security definer as $$ select 'ok' $$;
grant execute on function ping() to anon;

-- 로그인한 회원에게 표 사용 허락 (누가 무엇을 보는지는 위 규칙이 막음)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
