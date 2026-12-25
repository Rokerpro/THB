import "server-only";
import { pickDueQuestions } from "./review";
import type { createClient } from "./supabase/server";

// The ids of the questions the user should review now. RLS limits the attempts to their own.
export async function getDueQuestions(supabase: Awaited<ReturnType<typeof createClient>>) {
  // shortcut: only the latest 1000 answers (Supabase's limit per request), move this to SQL when users pass that.
  const { data } = await supabase
    .from("attempts")
    .select("question_id, correct, created_at")
    .not("question_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(1000)
    .throwOnError();
  return pickDueQuestions(data, Date.now());
}
