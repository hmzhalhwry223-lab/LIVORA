CREATE OR REPLACE FUNCTION public.update_chat_group_details(
  p_group_id uuid,
  p_name text,
  p_avatar_url text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_actor_id uuid := auth.uid();
  v_actor_role text;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  SELECT m.role
    INTO v_actor_role
  FROM public.chat_group_members AS m
  WHERE m.group_id = p_group_id
    AND m.user_id = v_actor_id
  FOR UPDATE;

  IF v_actor_role IS NULL OR v_actor_role NOT IN ('owner', 'admin') THEN
    RAISE EXCEPTION 'Only current group admins can edit group details';
  END IF;

  IF p_name IS NULL OR char_length(btrim(p_name)) NOT BETWEEN 1 AND 80 THEN
    RAISE EXCEPTION 'Group name must be between 1 and 80 characters';
  END IF;

  UPDATE public.chat_groups
  SET name = btrim(p_name),
      avatar_url = CASE
        WHEN p_avatar_url IS NULL THEN avatar_url
        ELSE nullif(btrim(p_avatar_url), '')
      END,
      updated_at = now()
  WHERE id = p_group_id;

  RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION public.update_chat_group_details(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_chat_group_details(uuid, text, text) TO authenticated;
