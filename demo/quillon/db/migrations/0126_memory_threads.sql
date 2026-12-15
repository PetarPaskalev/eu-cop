-- 0126 agent memory (MEM-41, MEM-90)
create extension if not exists vector;

create table memory_threads (
  id               uuid primary key default gen_random_uuid(),
  person_id        uuid not null references profiles(id) on delete cascade,
  source           text not null check (source in ('quill', 'lena', 'claims_assistant')),
  conversation_id  text not null unique,
  transcript       text not null,
  turn_count       integer not null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  synced_at        timestamptz
);

create table memory_chunks (
  thread_id  uuid not null references memory_threads(id) on delete cascade,
  ord        integer not null,
  text       text not null,
  embedding  vector(1536) not null,
  primary key (thread_id, ord)
);

create index memory_chunks_embedding_idx on memory_chunks using hnsw (embedding vector_cosine_ops);
create index memory_threads_unsynced_idx on memory_threads (updated_at) where synced_at is null;
