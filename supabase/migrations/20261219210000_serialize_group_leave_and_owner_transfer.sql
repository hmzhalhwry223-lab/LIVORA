CREATE OR REPLACE FUNCTION public.leave_chat_group(p_group_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_role text;
  v_next_owner uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  -- Serialize ownership transfer and other membership changes per group.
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

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'not_a_group_member';
  END IF;

  IF v_role = 'owner' THEN
    SELECT m.user_id
      INTO v_next_owner
    FROM public.chat_group_members AS m
    WHERE m.group_id = p_group_id
      AND m.user_id <> v_user_id
    ORDER BY CASE m.role WHEN 'admin' THEN 0 ELSE 1 END, m.joined_at ASC
    LIMIT 1
    FOR UPDATE;

    IF v_next_owner IS NULL THEN
      RAISE EXCEPTION 'owner_cannot_leave_without_successor';
    END IF;

    UPDATE public.chat_group_members
    SET role = 'owner'
    WHERE group_id = p_group_id
      AND user_id = v_next_owner;
  END IF;

  DELETE FROM public.chat_group_members
  WHERE group_id = p_group_id
    AND user_id = v_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'ownership_transferred', v_role = 'owner',
    'new_owner_id', CASE WHEN v_role = 'owner' THEN v_next_owner ELSE NULL END
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.leave_chat_group(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_chat_group(uuid) TO authenticated;
