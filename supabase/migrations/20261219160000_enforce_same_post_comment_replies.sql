-- Enforce that every reply belongs to the same post as its parent.
-- Existing data was checked before applying: no cross-post or self-parent rows.

ALTER TABLE public.comments
  ADD CONSTRAINT comments_post_id_id_key UNIQUE (post_id, id);

ALTER TABLE public.comments
  DROP CONSTRAINT comments_parent_comment_id_fkey;

ALTER TABLE public.comments
  ADD CONSTRAINT comments_parent_same_post_fkey
  FOREIGN KEY (post_id, parent_comment_id)
  REFERENCES public.comments (post_id, id)
  ON DELETE CASCADE;

ALTER TABLE public.comments
  ADD CONSTRAINT comments_no_self_parent_check
  CHECK (parent_comment_id IS NULL OR parent_comment_id <> id);

CREATE OR REPLACE FUNCTION public.delete_livora_comment(p_comment_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_post_owner uuid;
  v_comment_owner uuid;
  v_post_id uuid;
  v_descendant_ids uuid[];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'Account is suspended due to a pending deletion request';
  END IF;

  SELECT c.user_id, c.post_id
    INTO v_comment_owner, v_post_id
  FROM public.comments AS c
  WHERE c.id = p_comment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Comment not found';
  END IF;

  SELECT p.user_id
    INTO v_post_owner
  FROM public.posts AS p
  WHERE p.id = v_post_id;

  IF auth.uid() <> v_comment_owner AND auth.uid() <> v_post_owner THEN
    RAISE EXCEPTION 'Only the comment author or post owner can delete this comment';
  END IF;

  WITH RECURSIVE descendants(id) AS (
    SELECT p_comment_id
    UNION
    SELECT c.id
    FROM public.comments AS c
    JOIN descendants AS d ON c.parent_comment_id = d.id
    WHERE c.post_id = v_post_id
  )
  SELECT array_agg(id) INTO v_descendant_ids
  FROM descendants;

  DELETE FROM public.notifications
  WHERE comment_id = ANY(v_descendant_ids);

  DELETE FROM public.comment_likes
  WHERE comment_id = ANY(v_descendant_ids);

  DELETE FROM public.comments
  WHERE id = p_comment_id
    AND post_id = v_post_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.delete_livora_comment(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_livora_comment(uuid) TO authenticated;
