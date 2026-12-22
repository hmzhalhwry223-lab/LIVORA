-- Supports the global feed's newest-first created_at ordering.
create index if not exists posts_created_at_desc_idx
  on public.posts (created_at desc);
