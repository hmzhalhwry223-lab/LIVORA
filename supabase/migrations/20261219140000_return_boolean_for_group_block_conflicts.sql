DROP FUNCTION public.get_chat_group_block_conflicts(uuid, uuid);

CREATE FUNCTION public.get_chat_group_block_conflicts(
  p_group_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT private.is_livora_account_active() THEN
    RAISE EXCEPTION 'LIVORA account is inactive';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.chat_group_members AS caller_member
    WHERE caller_member.group_id = p_group_id
      AND caller_member.user_id = auth.uid()
      AND caller_member.role IN ('owner', 'admin')
  ) THEN
    RAISE EXCEPTION 'Only group admins can inspect invitation conflicts';
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.chat_group_members AS existing_member
    JOIN public.user_blocks AS block_relation
      ON (
        (block_relation.blocker_id = p_user_id
          AND block_relation.blocked_user_id = existing_member.user_id)
        OR
        (block_relation.blocked_user_id = p_user_id
          AND block_relation.blocker_id = existing_member.user_id)
      )
    WHERE existing_member.group_id = p_group_id
      AND existing_member.user_id <> p_user_id
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_chat_group_block_conflicts(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_chat_group_block_conflicts(uuid, uuid) TO authenticated;