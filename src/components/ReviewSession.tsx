"use client";

import Link from "next/link";
import { useState } from "react";
import { sendReport } from "@/lib/report";
import { createClient } from "@/lib/supabase/client";
import Quiz, { type QuizQuestion } from "./Quiz";

// Questions from all of the user's courses. The answers count like those in a course.
export default function ReviewSession({ questions }: { questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [done, setDone] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  async function answer(question_id: string, correct: boolean) {
    setAnswers((all) => [...all, correct]);
    const { error } = await createClient().from("attempts").insert({ question_id, correct });
    if (error) console.error("Could not save", error);
    setSaveFailed(Boolean(error));
  }

  return (
    <>
      {saveFailed && (
        <p role="alert" className="mt-4 border-l-3 border-fail bg-panel px-4 py-3">
          Your last answer was not saved. Check your connection.
        </p>
      )}
      <div className="mt-8 border border-line">
        {done ? (
          <div role="status" className="bg-well px-5 py-10 sm:px-14">
            <h2 className="font-pixel text-4xl">
              {answers.filter(Boolean).length} of {answers.length} right
            </h2>
            <div className="mt-6 flex flex-wrap gap-3">
              {/* A full load, because the next round can have the same questions. */}
              <button autoFocus onClick={() => location.reload()} className="btn btn-primary">
                Review more
              </button>
              <Link href="/profile" className="btn">
                Your videos
              </Link>
            </div>
          </div>
        ) : (
          <Quiz
            questions={questions}
            answers={answers}
            comesBack={false}
            onAnswer={({ id }, correct) => void answer(id, correct)}
            onDone={() => setDone(true)}
            onReport={sendReport}
          />
        )}
      </div>
    </>
  );
}
