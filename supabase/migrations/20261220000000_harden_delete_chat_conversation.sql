CREATE OR REPLACE FUNCTION public.delete_chat_conversation_for_everyone(p_conversation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_conversation public.conversations;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  SELECT c.*
    INTO v_conversation
  FROM public.conversations AS c
  WHERE c.id = p_conversation_id
  FOR UPDATE;

  IF NOT FOUND
     OR (v_user_id <> v_conversation.participant_1
         AND v_user_id <> v_conversation.participant_2) THEN
    RAISE EXCEPTION 'Not authorized to delete this conversation';
  END IF;

  DELETE FROM public.conversations
  WHERE id = p_conversation_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.delete_chat_conversation_for_everyone(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_chat_conversation_for_everyone(uuid) TO authenticated;
