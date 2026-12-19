CREATE OR REPLACE FUNCTION public.toggle_livora_comment_pin(p_comment_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_post_id uuid;
  v_post_owner uuid;
  v_is_pinned boolean;
  v_parent_id uuid;
  v_updated integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'Account is suspended due to a pending deletion request';
  END IF;

  SELECT c.post_id, c.parent_comment_id, (c.pinned_at IS NOT NULL)
    INTO v_post_id, v_parent_id, v_is_pinned
  FROM public.comments AS c
  WHERE c.id = p_comment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Comment not found';
  END IF;

  IF v_parent_id IS NOT NULL THEN
    RAISE EXCEPTION 'Replies cannot be pinned';
  END IF;

  SELECT p.user_id
    INTO v_post_owner
  FROM public.posts AS p
  WHERE p.id = v_post_id
  FOR UPDATE;

  IF NOT FOUND OR v_post_owner IS DISTINCT FROM v_user_id THEN
    RAISE EXCEPTION 'Only the post owner can pin comments';
  END IF;

  IF v_is_pinned THEN
    UPDATE public.comments
    SET pinned_at = NULL
    WHERE id = p_comment_id
      AND post_id = v_post_id;

    GET DIAGNOSTICS v_updated = ROW_COUNT;
    RETURN false;
  END IF;

  UPDATE public.comments
  SET pinned_at = NULL
  WHERE post_id = v_post_id
    AND pinned_at IS NOT NULL;

  UPDATE public.comments
  SET pinned_at = pg_catalog.now()
  WHERE id = p_comment_id
    AND post_id = v_post_id;

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated <> 1 THEN
    RAISE EXCEPTION 'Comment could not be pinned';
  END IF;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.toggle_livora_comment_pin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.toggle_livora_comment_pin(uuid) TO authenticated;
