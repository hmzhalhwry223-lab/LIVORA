create or replace function public.notify_new_follower()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.follower_id is null
     or new.following_id is null
     or new.follower_id = new.following_id then
    return new;
  end if;

  insert into public.notifications (user_id, actor_id, type, message, is_read)
  values (
    new.following_id,
    new.follower_id,
    'follow',
    'started following you',
    false
  );

  return new;
end;
$function$;

revoke all on function public.notify_new_follower() from public, anon, authenticated;

drop trigger if exists user_follows_notify_new_follower on public.user_follows;

create trigger user_follows_notify_new_follower
after insert on public.user_follows
for each row
execute function public.notify_new_follower();
