-- 3장: 수집한 소식
-- 피드에서 모은 글 하나가 한 줄입니다. url은 다듬은 주소(해시와 utm_ 파라미터 제거)라 같은 글이 두 번 들어가지 않습니다.

create table if not exists trends (
  id bigint generated always as identity primary key,
  source text not null,
  title text not null,
  url text not null unique,
  excerpt text not null default '',
  has_excerpt boolean not null default false,
  published_at timestamptz,
  collected_at timestamptz not null default now()
);

create index if not exists trends_collected_at_idx on trends (collected_at desc);

-- 정책을 하나도 만들지 않습니다. anon은 이 표를 읽을 수 없고, 서비스 롤 키를 쓰는 스크립트만 씁니다.
alter table trends enable row level security;
