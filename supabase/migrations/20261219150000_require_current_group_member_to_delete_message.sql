CREATE OR REPLACE FUNCTION public.delete_chat_group_message(p_message_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_group_id uuid;
  v_sender_id uuid;
  v_actor_id uuid := auth.uid();
  v_actor_role text;
  v_sender_role text;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  SELECT m.group_id, m.sender_id
    INTO v_group_id, v_sender_id
  FROM public.chat_group_messages AS m
  WHERE m.id = p_message_id
  FOR UPDATE;

  IF v_group_id IS NULL THEN
    RAISE EXCEPTION 'Message not found';
  END IF;

  v_actor_role := public.chat_group_member_role(v_group_id, v_actor_id);

  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'Only current group members can delete messages';
  END IF;

  v_sender_role := public.chat_group_member_role(v_group_id, v_sender_id);

  IF v_sender_id = v_actor_id THEN
    DELETE FROM public.chat_group_messages WHERE id = p_message_id;
    RETURN;
  END IF;

  IF v_actor_role = 'owner' THEN
    DELETE FROM public.chat_group_messages WHERE id = p_message_id;
    RETURN;
  END IF;

  IF v_actor_role = 'admin' AND v_sender_role = 'member' THEN
    DELETE FROM public.chat_group_messages WHERE id = p_message_id;
    RETURN;
  END IF;

  RAISE EXCEPTION 'Not allowed to delete this message';
END;
$function$;

REVOKE ALL ON FUNCTION public.delete_chat_group_message(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_chat_group_message(uuid) TO authenticated;
