-- 8장: 트렌드 기록
-- 수집한 글마다 임베딩(숫자 1536개)을 두고, 한 주 동안 비슷한 글끼리 묶은 결과를 trend_topics 에 남깁니다.

create extension if not exists vector;

-- 차원은 scripts/lib/ai.mjs 의 EMBED_DIMENSIONS 와 같아야 합니다.
alter table trends add column if not exists embedding vector(1536);

create table if not exists trend_topics (
  id bigint generated always as identity primary key,
  week_start date not null,          -- 그 주의 월요일(한국 날짜)
  title text not null,               -- 대표 글 제목(묶음의 다른 글과 가장 비슷한 글)
  item_count int not null,
  cohesion real not null,            -- 묶음 안 글끼리의 평균 유사도
  sources text[] not null default '{}',
  items jsonb not null,              -- [{"title": ..., "url": ..., "source": ...}]
  created_at timestamptz not null default now()
);

create index if not exists trend_topics_week_idx on trend_topics (week_start desc);

-- 화면(/trends)이 anon 키로 읽습니다. 쓰기는 서비스 롤을 쓰는 스크립트만 합니다.
alter table trend_topics enable row level security;
drop policy if exists "anon reads trend topics" on trend_topics;
create policy "anon reads trend topics" on trend_topics
  for select to anon
  using (true);
