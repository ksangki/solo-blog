-- 10장: 한 달의 트렌드 기록으로 쓰는 책
-- 책 원고는 DB에 넣지 않습니다. 어느 달의 책이 어디까지 왔는지와, 공개한 책의 주소만 적습니다.

create table if not exists books (
  month text primary key check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),  -- '2026-11'. 한 달에 한 권
  -- queued(차례 기다림) → writing(쓰는 중) → review(사람이 읽을 차례) → published(공개). 점검에 걸리면 failed
  status text not null default 'queued' check (status in ('queued', 'writing', 'review', 'published', 'failed')),
  title text,
  url text,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 공개한 책에는 제목과 주소가 꼭 있어야 합니다.
  check (status <> 'published' or (title is not null and url is not null))
);

-- 화면(/books)은 공개한 책만 읽습니다. 상태를 바꾸는 일은 서비스 롤을 쓰는 스크립트만 합니다.
alter table books enable row level security;
drop policy if exists "anon reads published books" on books;
create policy "anon reads published books" on books
  for select to anon
  using (status = 'published');
