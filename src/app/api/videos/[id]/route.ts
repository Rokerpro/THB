import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

// The video with its chapters, questions and tasks. Chapters are empty until status is "ready".
export async function GET(_request: Request, { params }: RouteContext<"/api/videos/[id]">) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) return Response.json({ error: "not-logged-in" }, { status: 401 });

  const { id } = await params;
  const { data: video, error } = z.uuid().safeParse(id).success
    ? await supabase
        .from("videos")
        .select(
          `id, youtube_id, title, duration_seconds, status,
           chapters (
             id, position, title, summary, start_seconds, end_seconds, checkpoint_seconds,
             questions (id, type, prompt, options, correct_index, explanation),
             tasks (id, instructions, starter_code, solution_code, tests, estimated_minutes, hints, language)
           )`,
        )
        .eq("id", id)
        .order("position", { referencedTable: "chapters" })
        .order("id", { referencedTable: "chapters.questions" })
        .maybeSingle()
    : { data: null, error: null };
  if (error) throw error;
  if (!video) return Response.json({ error: "not-found" }, { status: 404 });

  return Response.json(video.status === "ready" ? video : { ...video, chapters: [] });
}
