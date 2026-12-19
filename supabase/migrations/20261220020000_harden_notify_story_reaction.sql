CREATE OR REPLACE FUNCTION public.notify_story_reaction(p_story_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_actor uuid := auth.uid();
  v_owner uuid;
  v_inserted uuid;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  SELECT s.user_id
    INTO v_owner
  FROM public.stories AS s
  WHERE s.id = p_story_id
    AND s.expires_at > pg_catalog.now()
  FOR UPDATE;

  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'Story not found or expired';
  END IF;

  IF v_owner = v_actor THEN
    RETURN;
  END IF;

  INSERT INTO public.story_reactions (story_id, actor_id)
  VALUES (p_story_id, v_actor)
  ON CONFLICT (story_id, actor_id) DO NOTHING
  RETURNING id INTO v_inserted;

  IF v_inserted IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, actor_id, type, message)
    VALUES (v_owner, v_actor, 'story_reaction', p_story_id::text);
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.notify_story_reaction(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notify_story_reaction(uuid) TO authenticated;
