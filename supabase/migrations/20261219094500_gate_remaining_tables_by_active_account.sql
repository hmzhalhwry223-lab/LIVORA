-- Add the active-session gate to public tables whose existing RLS policies
-- did not yet include the shared restrictive account guard.
-- DEVELOPMENT BRANCH DRAFT ONLY. Depends on the ownership and active-session
-- migrations. Does not replace or broaden any existing row-ownership policy.

begin;

do $migration$
declare
  target_table text;
  target_tables text[] := array[
    'chat_conversation_hidden',
    'chat_conversation_settings',
    'chat_group_members',
    'chat_group_message_reactions',
    'chat_group_messages',
    'chat_groups',
    'chat_media_previews',
    'chat_message_hidden',
    'chat_message_reactions',
    'post_collaborators',
    'story_reactions',
    'story_views',
    'voice_rooms'
  ];
  policy_name text := 'Require active LIVORA account';
begin
  foreach target_table in array target_tables loop
    if to_regclass(format('public.%I', target_table)) is null then
      raise exception 'Expected public table %.% does not exist', 'public', target_table;
    end if;

    if not exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = target_table
        and policyname = policy_name
    ) then
      execute format(
        'create policy %I on public.%I as restrictive for all to authenticated using (private.is_livora_account_active()) with check (private.is_livora_account_active())',
        policy_name,
        target_table
      );
    end if;
  end loop;
end;
$migration$;

commit;
