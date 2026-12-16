import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const allowedTopics = [
  "gaming", "cars", "sports", "food", "technology", "travel",
  "animals", "beauty", "fashion", "comedy", "education", "music",
];

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Authentication required" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const publishableKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}";
    const publishableKeys = JSON.parse(publishableKeysRaw);
    const publishableKey = publishableKeys.default || Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !publishableKey) {
      return jsonResponse({ error: "Supabase authentication is not configured" }, 500);
    }

    const supabase = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return jsonResponse({ error: "Invalid session" }, 401);

    const body = await req.json();
    const postId = typeof body.postId === "string" ? body.postId : "";
    const frames = Array.isArray(body.frames) ? body.frames : [];
    if (!postId || frames.length < 2 || frames.length > 5) {
      return jsonResponse({ error: "Provide a postId and 2 to 5 video frames" }, 400);
    }

    const { data: post, error: postError } = await supabase
      .from("posts")
      .select("id,user_id")
      .eq("id", postId)
      .maybeSingle();
    if (postError || !post) return jsonResponse({ error: "Reel not found or not accessible" }, 404);
    if (post.user_id !== authData.user.id) {
      return jsonResponse({ error: "You can only analyze your own Reels" }, 403);
    }

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) return jsonResponse({ error: "Gemini is not configured yet. Add GEMINI_API_KEY to Supabase Edge Function secrets." }, 503);

    const imageParts = [];
    for (const frame of frames) {
      if (!frame || frame.mimeType !== "image/jpeg" || typeof frame.data !== "string" ||
          frame.data.length > 1_400_000 || !/^[A-Za-z0-9+/]+=*$/.test(frame.data)) {
        return jsonResponse({ error: "Each frame must be a JPEG image under 1 MB" }, 400);
      }
      imageParts.push({ inline_data: { mime_type: "image/jpeg", data: frame.data } });
    }

    const prompt = [
      "Classify the main visible subject of this short social video using only the supplied sampled frames.",
      "Return JSON only with keys: topics (array), summary (short string), confidence (number from 0 to 1).",
      "topics must contain only these labels: " + allowedTopics.join(", ") + ".",
      "Return at most 3 topics. If the frames are unclear, return an empty topics array and low confidence.",
      "Do not infer a topic from text overlays alone when the visual subject contradicts it.",
    ].join(" ");

    const geminiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }, ...imageParts] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                topics: { type: "ARRAY", items: { type: "STRING", enum: allowedTopics } },
                summary: { type: "STRING" },
                confidence: { type: "NUMBER" },
              },
              required: ["topics", "summary", "confidence"],
            },
          },
        }),
      },
    );

    const result = await geminiResponse.json();
    if (!geminiResponse.ok) {
      console.error("Gemini video-frame analysis failed", geminiResponse.status, result);
      return jsonResponse({ error: "Video analysis provider failed", providerStatus: geminiResponse.status }, 502);
    }

    const raw = result?.candidates?.[0]?.content?.parts?.find((part: { text?: string }) => part.text)?.text;
    if (!raw) return jsonResponse({ error: "Gemini returned no classification" }, 502);
    const parsed = JSON.parse(raw);
    const topics = Array.isArray(parsed.topics)
      ? [...new Set(parsed.topics.filter((topic: string) => allowedTopics.includes(topic)))].slice(0, 3)
      : [];

    const summary = String(parsed.summary || "").slice(0, 240);
    const confidence = Math.max(0, Math.min(1, Number(parsed.confidence) || 0));

    const { error: saveError } = await supabase
      .from("reel_content_analysis")
      .upsert({
        post_id: postId,
        user_id: authData.user.id,
        topics,
        summary,
        confidence,
        model: "gemini-3.5-flash-lite",
        analyzed_at: new Date().toISOString(),
      }, { onConflict: "post_id" });

    if (saveError) {
      console.error("Could not save reel content analysis", saveError);
      return jsonResponse({ error: "Analysis completed but could not be saved" }, 500);
    }

    return jsonResponse({ postId, topics, summary, confidence });
  } catch (error) {
    console.error("analyze-reel error", error);
    return jsonResponse({ error: "Unexpected video analysis error" }, 500);
  }
});
