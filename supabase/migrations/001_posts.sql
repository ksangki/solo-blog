-- 2장: 글 창고
-- 글 한 편이 한 줄입니다. status가 'published'인 글만 화면에 보입니다.

create table if not exists posts (
  id bigint generated always as identity primary key,
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  content text not null,
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists posts_published_at_idx on posts (published_at desc);

-- RLS(행 단위 보안)를 켜면, 정책으로 허락한 행만 읽을 수 있습니다.
alter table posts enable row level security;

-- 화면이 쓰는 anon 키는 공개된 글만 읽습니다. 쓰기 정책은 만들지 않습니다.
-- 글을 넣는 스크립트는 서비스 롤 키를 쓰고, 서비스 롤은 RLS를 거치지 않습니다.
drop policy if exists "anon reads published posts" on posts;
create policy "anon reads published posts" on posts
  for select to anon
  using (status = 'published');
