import "server-only";
import { cacheLife } from "next/cache";
import type { Language } from "./harness";
import { createAdminClient } from "./supabase/admin";

export type LibraryCourse = {
  youtube_id: string;
  title: string;
  duration_seconds: number;
  chapters: { tasks: { language: Language } | null }[];
};

// Finished courses that their builder did not hide, newest first. Guests see this list, so select only what a card shows.
export async function getCourses(limit: number): Promise<LibraryCourse[]> {
  "use cache";
  cacheLife("minutes");
  const { data } = await createAdminClient()
    .from("videos")
    .select("youtube_id, title, duration_seconds, chapters (tasks (language))")
    .eq("status", "ready")
    .eq("listed", true)
    .order("created_at", { ascending: false })
    .limit(limit)
    .overrideTypes<LibraryCourse[], { merge: false }>()
    .throwOnError();
  return data;
}
