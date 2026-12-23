import type { Language } from "./harness.ts";

export type Attempt = {
  question_id: string | null;
  task_id: string | null;
  correct: boolean;
  created_at: string;
};

export type Question = {
  id: string;
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
};

export type CourseTask = {
  id: string;
  instructions: string;
  starter_code: string;
  solution_code: string;
  tests: { description: string; code: string }[];
  estimated_minutes: number;
  hints: string[];
  language: Language;
};

export type CourseChapter = {
  id: string;
  title: string;
  summary: string;
  start_seconds: number;
  end_seconds: number;
  checkpoint_seconds: number;
  questions: Question[];
  tasks: CourseTask | null;
};

type Checkpoint = Pick<CourseChapter, "checkpoint_seconds">;

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const pad = (n: number) => String(n).padStart(2, "0");
  const minutes = Math.floor(s / 60) % 60;
  const hours = Math.floor(s / 3600);
  return hours ? `${hours}:${pad(minutes)}:${pad(s % 60)}` : `${minutes}:${pad(s % 60)}`;
}

// The time between two polls can grow in a background tab. A larger step is a seek.
const MAX_STEP_SECONDS = 3;

// The checkpoint that playback reached between two polls, or -1. `current` is the first open
// checkpoint: earlier ones are done and never stop the video again.
export function reachedCheckpoint(chapters: Checkpoint[], current: number, from: number, to: number) {
  if (to - from > MAX_STEP_SECONDS) return -1;
  return chapters.findIndex(
    (c, i) => i >= current && from < c.checkpoint_seconds && to >= c.checkpoint_seconds,
  );
}

// The first open checkpoint that lies behind the current time, or -1.
export function missedCheckpoint(chapters: Checkpoint[], current: number, now: number) {
  return chapters.findIndex((c, i) => i >= current && c.checkpoint_seconds < now);
}

// Where to continue: after the last finished checkpoint, or at the start of a finished video.
export function resumeSeconds(chapters: Checkpoint[], current: number) {
  return current > 0 && current < chapters.length ? chapters[current - 1].checkpoint_seconds : 0;
}
