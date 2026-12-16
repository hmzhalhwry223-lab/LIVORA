import assert from "node:assert/strict";
import { rankReelRecommendations } from "../src/reelRecommendationEngine.js";
const now = Date.parse("2026-12-16T00:00:00.000Z");
const posts = [
 {id:"c1",ownerId:"creator1",text:"#cars BMW",likes:120},
 {id:"g1",ownerId:"creator2",text:"#gaming",likes:90},
 {id:"g2",ownerId:"creator2",text:"#gaming",likes:60},
 {id:"f1",ownerId:"creator3",text:"#food",likes:45},
 {id:"m1",ownerId:"creator4",text:"#music",likes:80},
 {id:"c2",ownerId:"creator1",text:"#cars Mercedes",likes:200},
 {id:"x1",ownerId:"creator5",text:"#comedy",likes:30},
 {id:"c3",ownerId:"creator6",text:"#cars Audi",likes:70},
];
const getTopics = text => {
 const s=text.toLowerCase();
 return s.includes("car")||s.includes("bmw")||s.includes("mercedes")||s.includes("audi")?["cars"]:
 s.includes("gaming")?["gaming"]:s.includes("food")?["food"]:s.includes("music")?["music"]:["comedy"];
};
const visualPosts = [
 {id:"visual1",ownerId:"visualCreator",text:"",recommendationTopics:["nature"],recommendationSummary:"A quiet forest with trees and a river at sunset",likes:0},
 {id:"visual2",ownerId:"anotherCreator",text:"",recommendationTopics:["nature"],recommendationSummary:"A green forest and flowing river in a natural landscape",likes:0},
 {id:"plain1",ownerId:"plainCreator",text:"",recommendationTopics:[],recommendationSummary:"A funny comedy sketch with jokes and laughter",likes:0},
];
const summaryOnlyPosts = [
 {id:"summary1",ownerId:"summaryCreator",text:"",recommendationTopics:[],recommendationSummary:"A black sports car drifting through a city street at night",likes:0},
 {id:"summary2",ownerId:"otherCreator",text:"",recommendationTopics:[],recommendationSummary:"A performance car racing along a highway at night",likes:0},
 {id:"summary3",ownerId:"unrelatedCreator",text:"",recommendationTopics:[],recommendationSummary:"A chef prepares fresh pasta in a kitchen",likes:0},
];
const run = events => rankReelRecommendations({videoPosts:posts,allPosts:posts,events,getTopics,now});
const runVisual = events => rankReelRecommendations({videoPosts:visualPosts,allPosts:visualPosts,events,getTopics,now});
const runSummaryOnly = events => rankReelRecommendations({videoPosts:summaryOnlyPosts,allPosts:summaryOnlyPosts,events,getTopics,now});
const event = (post_id,event_type,watch_ms=0)=>({post_id,event_type,watch_ms,created_at:new Date(now).toISOString()});
const neutral=run([]);
assert.equal(neutral.length,posts.length,"all reels remain in the feed");
const positive=run([event("c1","watch",5000),event("c1","rewatch")]);
const negative=run([event("c1","not_interested")]);
assert.ok(!negative.some(p=>p.id==="c1"),"a reel marked not interested must be removed from recommendations");
assert.ok(negative.findIndex(p=>p.id==="c2") > negative.findIndex(p=>p.id==="g1"),"not-interested feedback must strongly demote reels from the same topic");
const repeated=run(Array.from({length:20},()=>event("c1","rewatch")));
assert.ok(repeated.slice(0,5).filter(p=>p.ownerId==="creator1").length<=2,"one creator must not occupy over two of opening five when alternatives exist");
assert.equal(new Set(repeated.map(p=>p.id)).size,posts.length,"diversification must not remove or duplicate reels");
const longFeed = [
 ...Array.from({length:10},(_,i)=>({id:`car${i}`,ownerId:`carCreator${i}`,text:"#cars sports car",recommendationTopics:["cars"],recommendationSummary:"A sports car driving on a road",likes:1000})),
 ...Array.from({length:3},(_,i)=>({id:`game${i}`,ownerId:`gameCreator${i}`,text:"#gaming",recommendationTopics:["gaming"],recommendationSummary:"A video game scene",likes:1})),
 ...Array.from({length:3},(_,i)=>({id:`food${i}`,ownerId:`foodCreator${i}`,text:"#food",recommendationTopics:["food"],recommendationSummary:"A chef cooking food",likes:1})),
];
const longFeedRanked = rankReelRecommendations({
 videoPosts:longFeed,allPosts:longFeed,
 events:[...Array.from({length:20},()=>event("car0","rewatch"))],
 getTopics,now,
});
let carStreak = 0;
let previousTopic = null;
for (const post of longFeedRanked) {
 const topic = post.recommendationTopics?.[0] || getTopics(post.text)[0] || null;
 carStreak = topic === "cars" ? (previousTopic === "cars" ? carStreak + 1 : 1) : 0;
 assert.ok(carStreak <= 2,"the full feed must avoid more than two consecutive reels of one topic when alternatives exist");
 previousTopic = topic;
}
assert.equal(new Set(longFeedRanked.map(p=>p.id)).size,longFeed.length,"full-feed diversification must preserve every reel");
const creatorConflictPosts = [
 {id:"cars-a",ownerId:"sameCreator",text:"#cars",recommendationTopics:["cars"],likes:100},
 {id:"cars-b",ownerId:"sameCreator",text:"#cars",recommendationTopics:["cars"],likes:100},
 {id:"cars-c",ownerId:"otherCarCreator",text:"#cars",recommendationTopics:["cars"],likes:100},
 {id:"game-a",ownerId:"sameCreator",text:"#gaming",recommendationTopics:["gaming"],likes:1},
 {id:"game-b",ownerId:"gameCreator",text:"#gaming",recommendationTopics:["gaming"],likes:1},
];
const creatorConflictRanked = rankReelRecommendations({
 videoPosts:creatorConflictPosts,allPosts:creatorConflictPosts,
 events:[...Array.from({length:20},()=>event("cars-a","rewatch"))],
 getTopics,now,
});
assert.notEqual(creatorConflictRanked[2].recommendationTopics[0],"cars","creator repetition must not override the two-topic streak limit when another topic is available");
const visualPositive=runVisual([event("visual1","rewatch")]);
assert.ok(visualPositive.findIndex(p=>p.id==="visual2") < visualPositive.findIndex(p=>p.id==="plain1"),"visual analysis topics must transfer interest to reels with no caption or hashtag");
assert.equal(visualPositive.length,visualPosts.length,"visual-topic ranking must preserve every reel");
const summaryPositive=runSummaryOnly([event("summary1","rewatch")]);
assert.ok(summaryPositive.findIndex(p=>p.id==="summary2") < summaryPositive.findIndex(p=>p.id==="summary3"),"AI summary terms must transfer interest even when captions and hashtags are empty");
assert.equal(summaryPositive.length,summaryOnlyPosts.length,"summary matching must preserve every reel");
const summaryNegative=runSummaryOnly([event("summary1","not_interested")]);
assert.ok(!summaryNegative.some(p=>p.id==="summary1"),"a captionless reel marked not interested must be removed");
assert.ok(summaryNegative.findIndex(p=>p.id==="summary2") > summaryNegative.findIndex(p=>p.id==="summary3"),"AI summary terms must demote similar reels even without captions or hashtags");
console.log("PASS: neutral feed keeps all reels");
console.log("PASS: positive/negative topic feedback changes ranking");
console.log("PASS: creator weighting is capped and opening feed diversified");
console.log("PASS: visual-analysis topics personalize captionless reels");

console.log("PASS: AI summary terms personalize captionless reels");


// End-to-end style simulation: mixed interests, captionless reels, and diverse feed.
// The only source of content labels here is simulated visual-analysis metadata.
const simulationPosts = [
  ...Array.from({length:6},(_,i)=>({id:`sim-car-${i}`,ownerId:`car-creator-${i}`,text:"",recommendationTopics:["cars"],recommendationSummary:"",likes:5})),
  ...Array.from({length:5},(_,i)=>({id:`sim-music-${i}`,ownerId:`music-creator-${i}`,text:"",recommendationTopics:["music"],recommendationSummary:"",likes:5})),
  ...Array.from({length:5},(_,i)=>({id:`sim-game-${i}`,ownerId:`game-creator-${i}`,text:"",recommendationTopics:["gaming"],recommendationSummary:"",likes:5})),
  ...Array.from({length:4},(_,i)=>({id:`sim-tech-${i}`,ownerId:`tech-creator-${i}`,text:"",recommendationTopics:["technology"],recommendationSummary:"",likes:5})),
  ...Array.from({length:4},(_,i)=>({id:`sim-travel-${i}`,ownerId:`travel-creator-${i}`,text:"",recommendationTopics:["travel"],recommendationSummary:"",likes:5})),
];
const simulationEvents = [
  event("sim-car-0","play"),
  event("sim-car-0","watch",9000),
  event("sim-car-0","complete"),
  event("sim-car-0","rewatch"),
  event("sim-car-0","like"),
  event("sim-car-0","save"),
  event("sim-car-1","watch",7000),
  event("sim-car-1","complete"),
  event("sim-car-2","like"),
  event("sim-game-0","watch",5000),
  event("sim-game-0","complete"),
  event("sim-tech-0","watch",3000),
  event("sim-music-0","play"),
  event("sim-music-0","skip",900),
  event("sim-music-1","play"),
  event("sim-music-1","skip",700),
];
const simulationRanked = rankReelRecommendations({
  videoPosts:simulationPosts,
  allPosts:simulationPosts,
  events:simulationEvents,
  getTopics:() => [],
  now,
});
const simulationTopFive = simulationRanked.slice(0,5);
const topicOf = post => post.recommendationTopics[0];
assert.equal(simulationRanked.length,simulationPosts.length,"simulation must preserve all eligible reels");
assert.equal(new Set(simulationRanked.map(post=>post.id)).size,simulationPosts.length,"simulation must not duplicate reels");
assert.ok(simulationTopFive.filter(post=>topicOf(post)==="cars").length >= 2,"strong positive car behavior should place multiple car reels in the opening five");
assert.ok(simulationTopFive.some(post=>topicOf(post)==="gaming"),"a secondary positive interest should remain represented");
assert.ok(!simulationTopFive.every(post=>topicOf(post)==="cars"),"topic diversification should prevent a single-topic opening feed");
let simStreak=0;
let simPrevious=null;
for (let i=0;i<simulationRanked.length;i++) {
  const post=simulationRanked[i];
  const topic=topicOf(post);
  simStreak=topic===simPrevious?simStreak+1:1;
  const otherTopicsRemain=simulationRanked.slice(i+1).some(candidate=>topicOf(candidate)!==topic);
  assert.ok(simStreak<=2 || !otherTopicsRemain,"simulation should avoid long consecutive runs of one topic while alternative topics remain");
  simPrevious=topic;
}
const musicDisinterest = rankReelRecommendations({
  videoPosts:simulationPosts,
  allPosts:simulationPosts,
  events:[event("sim-music-0","not_interested")],
  getTopics:() => [],
  now,
});
assert.ok(!musicDisinterest.some(post=>post.id==="sim-music-0"),"not interested must exclude the selected reel");
assert.ok(musicDisinterest.findIndex(post=>topicOf(post)==="music") > musicDisinterest.findIndex(post=>topicOf(post)==="cars"),"not interested should demote similar music-topic reels");
console.log("PASS: mixed-interest simulation with AI topics and no hashtags");
console.log("PASS: strong interests rise while secondary interests and diversity remain");
console.log("PASS: negative feedback removes the selected reel and demotes similar content");

// GTA-style live test: compare a neutral feed with recent positive feedback
// on one gaming reel. This checks topic transfer, not only the liked reel itself.
const gtaFeed = [
  ...Array.from({length:5},(_,i)=>({id:`gta-car-${i}`,ownerId:`gta-car-creator-${i}`,text:"",recommendationTopics:["cars"],recommendationSummary:"",likes:150-i*5})),
  ...Array.from({length:5},(_,i)=>({id:`gta-game-${i}`,ownerId:`gta-game-creator-${i}`,text:"",recommendationTopics:["gaming"],recommendationSummary:"",likes:30-i})),
  ...Array.from({length:3},(_,i)=>({id:`gta-tech-${i}`,ownerId:`gta-tech-creator-${i}`,text:"",recommendationTopics:["technology"],recommendationSummary:"",likes:60-i})),
];
const rankGtaFeed = events => rankReelRecommendations({
  videoPosts:gtaFeed, allPosts:gtaFeed, events, getTopics:() => [], now,
});
const neutralGta = rankGtaFeed([]);
const positiveGtaEvents = [
  ...Array.from({length:13},()=>event("gta-game-0","play")),
  ...Array.from({length:8},()=>event("gta-game-0","watch",5000)),
  event("gta-game-0","complete"),
  event("gta-game-0","complete"),
  event("gta-game-0","rewatch"),
  event("gta-game-0","rewatch"),
  event("gta-game-0","like"),
];
const personalizedGta = rankGtaFeed(positiveGtaEvents);
const neutralGamingCount = neutralGta.slice(0,5).filter(post=>post.recommendationTopics[0]==="gaming").length;
const personalizedGamingCount = personalizedGta.slice(0,5).filter(post=>post.recommendationTopics[0]==="gaming").length;
assert.ok(personalizedGamingCount > neutralGamingCount,
  "recent GTA-like watch/complete/rewatch/like feedback should increase gaming reels in the opening five");
assert.ok(personalizedGta.findIndex(post=>post.id==="gta-game-1") < neutralGta.findIndex(post=>post.id==="gta-game-1"),
  "positive feedback on GTA should improve the rank of a different gaming reel");
console.log("PASS: GTA-style positive feedback transfers interest to other gaming reels");

