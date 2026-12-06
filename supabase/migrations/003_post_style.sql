-- 6장: 문체 점검 결과를 글과 함께 남깁니다.
-- 예: {"verdict":"pass","rewritten":true,"first":[...],"final":[]}
alter table posts add column if not exists style jsonb;
