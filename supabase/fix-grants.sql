-- 사일랑郞: 로그인한 회원이 표를 읽고 쓸 수 있게 허락하기
-- (새 Supabase 프로젝트는 이 허락이 기본으로 빠져 있습니다.
--  누가 무엇을 볼 수 있는지는 schema.sql의 규칙(RLS)이 그대로 막아 줍니다.)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
