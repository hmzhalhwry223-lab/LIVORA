alter table public.story_highlight_items
add column if not exists mute_original_audio boolean not null default false;
