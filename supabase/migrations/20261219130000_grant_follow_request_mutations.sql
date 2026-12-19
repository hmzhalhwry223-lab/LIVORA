-- Allow authenticated users to manage only their own follow requests.
-- Row-level security policies enforce requester/target ownership and valid states.
-- Column-level UPDATE prevents changing request identity or timestamps outside the intended status update.
GRANT INSERT, DELETE ON TABLE public.follow_requests TO authenticated;
GRANT UPDATE (status, updated_at) ON TABLE public.follow_requests TO authenticated;
