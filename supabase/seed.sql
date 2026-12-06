-- 로컬 Supabase(npx supabase start, db reset)가 마이그레이션 뒤에 넣는 예시 데이터입니다.
-- 클라우드 프로젝트에서는 SQL Editor에 붙여 넣어 실행하면 됩니다.
-- 공개 시각은 넣는 날 기준 3일 전입니다. 4장의 "최근 7일 글"에 언제 따라 해도 1편으로 잡히게 하려고 날짜를 고정하지 않았습니다.

insert into posts (slug, title, excerpt, content, tags, status, published_at) values
(
  '글-창고를-옮겼습니다',
  '글 창고를 파일에서 데이터베이스로 옮겼습니다',
  '이제 글은 Supabase의 posts 표에 있습니다.',
  E'1장에서는 글을 마크다운 파일로 두었습니다. 2장부터는 Supabase의 `posts` 표에 둡니다.\n\n## 바뀐 점\n\n- 화면은 anon 키로 읽고, RLS가 공개된 글만 보여 줍니다.\n- 글을 넣는 일은 서비스 롤 키를 가진 스크립트만 합니다.\n\n초안(draft)은 표에 있어도 화면에 나오지 않습니다.',
  array['Supabase', 'RLS'],
  'published',
  now() - interval '3 days'
),
(
  '아직-공개하지-않은-초안',
  '아직 공개하지 않은 초안',
  '이 글은 화면에 보이면 안 됩니다.',
  E'RLS가 제대로 걸렸다면 이 글은 목록에 나오지 않습니다.',
  array['초안'],
  'draft',
  null
)
on conflict (slug) do nothing;
