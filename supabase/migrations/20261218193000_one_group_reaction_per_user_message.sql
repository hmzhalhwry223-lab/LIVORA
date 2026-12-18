-- Keep one reaction per user on each group message.
WITH ranked AS (
  SELECT id,
         row_number() OVER (
           PARTITION BY message_id, user_id
           ORDER BY created_at DESC NULLS LAST, id DESC
         ) AS rn
  FROM public.chat_group_message_reactions
)
DELETE FROM public.chat_group_message_reactions r
USING ranked d
WHERE r.id = d.id AND d.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS chat_group_message_reactions_one_per_user_message
ON public.chat_group_message_reactions (message_id, user_id);
