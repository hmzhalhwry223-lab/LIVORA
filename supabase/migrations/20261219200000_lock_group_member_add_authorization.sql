CREATE OR REPLACE FUNCTION public.add_chat_group_members(
  p_group_id uuid,
  p_user_ids uuid[]
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_actor_id uuid := auth.uid();
  v_actor_role text;
  v_added integer;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  -- Serialize membership changes for this group.
  PERFORM 1
  FROM public.chat_groups AS g
  WHERE g.id = p_group_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Group not found';
  END IF;

  SELECT m.role
    INTO v_actor_role
  FROM public.chat_group_members AS m
  WHERE m.group_id = p_group_id
    AND m.user_id = v_actor_id
  FOR UPDATE;

  IF v_actor_role IS NULL OR v_actor_role NOT IN ('owner', 'admin') THEN
    RAISE EXCEPTION 'Only current group admins can add members';
  END IF;

  IF p_user_ids IS NULL OR cardinality(p_user_ids) = 0 THEN
    RETURN 0;
  END IF;

  IF cardinality(p_user_ids) > 100 THEN
    RAISE EXCEPTION 'A maximum of 100 users can be added at once';
  END IF;

  INSERT INTO public.chat_group_members (group_id, user_id, role, added_by)
  SELECT p_group_id, p.id, 'member', v_actor_id
  FROM public.profiles AS p
  WHERE p.id = ANY(p_user_ids)
    AND p.id <> v_actor_id
  ON CONFLICT (group_id, user_id) DO NOTHING;

  GET DIAGNOSTICS v_added = ROW_COUNT;
  RETURN v_added;
END;
$function$;

REVOKE ALL ON FUNCTION public.add_chat_group_members(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_chat_group_members(uuid, uuid[]) TO authenticated;
