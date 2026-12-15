-- The messages table intentionally lacked UPDATE at the SQL privilege layer.
-- RLS still restricts which authenticated users may update message rows.
grant update on table public.messages to authenticated;
