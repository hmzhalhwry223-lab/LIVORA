export type ReelRecommendationPost = { id: string | number; ownerId?: string | null; text: string; recommendationTopics?: string[]; liked?: boolean; likes?: number };
export type ReelRecommendationEvent = { post_id: string | number; event_type: string; watch_ms?: number; created_at: string };
export function rankReelRecommendations<T extends ReelRecommendationPost>(args: {
  videoPosts: T[]; allPosts: T[]; events: ReelRecommendationEvent[];
  followingIds?: string[]; getTopics: (text: string) => string[]; now?: number;
}): T[];
