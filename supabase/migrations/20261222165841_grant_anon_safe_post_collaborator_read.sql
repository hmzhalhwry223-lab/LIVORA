-- The posts SELECT policy checks accepted collaboration for authenticated users.
-- Granting table SELECT to anon is safe because the table's RLS policy is authenticated-only.
grant select on table public.post_collaborators to anon;
