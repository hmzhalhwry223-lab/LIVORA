/**
 * Shared Reel ranking engine. Kept independent of React so production rules
 * can be exercised with deterministic Node tests.
 */
const SUMMARY_STOP_WORDS = new Set(["the","and","for","with","from","this","that","are","was","were","you","your","his","her","their","about","into","onto","then","than","when","what","where","who","how","has","have","had","its","not","but","all","one","two","في","من","على","الى","إلى","عن","هذا","هذه","ذلك","التي","الذي","مع","كان","كانت","هو","هي","هم","هن","ثم","كما","بعد","قبل","بين","عند","هناك","هنا","كل","بعض","تم","يتم","لدى","انه","إنه","أن","او","أو"]);

function summaryTerms(summary) {
  return [...new Set(String(summary || "").toLowerCase().match(/[\\p{L}\\p{N}]{3,}/gu) || [])]
    .filter((term) => !SUMMARY_STOP_WORDS.has(term));
}

export function rankReelRecommendations({ videoPosts, allPosts, events, followingIds = [], getTopics, now = Date.now() }) {
  const topicsForPost = (post) => [...new Set([
    ...getTopics(String(post?.text || "")),
    ...(Array.isArray(post?.recommendationTopics) ? post.recommendationTopics.filter((topic) => typeof topic === "string") : []),
  ])];
  const creatorInterest = new Map();
  const postInterest = new Map();
  const topicInterest = new Map();
  const summaryInterest = new Map();
  const postTopicScores = new Map();
  const notInterestedPostIds = new Set();
  const notInterestedTopics = new Map();
  const notInterestedSummaryTerms = new Map();
  const postById = new Map(allPosts.map((post) => [String(post.id), post]));
  for (const event of events) {
    const ageHours = Math.max(0, (now - new Date(event.created_at).getTime()) / 3600000);
    // Recent behavior should reshape recommendations within hours, not months.
    const recencyWeight = Math.exp(-Math.LN2 * ageHours / 6);
    const seconds = Math.max(0, Number(event.watch_ms) || 0) / 1000;
    const weight = event.event_type === "complete" ? 5
      : event.event_type === "rewatch" ? 6
      : event.event_type === "watch" ? Math.min(4, Math.max(0.5, seconds * 0.35))
      : event.event_type === "like" ? 4
      : event.event_type === "save" ? 5
      : event.event_type === "unsave" ? -1
      : event.event_type === "unlike" ? -1
      : event.event_type === "share" ? 6
      : event.event_type === "comment" ? 3
      : event.event_type === "play" ? 1
      : event.event_type === "skip" ? -2
      : event.event_type === "not_interested" ? -12 : 0;
    const score = weight * recencyWeight;
    const id = String(event.post_id);
    const sourcePost = postById.get(id);
    if (event.event_type === "not_interested") {
      notInterestedPostIds.add(id);
      if (sourcePost) {
        for (const topic of topicsForPost(sourcePost)) {
          notInterestedTopics.set(topic, (notInterestedTopics.get(topic) || 0) + recencyWeight);
        }
        for (const term of summaryTerms(sourcePost.recommendationSummary)) {
          notInterestedSummaryTerms.set(term, (notInterestedSummaryTerms.get(term) || 0) + recencyWeight);
        }
      }
    }
    postInterest.set(id, (postInterest.get(id) || 0) + score);
    if (sourcePost?.ownerId) creatorInterest.set(sourcePost.ownerId, (creatorInterest.get(sourcePost.ownerId) || 0) + score);
    if (sourcePost) for (const topic of topicsForPost(sourcePost)) {
      const key = `${id}::${topic}`;
      postTopicScores.set(key, (postTopicScores.get(key) || 0) + score);
    }
    if (sourcePost?.recommendationSummary) {
      for (const term of summaryTerms(sourcePost.recommendationSummary)) {
        summaryInterest.set(term, (summaryInterest.get(term) || 0) + score);
      }
    }
  }
  // Cap repeated feedback from a single reel so looping one clip cannot drown out
  // genuine interest across other reels in the same topic.
  for (const [id, score] of postInterest) postInterest.set(id, Math.max(-12, Math.min(30, score)));
  for (const score of postTopicScores.values()) {
    // Applied below per post/topic before aggregating topic affinity.
    void score;
  }
  for (const [key, score] of postTopicScores) {
    const separator = key.lastIndexOf("::");
    const topic = key.slice(separator + 2);
    const capped = Math.max(-12, Math.min(30, score));
    topicInterest.set(topic, (topicInterest.get(topic) || 0) + capped);
  }
  const rankedPosts = [...videoPosts]
    .filter((post) => !notInterestedPostIds.has(String(post.id)))
    .map((post, index) => {
    const creatorRaw = post.ownerId ? (creatorInterest.get(post.ownerId) || 0) : 0;
    // Cap publisher affinity so repeated views of one account cannot dominate the feed.
    const creator = Math.max(-8, Math.min(8, creatorRaw));
    const direct = postInterest.get(String(post.id)) || 0;
    const topics = topicsForPost(post);
    const topic = topics.reduce((total, key) => total + (topicInterest.get(key) || 0), 0);
    const summaryTokens = summaryTerms(post.recommendationSummary);
    const summaryMatch = summaryTokens.length
      ? summaryTokens.reduce((total, term) => total + (summaryInterest.get(term) || 0), 0) / Math.sqrt(summaryTokens.length)
      : 0;
    const followed = post.ownerId && followingIds.includes(post.ownerId) ? 2.5 : 0;
    const liked = post.liked ? 2 : 0;
    const popularity = Math.min(2, Math.log1p(Math.max(0, post.likes)) * 0.35);
    const topicDisinterest = topics.reduce((total, key) => total + (notInterestedTopics.get(key) || 0), 0);
    const summaryDisinterest = summaryTokens.length
      ? summaryTokens.reduce((total, term) => total + (notInterestedSummaryTerms.get(term) || 0), 0) / Math.sqrt(summaryTokens.length)
      : 0;
    const disinterestPenalty = topicDisinterest * 30 + summaryDisinterest * 12;
    return { post, index, score: direct * 1.5 + creator * 0.25 + topic * 2.2 + summaryMatch * 0.35 - disinterestPenalty + followed + liked + popularity, primaryTopic: topics[0] || null };
  }).sort((a, b) => b.score - a.score || a.index - b.index);

  // Diversify the entire feed, not only its opening five reels. Keep relevance
  // ranking as the default, but interleave other topics/creators when available.
  const ordered = [];
  const remaining = [...rankedPosts];
  const openingTopicCounts = new Map();
  const openingCreatorCounts = new Map();
  let lastTopic = null;
  let topicStreak = 0;
  let lastCreator = null;
  let creatorStreak = 0;

  while (remaining.length) {
    // Topic diversity has priority over creator diversity. A creator-repeat
    // constraint must never force the feed to break the topic-streak limit.
    const isWithinTopicStreakLimit = (candidate) =>
      !(candidate.primaryTopic && candidate.primaryTopic === lastTopic && topicStreak >= 2);
    const isWithinCreatorStreakLimit = (candidate) =>
      !(candidate.post.ownerId && candidate.post.ownerId === lastCreator && creatorStreak >= 2);
    const isWithinStreakLimits = (candidate) =>
      isWithinTopicStreakLimit(candidate) && isWithinCreatorStreakLimit(candidate);
    const isWithinOpeningLimits = (candidate) => {
      if (ordered.length >= 5) return true;
      const topicCount = candidate.primaryTopic ? (openingTopicCounts.get(candidate.primaryTopic) || 0) : 0;
      const creatorCount = candidate.post.ownerId ? (openingCreatorCounts.get(candidate.post.ownerId) || 0) : 0;
      return !(candidate.primaryTopic && topicCount >= 3)
        && !(candidate.post.ownerId && creatorCount >= 2);
    };

    let nextIndex = remaining.findIndex((candidate) => isWithinStreakLimits(candidate) && isWithinOpeningLimits(candidate));
    // If creator limits conflict with topic diversity, relax creator limits first.
    if (nextIndex < 0) nextIndex = remaining.findIndex((candidate) => isWithinTopicStreakLimit(candidate) && isWithinOpeningLimits(candidate));
    if (nextIndex < 0) nextIndex = remaining.findIndex(isWithinTopicStreakLimit);
    // Only repeat a topic when no other topic remains available.
    if (nextIndex < 0) nextIndex = remaining.findIndex(isWithinCreatorStreakLimit);
    if (nextIndex < 0) nextIndex = 0;

    const [next] = remaining.splice(nextIndex, 1);
    ordered.push(next);
    if (ordered.length <= 5) {
      if (next.primaryTopic) openingTopicCounts.set(next.primaryTopic, (openingTopicCounts.get(next.primaryTopic) || 0) + 1);
      if (next.post.ownerId) openingCreatorCounts.set(next.post.ownerId, (openingCreatorCounts.get(next.post.ownerId) || 0) + 1);
    }

    if (next.primaryTopic && next.primaryTopic === lastTopic) topicStreak += 1;
    else { lastTopic = next.primaryTopic; topicStreak = next.primaryTopic ? 1 : 0; }
    const creator = next.post.ownerId || null;
    if (creator && creator === lastCreator) creatorStreak += 1;
    else { lastCreator = creator; creatorStreak = creator ? 1 : 0; }
  }

  return ordered.map((item) => item.post);
}
