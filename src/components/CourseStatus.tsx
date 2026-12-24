"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import KeyField from "./KeyField";
import { requestCourse } from "./LinkForm";
import { Icon, Thumbnail } from "./ui";

const steps = [
  "Read the transcript",
  "Split it into chapters by topic",
  "Write questions and a coding task for each chapter",
  "Check that every task can be solved",
];

// The 8 outer cells of a 3 by 3 grid, clockwise: column, row.
const ring = [[1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [1, 2]];

function Spinner() {
  return (
    <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 grid-rows-3 gap-0.5">
      {ring.map(([gridColumn, gridRow], i) => (
        <span
          key={i}
          className="animate-chase bg-amber motion-reduce:animate-none"
          style={{ gridColumn, gridRow, animationDelay: `${(i - 8) * 100}ms` }}
        />
      ))}
    </span>
  );
}

// A run that is still pending after 10 minutes is dead; asking again restarts it.
const STUCK_MS = 10 * 60 * 1000;

type Props = {
  id: string;
  youtubeId: string;
  failed: boolean;
  needsKey: boolean;
  info: { title: string; channel: string } | null;
};

export default function CourseStatus({ id, youtubeId, failed, needsKey, info }: Props) {
  const router = useRouter();
  const [stuck, setStuck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (failed) return;
    const poll = setInterval(async () => {
      const response = await fetch(`/api/videos/${id}`).catch(() => null);
      if (response?.ok && (await response.json()).status !== "pending") router.refresh();
    }, 3000);
    const timer = setTimeout(() => setStuck(true), STUCK_MS);
    return () => {
      clearInterval(poll);
      clearTimeout(timer);
    };
  }, [id, failed, router]);

  async function retry(formData: FormData) {
    setBusy(true);
    const result = await requestCourse(`https://www.youtube.com/watch?v=${youtubeId}`, formData.get("apiKey"));
    setBusy(false);
    if (!("error" in result)) setStuck(false);
    setError("error" in result ? (result.error === "not-logged-in" ? "Log in again first." : result.error) : "");
    router.refresh();
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-8 lg:py-24">
      <h1 className="font-pixel text-4xl sm:text-[56px] sm:leading-none">
        {failed ? "This course was not built" : "Building your course"}
      </h1>
      {failed ? (
        <p className="mt-4 max-w-xl text-lg text-muted">
          Something went wrong while writing it.{" "}
          {needsKey
            ? "You can try again with your own Anthropic API key. Anthropic bills each try."
            : "Trying again is free."}
        </p>
      ) : (
        <>
          <div aria-hidden className="mt-12 flex h-2.5 gap-0.5 overflow-hidden">
            {Array.from({ length: 40 }, (_, i) => (
              <span
                key={i}
                className="flex-1 animate-pulse bg-amber motion-reduce:animate-none"
                style={{ animationDelay: `${i * 50}ms` }}
              />
            ))}
          </div>
          <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
            <div>
              <ol className="flex flex-col gap-4 text-lg">
                {steps.map((step, i) => (
                  <li key={step} className="flex items-center gap-4">
                    {/* The server reads the transcript before this page opens. The rest runs side by side. */}
                    {i === 0 ? <Icon name="check" className="text-pass" /> : <Spinner />}
                    <span>
                      <span className="sr-only">{i === 0 ? "Done: " : "In progress: "}</span>
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
              <p role="status" className="mt-10 max-w-xl text-muted">
                {stuck
                  ? "This is taking too long. Start it again."
                  : "This can take a few minutes. You can leave this page: the course will be under Your videos. The next person to paste this video gets it straight away."}
              </p>
            </div>
            <div className="flex flex-col gap-6">
              <div className="border border-line bg-panel">
                <Thumbnail youtubeId={youtubeId} />
                {info && (
                  <div className="p-6">
                    <p className="text-lg font-semibold">{info.title}</p>
                    <p className="mt-2 text-sm text-muted">{info.channel}</p>
                  </div>
                )}
              </div>
              <div className="border border-line bg-panel p-6">
                <p className="font-semibold">Captions can be auto-generated</p>
                <p className="mt-1.5 text-[15px] text-muted">
                  Then some words may be wrong, so a question might be too. You can skip any checkpoint that looks off.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
      {(failed || stuck) && (
        <form
          className="mt-8 flex max-w-xl flex-col items-start gap-4"
          onSubmit={(event) => {
            event.preventDefault(); // Not a form action, because React would clear the key on an error.
            void retry(new FormData(event.currentTarget));
          }}
        >
          {needsKey && <KeyField />}
          <button disabled={busy} className="btn btn-primary">
            {busy ? "Starting…" : "Try again"}
          </button>
        </form>
      )}
      <p role="alert" className="mt-3 text-fail empty:hidden">
        {error}
      </p>
    </main>
  );
}
