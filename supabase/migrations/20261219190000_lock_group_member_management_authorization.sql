CREATE OR REPLACE FUNCTION public.manage_chat_group_member(
  p_group_id uuid,
  p_target_user_id uuid,
  p_action text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_actor_id uuid := auth.uid();
  v_actor_role text;
  v_target_role text;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  -- Serialize member-management actions for this group.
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
    RAISE EXCEPTION 'Only current group admins can manage members';
  END IF;

  SELECT m.role
    INTO v_target_role
  FROM public.chat_group_members AS m
  WHERE m.group_id = p_group_id
    AND m.user_id = p_target_user_id
  FOR UPDATE;

  IF v_target_role IS NULL THEN
    RETURN false;
  END IF;

  IF p_action = 'remove' THEN
    IF p_target_user_id = v_actor_id THEN
      RAISE EXCEPTION 'Use leave group to remove yourself';
    END IF;

    IF v_target_role = 'owner' THEN
      RAISE EXCEPTION 'The group owner cannot be removed';
    END IF;

    IF v_actor_role <> 'owner' AND v_target_role = 'admin' THEN
      RAISE EXCEPTION 'Only the owner can remove admins';
    END IF;

    DELETE FROM public.chat_group_members
    WHERE group_id = p_group_id
      AND user_id = p_target_user_id;

    RETURN FOUND;
  ELSIF p_action IN ('promote', 'demote') THEN
    IF v_actor_role <> 'owner' THEN
      RAISE EXCEPTION 'Only the owner can change admin roles';
    END IF;

    IF p_target_user_id = v_actor_id OR v_target_role = 'owner' THEN
      RAISE EXCEPTION 'Invalid role target';
    END IF;

    UPDATE public.chat_group_members
    SET role = CASE WHEN p_action = 'promote' THEN 'admin' ELSE 'member' END
    WHERE group_id = p_group_id
      AND user_id = p_target_user_id;

    RETURN FOUND;
  ELSE
    RAISE EXCEPTION 'Unsupported member action';
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.manage_chat_group_member(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.manage_chat_group_member(uuid, uuid, text) TO authenticated;
