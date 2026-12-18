-- These tables are protected by their existing RLS policies.
-- Explicit SELECT grants are required for PostgREST to evaluate policies
-- and for authenticated clients to read rows allowed by those policies.
GRANT SELECT ON TABLE public.post_collaborators TO authenticated;
GRANT SELECT ON TABLE public.follow_requests TO authenticated;
