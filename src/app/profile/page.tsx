import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import DeleteAccount from "@/components/DeleteAccount";
import Header from "@/components/Header";
import { KeySettings } from "@/components/KeyField";
import LinkForm from "@/components/LinkForm";
import { Track } from "@/components/ui";
import VideoActions from "@/components/VideoActions";
import { resumeSeconds } from "@/lib/course";
import { getDueQuestions } from "@/lib/due-review";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Profile" };

type Row = {
  current_chapter: number;
  completed: boolean;
  videos: {
    id: string;
    youtube_id: string;
    title: string | null;
    duration_seconds: number | null;
    status: "pending" | "ready" | "failed";
    listed: boolean;
    created_by: string | null;
    chapters: { start_seconds: number; checkpoint_seconds: number }[];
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
       videos (id, youtube_id, title, duration_seconds, status, listed, created_by, chapters (start_seconds, checkpoint_seconds))`,
    )
    .order("updated_at", { ascending: false })
    .order("position", { referencedTable: "videos.chapters" })
    .overrideTypes<Row[], { merge: false }>();
  if (error) throw error;

  if (!data.length) {
    return <p className="mt-6 text-lg text-muted">No videos yet. Paste a link to a YouTube coding tutorial to start.</p>;
  }
  return (
    <ul className="mt-4 flex flex-col gap-4">
      {data.map((row) => {
        const { id, youtube_id, title, duration_seconds, status, listed, created_by, chapters } = row.videos;
        const [text, action] = describe(row);
        const duration = duration_seconds || 1;
        const canContinue = status === "ready" && !row.completed;
        return (
          <li
            key={id}
            className="flex flex-wrap items-center gap-x-18 gap-y-5 border border-line bg-panel p-6 [--track-bg:var(--color-panel)] sm:px-8"
          >
            <div className="min-w-0 flex-1 basis-80">
              <h3 className="truncate text-xl font-semibold">{title ?? `youtube.com/watch?v=${youtube_id}`}</h3>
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
            <VideoActions
              videoId={id}
              started={status === "ready" && row.current_chapter > 0}
              listed={status === "ready" && created_by === auth.claims.sub ? listed : undefined}
            />
          </li>
        );
      })}
    </ul>
  );
}

async function ReviewCard() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const count = auth ? (await getDueQuestions(supabase)).length : 0;
  if (!count) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-18 gap-y-5 border border-line bg-panel p-6 sm:px-8">
      <div className="min-w-0 flex-1 basis-80">
        <h3 className="text-xl font-semibold">Review what you learned</h3>
        <p className="mt-1 text-muted">
          {count === 1 ? "1 question is" : `${count} questions are`} ready, from all your courses.
        </p>
      </div>
      <Link href="/review" className="btn w-full sm:w-48">
        Start review
      </Link>
    </div>
  );
}

async function Email() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  return <p className="min-w-0 break-words">{auth?.claims.email}</p>;
}

export default function ProfilePage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-8 xl:px-0">
        <h1 className="font-pixel text-5xl sm:text-[56px]">Profile</h1>
        <div className="mt-2 flex min-h-6 flex-wrap gap-x-5 text-muted">
          <Suspense>
            <Email />
          </Suspense>
          <form action={signOut}>
            <button className="cursor-pointer underline hover:text-ink">Log out</button>
          </form>
        </div>
        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] items-start gap-12 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section>
            <h2 className="font-pixel text-3xl">Your videos</h2>
            <div className="mt-6 border border-line bg-panel p-6 sm:px-8">
              <h3 className="mb-3 text-xl font-semibold">Add a video</h3>
              <LinkForm />
            </div>
            <Suspense>
              <ReviewCard />
            </Suspense>
            <Suspense fallback={<p className="mt-6 text-lg text-muted">Loading your videos…</p>}>
              <Videos />
            </Suspense>
          </section>
          <section id="key">
            <h2 className="font-pixel text-3xl">Anthropic API key</h2>
            <div className="mt-6 border border-line bg-panel p-6">
              <KeySettings />
            </div>
            <h2 className="mt-12 font-pixel text-3xl">Account</h2>
            <div className="mt-6 border border-line bg-panel p-6">
              <p className="mb-4 text-muted">
                See{" "}
                <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">
                  what we store about you
                </Link>
                .
              </p>
              <DeleteAccount />
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
