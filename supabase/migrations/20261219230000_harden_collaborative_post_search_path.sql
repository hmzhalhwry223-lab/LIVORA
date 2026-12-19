CREATE OR REPLACE FUNCTION public.create_collaborative_post(p_content text, p_collaborator_id uuid DEFAULT NULL::uuid)
RETURNS public.posts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_post public.posts;
BEGIN
  IF v_user_id IS NULL OR NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'Active LIVORA account required';
  END IF;

  IF pg_catalog.length(pg_catalog.btrim(coalesce(p_content, ''))) = 0
     OR pg_catalog.length(p_content) > 5000 THEN
    RAISE EXCEPTION 'Post content must contain 1 to 5000 characters';
  END IF;

  IF p_collaborator_id IS NOT NULL THEN
    IF p_collaborator_id = v_user_id THEN
      RAISE EXCEPTION 'You cannot invite yourself';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.user_follows AS f
      WHERE f.follower_id = v_user_id
        AND f.following_id = p_collaborator_id
    ) THEN
      RAISE EXCEPTION 'You can invite only people you follow';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.user_blocks AS b
      WHERE (b.blocker_id = v_user_id AND b.blocked_user_id = p_collaborator_id)
         OR (b.blocker_id = p_collaborator_id AND b.blocked_user_id = v_user_id)
    ) THEN
      RAISE EXCEPTION 'This collaboration is not available';
    END IF;
  END IF;

  INSERT INTO public.posts (user_id, content, media_url)
  VALUES (v_user_id, pg_catalog.btrim(p_content), NULL)
  RETURNING * INTO v_post;

  IF p_collaborator_id IS NOT NULL THEN
    INSERT INTO public.post_collaborators (post_id, creator_id, collaborator_id)
    VALUES (v_post.id, v_user_id, p_collaborator_id);
  END IF;

  RETURN v_post;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_collaborative_post(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_collaborative_post(text, uuid) TO authenticated;
