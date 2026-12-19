CREATE OR REPLACE FUNCTION public.has_reacted_to_story(p_story_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT auth.uid() IS NOT NULL
     AND private.is_livora_account_active()
     AND EXISTS (
       SELECT 1
       FROM public.story_reactions AS r
       JOIN public.stories AS s ON s.id = r.story_id
       WHERE r.story_id = p_story_id
         AND r.actor_id = auth.uid()
         AND s.expires_at > pg_catalog.now()
     );
$function$;

REVOKE ALL ON FUNCTION public.has_reacted_to_story(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_reacted_to_story(uuid) TO authenticated;
