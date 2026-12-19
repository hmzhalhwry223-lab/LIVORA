CREATE OR REPLACE FUNCTION public.respond_to_post_collaboration(p_invitation_id uuid, p_accept boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_updated integer;
BEGIN
  IF v_user_id IS NULL OR NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'Active LIVORA account required';
  END IF;

  IF p_accept IS NULL THEN
    RAISE EXCEPTION 'A collaboration response is required';
  END IF;

  UPDATE public.post_collaborators
  SET status = CASE WHEN p_accept THEN 'accepted' ELSE 'declined' END,
      responded_at = pg_catalog.now()
  WHERE id = p_invitation_id
    AND collaborator_id = v_user_id
    AND status = 'pending';

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$function$;

REVOKE ALL ON FUNCTION public.respond_to_post_collaboration(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_to_post_collaboration(uuid, boolean) TO authenticated;
