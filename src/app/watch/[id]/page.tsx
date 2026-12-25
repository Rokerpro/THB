import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import CourseStatus from "@/components/CourseStatus";
import Header from "@/components/Header";
import WatchView from "@/components/WatchView";
import type { Attempt, CourseChapter, CourseTask, Question } from "@/lib/course";
import { hasFreeCourse } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { fetchVideoInfo } from "@/lib/video-info";

type WithAttempts<T> = T & { attempts: Attempt[] };

type Video = {
  id: string;
  youtube_id: string;
  title: string | null;
  duration_seconds: number | null;
  status: "pending" | "ready" | "failed";
  progress: { current_chapter: number }[];
  chapters: (Omit<CourseChapter, "questions" | "tasks"> & {
    questions: WithAttempts<Question>[];
    tasks: WithAttempts<CourseTask> | null;
  })[];
};

export async function generateMetadata({ params }: PageProps<"/watch/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return {};
  // Null for guests: RLS shows videos only to logged-in users.
  const { data } = await (await createClient()).from("videos").select("title").eq("id", id).maybeSingle();
  return data?.title ? { title: data.title } : {};
}

async function Course({ params }: Pick<PageProps<"/watch/[id]">, "params">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");
  if (!z.uuid().safeParse(id).success) notFound();

  // RLS limits progress and attempts to the user's own rows.
  const { data: video, error } = await supabase
    .from("videos")
    .select(
      `id, youtube_id, title, duration_seconds, status,
       progress (current_chapter),
       chapters (
         id, title, summary, start_seconds, end_seconds, checkpoint_seconds,
         questions (id, prompt, options, correct_index, explanation,
           attempts (question_id, task_id, correct, created_at)),
         tasks (id, instructions, starter_code, solution_code, tests, estimated_minutes, hints, language,
           attempts (question_id, task_id, correct, created_at, code))
       )`,
    )
    .eq("id", id)
    .order("position", { referencedTable: "chapters" })
    .order("id", { referencedTable: "chapters.questions" })
    .maybeSingle<Video>();
  if (error) throw error;
  if (!video) notFound();

  const ready = video.status === "ready" && video.chapters.length > 0;
  // A video still being built has no saved title yet.
  const info = video.status === "pending" ? await fetchVideoInfo(video.youtube_id) : null;
  return (
    <>
      <Header title={video.title} />
      {ready ? (
        <WatchView
          key={video.id}
          userId={auth.claims.sub}
          videoId={video.id}
          youtubeId={video.youtube_id}
          duration={video.duration_seconds || video.chapters[video.chapters.length - 1].end_seconds}
          chapters={video.chapters}
          savedChapter={video.progress[0]?.current_chapter ?? 0}
          savedAttempts={video.chapters.flatMap((c) => [
            ...c.questions.flatMap((q) => q.attempts),
            ...(c.tasks?.attempts ?? []),
          ])}
        />
      ) : (
        <CourseStatus
          id={video.id}
          youtubeId={video.youtube_id}
          failed={video.status !== "pending"}
          needsKey={!(await hasFreeCourse(auth.claims.sub))}
          info={info}
        />
      )}
    </>
  );
}

export default function WatchPage({ params }: PageProps<"/watch/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <Header />
          <p role="status" className="p-8 text-muted">
            Loading your course…
          </p>
        </>
      }
    >
      <Course params={params} />
    </Suspense>
  );
}
