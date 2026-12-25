"use client";

import { Activity, useRef, useState } from "react";
import {
  type Attempt,
  type CourseChapter,
  formatTime,
  missedCheckpoint,
  reachedCheckpoint,
  resumeSeconds,
} from "@/lib/course";
import { pickReviewQuestions } from "@/lib/review";
import { sendReport } from "@/lib/report";
import { createClient } from "@/lib/supabase/client";
import ChapterSidebar from "./ChapterSidebar";
import CheckpointPanel from "./CheckpointPanel";
import CourseEnding, { type ChapterResult } from "./CourseEnding";
import Player, { ENDED, type YouTubePlayer } from "./Player";
import type { QuizQuestion } from "./Quiz";
import { Icon, Track } from "./ui";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function WatchView({
  userId,
  videoId,
  youtubeId,
  duration,
  chapters,
  savedChapter,
  savedAttempts,
}: {
  userId: string;
  videoId: string;
  youtubeId: string;
  duration: number;
  chapters: CourseChapter[];
  savedChapter: number;
  savedAttempts: Attempt[];
}) {
  const [supabase] = useState(createClient);
  const player = useRef<YouTubePlayer>(null);
  const [start] = useState(() => resumeSeconds(chapters, savedChapter));
  const position = useRef(start);
  const [time, setTime] = useState(start);
  const [current, setCurrent] = useState(savedChapter); // First chapter with an open checkpoint.
  const [attempts, setAttempts] = useState(savedAttempts);
  // The questions are picked once, because answering them changes what would be picked.
  const [panel, setPanel] = useState<{ id: number; index: number; review: QuizQuestion[]; finished?: boolean } | null>(null);
  const [open, setOpen] = useState(false);
  const [ignored, setIgnored] = useState(0); // Checkpoints before this one get no warning.
  const [playerFailed, setPlayerFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const playing = Math.max(0, chapters.findLastIndex((c) => c.start_seconds <= time));
  const missed = missedCheckpoint(chapters, Math.max(current, ignored), time);

  const lastAttempt = (id: string, from = attempts) => {
    const own = from.filter((a) => a.question_id === id || a.task_id === id);
    return own.reduce<Attempt | undefined>(
      (a, b) => (a && Date.parse(a.created_at) > Date.parse(b.created_at) ? a : b),
      undefined,
    );
  };

  function pickReview(index: number): QuizQuestion[] {
    const earlier = chapters
      .slice(0, index)
      .flatMap((c, i) => c.questions.map((q) => ({ ...q, chapter: i + 1 })));
    return pickReviewQuestions(earlier, attempts).map(({ chapter, ...q }) => ({
      ...q,
      missedIn: lastAttempt(q.id)?.correct === false ? chapter : undefined,
    }));
  }

  function openCheckpoint(index: number, again = false) {
    player.current?.pauseVideo();
    if (again || panel?.index !== index) setPanel({ id: (panel?.id ?? 0) + 1, index, review: pickReview(index) });
    setOpen(true);
  }

  function goBackTo(index: number, again = false) {
    seek(chapters[index].checkpoint_seconds);
    openCheckpoint(index, again);
  }

  function seek(seconds: number) {
    position.current = seconds;
    player.current?.seekTo(seconds, true);
    setTime(seconds);
  }

  function onTick(from: number, to: number, ended: boolean) {
    if (open) return;
    // A checkpoint can sit a fraction of a second after the point where the player ends.
    const now = ended ? Math.max(to, chapters[chapters.length - 1].checkpoint_seconds) : to;
    setTime(Math.floor(now));
    const reached = reachedCheckpoint(chapters, current, from, now);
    if (reached !== -1) openCheckpoint(reached);
  }

  async function save(query: PromiseLike<{ error: unknown }>) {
    const { error } = await query;
    if (error) console.error("Could not save", error);
    setSaveFailed(Boolean(error));
  }

  function addAttempt(attempt: Partial<Attempt> & { correct: boolean }) {
    const created_at = new Date().toISOString();
    setAttempts((all) => [...all, { question_id: null, task_id: null, created_at, ...attempt }]);
    void save(supabase.from("attempts").insert(attempt));
  }

  function finishCheckpoint(index: number) {
    if (index < current) return; // Done again: the progress is already further.
    setCurrent(index + 1);
    void save(
      supabase.from("progress").upsert(
        {
          video_id: videoId,
          current_chapter: index + 1,
          completed: index + 1 === chapters.length,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,video_id" },
      ),
    );
  }

  // Leaves the panel. It keeps its state until `setPanel(null)`, so the user can come back to it.
  function playVideo() {
    setOpen(false);
    window.scrollTo(0, 0); // On a phone the player is far above the button that led here.
    if (player.current?.getPlayerState() !== ENDED) player.current?.playVideo(); // Would start over.
  }

  function continueVideo() {
    setPanel(null);
    playVideo();
  }

  const results = chapters.slice(0, current).map((chapter): ChapterResult => {
    const answers = chapter.questions.map((q) => lastAttempt(q.id)).filter((a) => a !== undefined);
    const task = chapter.tasks && lastAttempt(chapter.tasks.id);
    const right = answers.filter((a) => a.correct).length;
    const questions = chapter.questions.length;
    const taskText = chapter.tasks ? `, task ${task?.correct ? "passed" : "not passed"}` : "";
    return {
      title: chapter.title,
      text: answers.length || task ? `Quiz ${right} of ${questions}${taskText}` : "Skipped",
      right,
      questions,
      task: !chapter.tasks ? "none" : task?.correct ? "passed" : "open",
    };
  });

  const panelTask = panel && chapters[panel.index].tasks;
  const chapter = chapters[playing];
  const reviewCount = Math.min(3, chapters.slice(0, playing).flatMap((c) => c.questions).length);
  const quizText = `a ${chapter.questions.length}-question quiz`;
  const parts = [
    ...(reviewCount ? [plural(reviewCount, "review question")] : []),
    quizText,
    ...(chapter.tasks ? ["a coding task"] : []),
  ];
  const stopText = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-8">
      <div className="flex flex-wrap items-baseline gap-x-6">
        <h1 className="font-semibold">
          {open && panel ? `Chapter ${panel.index + 1} checkpoint` : `Chapter ${playing + 1} of ${chapters.length}`}
        </h1>
        {open && !panel?.finished && (
          <button onClick={playVideo} className="cursor-pointer text-muted underline underline-offset-4 hover:text-ink">
            Back to the video
          </button>
        )}
        <p className="ml-auto text-muted">
          {open && "Paused at "}
          {formatTime(time)} of {formatTime(duration)}
        </p>
      </div>
      <Track
        className="mt-2"
        progress={time / duration}
        marks={chapters.map((c, i) => ({
          at: c.checkpoint_seconds / duration,
          color: i < current || (open && i === panel?.index) ? "amber" : "line",
        }))}
      />

      {saveFailed && (
        <p role="alert" className="mt-4 border-l-3 border-fail bg-panel px-4 py-3">
          Your last step was not saved. Check your connection.
        </p>
      )}

      {/* Hidden, not removed: the player keeps its place in the video. */}
      <div hidden={open} className="mt-6">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_352px]">
          <div>
            {missed !== -1 && (
              <div role="status" className="mb-4 flex flex-wrap items-center gap-3 border-l-3 border-amber bg-raised px-4 py-3">
                <p className="mr-auto">You went past the chapter {missed + 1} checkpoint.</p>
                <button onClick={() => goBackTo(missed)} className="btn btn-primary">
                  Go back to it
                </button>
                <button
                  onClick={() => setIgnored(chapters.findLastIndex((c) => c.checkpoint_seconds < time) + 1)}
                  className="btn"
                >
                  Keep watching
                </button>
              </div>
            )}
            <Player
              youtubeId={youtubeId}
              position={position}
              playerRef={player}
              onTick={onTick}
              onError={() => setPlayerFailed(true)}
            />
            {playerFailed && (
              <p role="alert" className="mt-4 border-l-3 border-fail bg-panel px-4 py-3">
                This video does not play here.{" "}
                <a href={`https://www.youtube.com/watch?v=${youtubeId}`} target="_blank" rel="noreferrer" className="underline">
                  Watch it on YouTube
                </a>{" "}
                and open the checkpoints yourself.
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1 basis-80">
                <h2 className="text-2xl leading-[1.3] font-semibold">{chapter.title}</h2>
                <p className="mt-2 text-muted">
                  {playing < current
                    ? "This checkpoint is behind you. You can open it again."
                    : `Stops at ${formatTime(chapter.checkpoint_seconds)} for ${stopText}.`}
                </p>
              </div>
              <button onClick={() => openCheckpoint(playing)} className="btn px-6">
                Go to checkpoint
              </button>
            </div>
          </div>
          <ChapterSidebar
            chapters={chapters}
            current={current}
            playing={playing}
            time={time}
            results={results.map((r) => r.text)}
            onSelect={(i) => {
              seek(chapters[i].start_seconds);
              window.scrollTo(0, 0);
              player.current?.playVideo();
            }}
          />
        </div>
      </div>

      {panel && (
        <Activity mode={open ? "visible" : "hidden"}>
          <div className="mt-6">
            <CheckpointPanel
              key={panel.id}
              chapter={chapters[panel.index]}
              number={panel.index + 1}
              last={panel.index === chapters.length - 1}
              review={panel.review}
              youtubeId={youtubeId}
              // Per user, so the next user of this browser does not get this code.
              draftKey={`thb-code:${userId}:${panelTask?.id}`}
              passedCode={panelTask && lastAttempt(panelTask.id, attempts.filter((a) => a.code))?.code}
              onAnswer={(question, correct) => addAttempt({ question_id: question.id, correct })}
              onTaskAttempt={(attempt) => addAttempt({ task_id: chapters[panel.index].tasks!.id, ...attempt })}
              onFinish={() => {
                setPanel({ ...panel, finished: true });
                finishCheckpoint(panel.index);
              }}
              onContinue={continueVideo}
              onSkip={() => {
                finishCheckpoint(panel.index);
                continueVideo();
              }}
              onReport={sendReport}
              ending={
                panel.index === chapters.length - 1 && (
                  <CourseEnding results={results} onOpen={(index) => goBackTo(index, true)}>
                    <button onClick={continueVideo} className="btn">
                      <Icon name="play" />
                      Back to the video
                    </button>
                  </CourseEnding>
                )
              }
              onRewatch={() => {
                seek(chapters[panel.index].start_seconds);
                playVideo();
              }}
            />
          </div>
        </Activity>
      )}
    </main>
  );
}
