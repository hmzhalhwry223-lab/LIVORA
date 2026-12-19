CREATE OR REPLACE FUNCTION public.record_story_view(p_story_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_viewer_id uuid := auth.uid();
  v_inserted integer := 0;
BEGIN
  IF v_viewer_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  INSERT INTO public.story_views (story_id, viewer_id)
  SELECT s.id, v_viewer_id
  FROM public.stories AS s
  WHERE s.id = p_story_id
    AND s.user_id <> v_viewer_id
    AND s.expires_at > pg_catalog.now()
  ON CONFLICT (story_id, viewer_id) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted > 0;
END;
$function$;

REVOKE ALL ON FUNCTION public.record_story_view(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_story_view(uuid) TO authenticated;
