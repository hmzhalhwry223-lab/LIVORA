-- Deliver @mention notifications for every text surface in LIVORA.
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type = any (array[
    'like','comment','comment_like','follow','system','message',
    'story_reaction','group_message','mention'
  ]));

create or replace function public.notify_livora_mentions()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_content text;
  v_actor uuid;
  v_post uuid;
  v_comment uuid;
  v_conversation uuid;
  v_group uuid;
  v_kind text;
  v_username text;
  v_recipient uuid;
  v_context text;
begin
  if tg_table_name = 'posts' then
    v_content := new.content;
    v_actor := new.user_id;
    v_post := new.id;
    v_kind := 'post';
  elsif tg_table_name = 'comments' then
    v_content := new.content;
    v_actor := new.user_id;
    v_post := new.post_id;
    v_comment := new.id;
    v_kind := 'comment';
  elsif tg_table_name = 'stories' then
    v_content := new.caption;
    v_actor := new.user_id;
    v_kind := 'story';
  elsif tg_table_name = 'messages' then
    v_content := new.content;
    v_actor := new.sender_id;
    v_conversation := new.conversation_id;
    v_kind := 'message';
  elsif tg_table_name = 'chat_group_messages' then
    v_content := new.content;
    v_actor := new.sender_id;
    v_group := new.group_id;
    v_kind := 'group_message';
  else
    return new;
  end if;

  if coalesce(v_content, '') = '' then return new; end if;

  for v_username in
    select distinct lower((m)[2])
    from regexp_matches(v_content, '(^|[^[:alnum:]_])@([a-zA-Z0-9_]{3,24})', 'g') as m
  loop
    select p.id into v_recipient
    from public.profiles p
    where lower(p.username) = v_username
    limit 1;

    if v_recipient is null or v_recipient = v_actor then
      v_recipient := null;
      continue;
    end if;

    v_context := case v_kind
      when 'post' then 'mentioned you in a post'
      when 'comment' then 'mentioned you in a comment'
      when 'story' then 'mentioned you in a story'
      when 'message' then 'mentioned you in a private message'
      else 'mentioned you in a group message'
    end;

    insert into public.notifications (
      user_id, actor_id, type, message, post_id, comment_id, conversation_id, group_id, is_read
    ) values (
      v_recipient, v_actor, 'mention', v_context, v_post, v_comment, v_conversation, v_group, false
    );
    v_recipient := null;
  end loop;

  return new;
end;
$$;

revoke all on function public.notify_livora_mentions() from public, anon, authenticated;

drop trigger if exists trg_livora_mentions_posts_insert on public.posts;
create trigger trg_livora_mentions_posts_insert after insert on public.posts
for each row execute function public.notify_livora_mentions();

drop trigger if exists trg_livora_mentions_posts_update on public.posts;
create trigger trg_livora_mentions_posts_update after update of content on public.posts
for each row when (old.content is distinct from new.content)
execute function public.notify_livora_mentions();

drop trigger if exists trg_livora_mentions_comments_insert on public.comments;
create trigger trg_livora_mentions_comments_insert after insert on public.comments
for each row execute function public.notify_livora_mentions();

drop trigger if exists trg_livora_mentions_comments_update on public.comments;
create trigger trg_livora_mentions_comments_update after update of content on public.comments
for each row when (old.content is distinct from new.content)
execute function public.notify_livora_mentions();

drop trigger if exists trg_livora_mentions_stories_insert on public.stories;
create trigger trg_livora_mentions_stories_insert after insert on public.stories
for each row execute function public.notify_livora_mentions();

drop trigger if exists trg_livora_mentions_stories_update on public.stories;
create trigger trg_livora_mentions_stories_update after update of caption on public.stories
for each row when (old.caption is distinct from new.caption)
execute function public.notify_livora_mentions();

drop trigger if exists trg_livora_mentions_messages_insert on public.messages;
create trigger trg_livora_mentions_messages_insert after insert on public.messages
for each row execute function public.notify_livora_mentions();

drop trigger if exists trg_livora_mentions_messages_update on public.messages;
create trigger trg_livora_mentions_messages_update after update of content on public.messages
for each row when (old.content is distinct from new.content)
execute function public.notify_livora_mentions();

drop trigger if exists trg_livora_mentions_group_messages_insert on public.chat_group_messages;
create trigger trg_livora_mentions_group_messages_insert after insert on public.chat_group_messages
for each row execute function public.notify_livora_mentions();

drop trigger if exists trg_livora_mentions_group_messages_update on public.chat_group_messages;
create trigger trg_livora_mentions_group_messages_update after update of content on public.chat_group_messages
for each row when (old.content is distinct from new.content)
execute function public.notify_livora_mentions();
