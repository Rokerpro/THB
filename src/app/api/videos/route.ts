import type Anthropic from "@anthropic-ai/sdk";
import { after } from "next/server";
import { z } from "zod";
import { clientFor, findKeyProblem } from "@/lib/api-key";
import { generateContent, isTooLong } from "@/lib/generate";
import type { Content } from "@/lib/schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { fetchTranscript, type Transcript, TranscriptError } from "@/lib/transcript";
import { extractYoutubeId } from "@/lib/youtube-id";

// Generation runs after the response, inside this limit. claim_video relies on it.
export const maxDuration = 300;

const bodySchema = z.object({ url: z.string().max(2000), apiKey: z.unknown().optional(), listed: z.boolean().optional() });

// Only characters that are safe in a header. Anthropic decides whether the key is real.
const keySchema = z.string().trim().regex(/^[\w-]{1,300}$/);

const transcriptStatus = { "no-captions": 422, unavailable: 404, "youtube-busy": 503 };
const keyStatus = { "invalid-key": 400, "key-refused": 402, "claude-busy": 503 };

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}

// Answers { id, status }. While status is "pending", poll GET /api/videos/[id].
// With `listed` false, the library does not show the course.
// With an apiKey, the user pays for the generation. It is used in memory: never save or log it.
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) return fail("not-logged-in", 401);

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  const youtubeId = body.success && extractYoutubeId(body.data.url);
  if (!youtubeId) return fail("invalid-link", 400);
  const { apiKey, listed } = body.data;
  const key = apiKey == null ? null : keySchema.safeParse(apiKey);
  if (key && !key.success) return fail("invalid-key", 400);

  const { data: cached, error: readError } = await supabase
    .from("videos")
    .select("id, status")
    .eq("youtube_id", youtubeId)
    .eq("status", "ready")
    .maybeSingle();
  if (readError) throw readError;
  if (cached) return Response.json(cached);

  // Fetched before claiming, so a video without captions costs the user nothing.
  let transcript: Transcript;
  try {
    transcript = await fetchTranscript(youtubeId);
  } catch (error) {
    if (!(error instanceof TranscriptError)) throw error;
    if (error.code === "youtube-busy") console.error("Transcript failed", youtubeId, error.cause);
    return fail(error.code, transcriptStatus[error.code]);
  }

  if (isTooLong(transcript)) return fail("video-too-long", 422);

  const client = key ? clientFor(key.data) : undefined;
  const problem = client && (await findKeyProblem(client));
  if (problem) return fail(problem, keyStatus[problem]);

  const { data: claim, error: claimError } = await createAdminClient()
    .rpc("claim_video", { p_youtube_id: youtubeId, p_user_id: auth.claims.sub, p_own_key: Boolean(client) })
    .single<{ id: string; status: string; result: "claimed" | "exists" | "needs-key" }>();
  if (claimError) throw claimError;
  if (claim.result === "needs-key") return fail("needs-key", 402);

  const { id, status, result } = claim;
  if (result === "claimed") after(() => generateAndSave(id, transcript, { created_by: auth.claims.sub, listed }, client));
  return Response.json({ id, status }, { status: status === "ready" ? 200 : 202 });
}

async function generateAndSave(
  videoId: string,
  transcript: Transcript,
  owner: { created_by: string; listed?: boolean }, // Without `listed`, as in a retry, the earlier choice stays.
  client?: Anthropic,
) {
  try {
    // Before the course is ready, so a hidden one is never in the library.
    await createAdminClient().from("videos").update(owner).eq("id", videoId).throwOnError();
    await save(videoId, transcript, await generateContent(transcript, client));
  } catch (error) {
    console.error("Generation failed", videoId, error);
    const { error: updateError } = await createAdminClient()
      .from("videos")
      .update({ status: "failed" })
      .eq("id", videoId);
    if (updateError) console.error("Could not mark video as failed", videoId, updateError);
  }
}

// The video turns "ready" last, so readers never see half-saved content.
async function save(videoId: string, transcript: Transcript, content: Content) {
  const db = createAdminClient();
  const chapters = content.chapters.map((chapter) => ({ ...chapter, id: crypto.randomUUID() }));

  // Leftovers of an earlier run that died while saving.
  await db.from("chapters").delete().eq("video_id", videoId).throwOnError();
  await db
    .from("chapters")
    .insert(
      chapters.map((c, position) => ({
        id: c.id,
        video_id: videoId,
        position,
        title: c.title,
        summary: c.summary,
        start_seconds: c.start_seconds,
        end_seconds: c.end_seconds,
        checkpoint_seconds: c.checkpoint_seconds,
      })),
    )
    .throwOnError();
  await db
    .from("questions")
    .insert(chapters.flatMap((c) => c.questions.map((q) => ({ ...q, chapter_id: c.id }))))
    .throwOnError();
  await db
    .from("tasks")
    .insert(chapters.flatMap((c) => (c.task ? [{ ...c.task, chapter_id: c.id }] : [])))
    .throwOnError();
  await db
    .from("videos")
    .update({
      title: content.title,
      duration_seconds: transcript.durationSeconds,
      transcript: transcript.segments,
      status: "ready",
    })
    .eq("id", videoId)
    .throwOnError();
}
