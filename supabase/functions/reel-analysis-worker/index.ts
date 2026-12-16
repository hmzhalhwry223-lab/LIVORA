import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedTopics = [
  "gaming", "cars", "sports", "food", "technology", "travel",
  "animals", "beauty", "fashion", "comedy", "education", "music",
  "motivation", "nature", "lifestyle", "art",
];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function getStoragePath(value: string): string | null {
  try {
    const pathname = /^https?:\/\//i.test(value)
      ? new URL(value).pathname
      : value.split(/[?#]/, 1)[0];
    const marker = "/livora-post-media/";
    const index = pathname.indexOf(marker);
    const path = index >= 0 ? pathname.slice(index + marker.length) : pathname.replace(/^\/+/, "");
    return path ? decodeURIComponent(path) : null;
  } catch {
    return null;
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
  }
  return btoa(binary);
}

async function analyzeVideo(apiKey: string, bytes: Uint8Array | null, mimeType: string, fileUri?: string, model = "gemini-3.5-flash-lite") {
  const prompt = [
    "Analyze this entire social video from beginning to end using both its visual content and audio when present. Preserve the original video; this request changes analysis sampling only.",
    "Classify the main subject and viewer-relevant themes. Ignore unrelated metadata.",
    "Return JSON only with keys: topics (array), summary (short string), confidence (number from 0 to 1).",
    "topics must contain only these labels: " + allowedTopics.join(", ") + ".",
    "Return 1 to 3 topics when reliable evidence exists; use an empty array only when the video is genuinely uninterpretable.",
    "Use the spoken language, on-screen text, actions, objects, setting, and soundtrack as evidence.",
    "Keep summary factual and concise, without guessing identities or sensitive personal attributes.",
  ].join(" ");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            ...(fileUri
              ? [{
                  file_data: { mime_type: mimeType, file_uri: fileUri },
                  ...(model === "gemini-3.5-flash-lite" ? { mediaProcessing: "AGENTIC" } : {}),
                }]
              : [{
                  inline_data: { mime_type: mimeType, data: toBase64(bytes!) },
                  ...(model === "gemini-3.5-flash-lite" ? { mediaProcessing: "AGENTIC" } : {}),
                }]),
          ],
        }],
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

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Gemini video analysis failed", response.status, result);
    throw new Error(`Gemini provider returned ${response.status}`);
  }
  const raw = result?.candidates?.[0]?.content?.parts?.find((part: { text?: string }) => part.text)?.text;
  if (!raw) throw new Error("Gemini returned no video classification");
  const parsed = JSON.parse(raw);
  const topics = Array.isArray(parsed.topics)
    ? [...new Set(parsed.topics.filter((topic: string) => allowedTopics.includes(topic)))].slice(0, 3)
    : [];
  return {
    topics,
    summary: String(parsed.summary || "").slice(0, 500),
    confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0)),
    model,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  const workerSecret = Deno.env.get("REEL_WORKER_SECRET");
  if (!supabaseUrl || !serviceRoleKey || !geminiKey || !workerSecret) {
    return json({ error: "Worker secrets are not configured" }, 503);
  }

  // The Edge Gateway JWT check is disabled for this function; authenticate
  // every invocation here with a dedicated high-entropy server-only secret.
  const suppliedSecret = req.headers.get("x-livora-worker-secret") || "";
  let mismatch = suppliedSecret.length ^ workerSecret.length;
  const compareLength = Math.max(suppliedSecret.length, workerSecret.length);
  for (let i = 0; i < compareLength; i++) {
    mismatch |= (suppliedSecret.charCodeAt(i) || 0) ^ (workerSecret.charCodeAt(i) || 0);
  }
  if (mismatch !== 0) return json({ error: "Unauthorized" }, 401);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: messages, error: queueError } = await admin.rpc("read_reel_analysis_queue", {
    p_limit: 1,
  });
  if (queueError) {
    console.error("Could not read reel analysis queue", queueError);
    return json({ error: "Queue read failed" }, 500);
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return json({ processed: 0, message: "Queue empty" });
  }

  const message = messages[0];
  const msgId = Number(message.msg_id);
  const jobId = message.message?.job_id;
  if (!jobId || !Number.isFinite(msgId)) {
    await admin.rpc("ack_reel_analysis_queue", { p_msg_id: msgId });
    return json({ processed: 0, error: "Invalid queue message" }, 500);
  }

  const { data: job, error: jobError } = await admin
    .from("reel_analysis_jobs")
    .select("id,user_id,post_id,media_url,status,attempts")
    .eq("id", String(jobId))
    .maybeSingle();

  if (jobError) {
    console.error("Could not load reel analysis job", { jobId: String(jobId), error: jobError.message });
    return json({ processed: 0, error: "Job lookup failed", detail: jobError.message }, 500);
  }
  if (!job) {
    console.error("Queue message references a missing reel analysis job", { jobId: String(jobId), msgId });
    await admin.rpc("ack_reel_analysis_queue", { p_msg_id: msgId });
    return json({ processed: 0, error: "Job not found", jobId: String(jobId) }, 404);
  }

  if (job.status === "completed") {
    await admin.rpc("ack_reel_analysis_queue", { p_msg_id: msgId });
    return json({ processed: 0, skipped: "Already completed" });
  }

  const attempt = Number(job.attempts || 0) + 1;
  await admin.from("reel_analysis_jobs").update({
    status: "processing",
    attempts: attempt,
    last_error: null,
    updated_at: new Date().toISOString(),
  }).eq("id", job.id);

  try {
    const path = getStoragePath(job.media_url);
    if (!path) throw new Error("Invalid stored media path");

    const { data: signed, error: signedError } = await admin.storage
      .from("livora-post-media")
      .createSignedUrl(path, 600);
    if (signedError || !signed?.signedUrl) throw new Error("Could not authorize stored video download");

    const ext = path.split(".").pop()?.toLowerCase();
    const inferredMime = ext === "webm" ? "video/webm" : ext === "mov" ? "video/quicktime" : "video/mp4";
    if (!["video/mp4", "video/webm", "video/quicktime", "video/mpeg", "video/ogg"].includes(inferredMime)) {
      throw new Error("Unsupported video format for server analysis");
    }

    let result;
    try {
      // Prefer the primary fast model and switch to a separate video-capable
      // Flash-Lite capacity pool immediately when the provider is overloaded.
      result = await analyzeVideo(geminiKey, null, inferredMime, signed.signedUrl);
    } catch (directUrlError) {
      const directErrorMessage = directUrlError instanceof Error ? directUrlError.message : "Unknown direct URL error";
      if (/returned (429|500|502|503|504)/.test(directErrorMessage)) {
        console.warn("Primary Gemini model is temporarily unavailable; switching model without re-uploading video", {
          reason: directErrorMessage,
          fallbackModel: "gemini-3.1-flash-lite",
        });
        result = await analyzeVideo(geminiKey, null, inferredMime, signed.signedUrl, "gemini-3.1-flash-lite");
      } else {
        console.warn("Gemini direct signed-URL analysis failed; falling back to inline upload", {
          reason: directErrorMessage,
        });
        const videoResponse = await fetch(signed.signedUrl, { signal: AbortSignal.timeout(45000) });
      if (!videoResponse.ok) throw new Error(`Video download failed: ${videoResponse.status}`);
      const contentLength = Number(videoResponse.headers.get("content-length") || 0);
      if (contentLength > 45 * 1024 * 1024) throw new Error("Video exceeds the 45 MB server analysis limit");
      const bytes = new Uint8Array(await videoResponse.arrayBuffer());
      if (!bytes.length || bytes.length > 45 * 1024 * 1024) {
        throw new Error("Video is empty or exceeds the 45 MB server analysis limit");
      }
      let mimeType = (videoResponse.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!mimeType.startsWith("video/")) mimeType = inferredMime;
      if (!["video/mp4", "video/webm", "video/quicktime", "video/mpeg", "video/ogg"].includes(mimeType)) {
        throw new Error("Unsupported video format for server analysis");
      }
        try {
          result = await analyzeVideo(geminiKey, bytes, mimeType);
        } catch (inlineError) {
          const inlineMessage = inlineError instanceof Error ? inlineError.message : "Unknown Gemini error";
          if (!/returned (429|500|502|503|504)/.test(inlineMessage)) throw inlineError;
          console.warn("Primary Gemini model unavailable for inline video; switching to fallback model", {
            reason: inlineMessage,
            fallbackModel: "gemini-3.1-flash-lite",
          });
          result = await analyzeVideo(geminiKey, bytes, mimeType, undefined, "gemini-3.1-flash-lite");
        }
      }
    }
    const { error: saveError } = await admin.from("reel_content_analysis").upsert({
      post_id: job.post_id,
      user_id: job.user_id,
      topics: result.topics,
      summary: result.summary,
      confidence: result.confidence,
      model: `${result.model}-video`,
      analyzed_at: new Date().toISOString(),
    }, { onConflict: "post_id" });
    if (saveError) throw new Error("Analysis was generated but could not be saved");

    await admin.from("reel_analysis_jobs").update({
      status: "completed",
      last_error: null,
      updated_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    }).eq("id", job.id);
    await admin.rpc("ack_reel_analysis_queue", { p_msg_id: msgId });

    return json({ processed: 1, postId: job.post_id, topics: result.topics, confidence: result.confidence });
  } catch (error) {
    const messageText = error instanceof Error ? error.message : "Unknown worker error";
    const terminal = attempt >= 4;
    await admin.from("reel_analysis_jobs").update({
      status: terminal ? "failed" : "queued",
      last_error: messageText.slice(0, 300),
      updated_at: new Date().toISOString(),
    }).eq("id", job.id);

    if (terminal) {
      await admin.rpc("ack_reel_analysis_queue", { p_msg_id: msgId });
    }
    console.error("Reel analysis worker job failed", { jobId, attempt, terminal, error: messageText });
    return json({ processed: 0, retrying: !terminal, failed: terminal, error: messageText }, terminal ? 422 : 503);
  }
});
