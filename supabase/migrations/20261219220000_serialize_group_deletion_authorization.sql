CREATE OR REPLACE FUNCTION public.delete_chat_group(p_group_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_role text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  -- Serialize deletion against concurrent ownership and membership changes.
  PERFORM 1
  FROM public.chat_groups AS g
  WHERE g.id = p_group_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'group_not_found';
  END IF;

  SELECT m.role
    INTO v_role
  FROM public.chat_group_members AS m
  WHERE m.group_id = p_group_id
    AND m.user_id = v_user_id
  FOR UPDATE;

  IF v_role IS DISTINCT FROM 'owner' THEN
    RAISE EXCEPTION 'owner_only_action';
  END IF;

  DELETE FROM public.chat_groups
  WHERE id = p_group_id;

  RETURN jsonb_build_object('success', true);
END;
$function$;

REVOKE ALL ON FUNCTION public.delete_chat_group(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_chat_group(uuid) TO authenticated;
