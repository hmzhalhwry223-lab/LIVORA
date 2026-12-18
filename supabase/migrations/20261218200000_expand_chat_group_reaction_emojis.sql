alter table public.chat_group_message_reactions
  drop constraint if exists chat_group_message_reactions_emoji_check;

alter table public.chat_group_message_reactions
  add constraint chat_group_message_reactions_emoji_check
  check (emoji in (
    '❤️','😂','😮','😢','👍','🔥','😍','🥰','😘','😭','🤣','😡',
    '👏','🙏','💯','🎉','🥳','🤔','😎','🤩','💔','✨','💚','🙌',
    '👀','🤝','😴','🤯','😅','🫡'
  ));