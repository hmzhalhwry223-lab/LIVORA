-- Restrict direct invocation of the SECURITY DEFINER trigger function.
-- The trigger remains attached to public.chat_groups; trigger execution does
-- not require browser roles to have direct EXECUTE permission on its function.
begin;

do $$
begin
  if not exists (
    select 1
    from pg_trigger t
    join pg_proc p on p.oid = t.tgfoid
    join pg_namespace n on n.oid = p.pronamespace
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace cn on cn.oid = c.relnamespace
    where n.nspname = 'public'
      and p.proname = 'add_chat_group_owner'
      and cn.nspname = 'public'
      and c.relname = 'chat_groups'
      and t.tgname = 'chat_group_owner_after_insert'
      and not t.tgisinternal
  ) then
    raise exception 'Expected chat_group_owner_after_insert trigger was not found; refusing to change function grants';
  end if;
end;
$$;

revoke all on function public.add_chat_group_owner() from public, anon, authenticated;

commit;
