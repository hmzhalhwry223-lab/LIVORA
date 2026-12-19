CREATE OR REPLACE FUNCTION public.set_chat_group_message_pin(
  p_message_id uuid,
  p_pinned boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_group_id uuid;
  v_actor_id uuid := auth.uid();
  v_role text;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  SELECT m.group_id
    INTO v_group_id
  FROM public.chat_group_messages AS m
  WHERE m.id = p_message_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Message not found';
  END IF;

  SELECT gm.role
    INTO v_role
  FROM public.chat_group_members AS gm
  WHERE gm.group_id = v_group_id
    AND gm.user_id = v_actor_id
  FOR UPDATE;

  IF v_role IS NULL OR v_role NOT IN ('owner', 'admin') THEN
    RAISE EXCEPTION 'Only current group admins can pin messages';
  END IF;

  UPDATE public.chat_group_messages
  SET pinned_at = CASE WHEN p_pinned THEN now() ELSE NULL END,
      pinned_by = CASE WHEN p_pinned THEN v_actor_id ELSE NULL END
  WHERE id = p_message_id
    AND group_id = v_group_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.set_chat_group_message_pin(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_chat_group_message_pin(uuid, boolean) TO authenticated;
