import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Header from "@/components/Header";
import LinkForm from "@/components/LinkForm";
import { Track } from "@/components/ui";
import { resumeSeconds } from "@/lib/course";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Your videos" };

type Row = {
  current_chapter: number;
  completed: boolean;
  videos: {
    id: string;
    youtube_id: string;
    title: string | null;
    duration_seconds: number | null;
    status: "pending" | "ready" | "failed";
    chapters: { checkpoint_seconds: number }[];
  };
};

function describe({ current_chapter, completed, videos: { status, chapters } }: Row): [string, string] {
  if (status === "pending") return ["Writing questions and tasks", "See progress"];
  if (status === "failed") return ["This course was not built", "Try again"];
  if (completed) return [`All ${chapters.length} checkpoints done`, "Watch again"];
  return [
    `Chapter ${current_chapter + 1} of ${chapters.length}`,
    current_chapter ? "Continue video" : "Start video",
  ];
}

async function Videos() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  // RLS limits this to the user's own rows.
  const { data, error } = await supabase
    .from("progress")
    .select(
      `current_chapter, completed,
       videos (id, youtube_id, title, duration_seconds, status, chapters (checkpoint_seconds))`,
    )
    .order("updated_at", { ascending: false })
    .order("position", { referencedTable: "videos.chapters" })
    .overrideTypes<Row[], { merge: false }>();
  if (error) throw error;

  if (!data.length) {
    return <p className="mt-14 text-lg text-muted">No videos yet. Paste a link to a YouTube coding tutorial to start.</p>;
  }
  return (
    <ul className="mt-14 flex flex-col gap-4">
      {data.map((row) => {
        const { id, youtube_id, title, duration_seconds, status, chapters } = row.videos;
        const [text, action] = describe(row);
        const duration = duration_seconds || 1;
        const canContinue = status === "ready" && !row.completed;
        return (
          <li
            key={id}
            className="flex flex-wrap items-center gap-x-18 gap-y-5 border border-line bg-panel p-6 [--track-bg:var(--color-panel)] sm:px-8"
          >
            <div className="min-w-0 flex-1 basis-80">
              <h2 className="truncate text-xl font-semibold">{title ?? `youtube.com/watch?v=${youtube_id}`}</h2>
              <p className="mt-1 text-muted">{text}</p>
              <Track
                className="mt-3"
                progress={row.completed ? 1 : resumeSeconds(chapters, row.current_chapter) / duration}
                marks={
                  status === "ready"
                    ? chapters.map((c, i) => ({
                        at: c.checkpoint_seconds / duration,
                        color: i < row.current_chapter ? "amber" : "line",
                      }))
                    : []
                }
              />
            </div>
            <Link href={`/watch/${id}`} className={`btn w-full sm:w-48 ${canContinue ? "btn-primary" : ""}`}>
              {action}
              <span className="sr-only">: {title}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function DashboardPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-8 xl:px-0">
        <div className="grid items-center gap-6 lg:grid-cols-2">
          <h1 className="font-pixel text-5xl sm:text-[56px]">Your videos</h1>
          <LinkForm />
        </div>
        <Suspense fallback={<p className="mt-14 text-lg text-muted">Loading your videos…</p>}>
          <Videos />
        </Suspense>
      </main>
    </>
  );
}
