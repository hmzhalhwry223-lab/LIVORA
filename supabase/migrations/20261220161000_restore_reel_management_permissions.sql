-- Restore the authenticated permissions used by Reel management.
GRANT UPDATE ON TABLE public.posts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profile_pinned_reels TO authenticated;

-- RLS remains enabled; users can only change their own pin ordering.
DROP POLICY IF EXISTS "Users reorder their own pinned reels" ON public.profile_pinned_reels;
CREATE POLICY "Users reorder their own pinned reels"
ON public.profile_pinned_reels
FOR UPDATE
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));
