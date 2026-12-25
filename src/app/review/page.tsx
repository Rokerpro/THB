import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Header from "@/components/Header";
import type { QuizQuestion } from "@/components/Quiz";
import ReviewSession from "@/components/ReviewSession";
import { getDueQuestions } from "@/lib/due-review";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Review" };

async function Review() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");

  const due = await getDueQuestions(supabase);
  if (!due.length) {
    return (
      <>
        <p className="mt-4 text-lg text-muted">
          Nothing to review now. Questions come back here when you miss them, or three days after a right answer.
        </p>
        <Link href="/profile" className="btn btn-primary mt-6">
          Your videos
        </Link>
      </>
    );
  }
  const { data } = await supabase
    .from("questions")
    .select("id, prompt, options, correct_index, explanation, chapters (title, videos (title))")
    .in("id", due)
    .overrideTypes<(QuizQuestion & { chapters: { title: string; videos: { title: string | null } } })[], { merge: false }>()
    .throwOnError();
  const questions = data
    .map(({ chapters, ...q }) => ({
      ...q,
      source: [chapters.title, chapters.videos.title].filter(Boolean).join(", "),
    }))
    .sort((a, b) => due.indexOf(a.id) - due.indexOf(b.id));
  return <ReviewSession key={due.join()} questions={questions} />;
}

export default function ReviewPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-8">
        <h1 className="font-pixel text-5xl sm:text-[56px]">Review</h1>
        <Suspense fallback={<p role="status" className="mt-4 text-muted">Picking your questions…</p>}>
          <Review />
        </Suspense>
      </main>
    </>
  );
}
