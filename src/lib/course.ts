import type { Language } from "./harness.ts";

export type Attempt = {
  question_id: string | null;
  task_id: string | null;
  correct: boolean;
  created_at: string;
  code?: string | null; // The code that passed a task.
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

// Where to continue: at the first open chapter, or at the start of a finished video.
export function resumeSeconds(chapters: Pick<CourseChapter, "start_seconds">[], current: number) {
  return current > 0 && current < chapters.length ? chapters[current].start_seconds : 0;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// For example "8 chapters, 7 JavaScript tasks".
export function describeCourse(chapters: { tasks: { language: Language } | null }[]) {
  const languages = chapters.flatMap((c) => c.tasks?.language ?? []);
  const names = [
    ...(languages.includes("javascript") ? ["JavaScript"] : []),
    ...(languages.includes("python") ? ["Python"] : []),
  ].join(" and ");
  return `${plural(chapters.length, "chapter")}, ${names ? plural(languages.length, `${names} task`) : "quizzes only"}`;
}

// Whether the text has every word of the search, in any order.
export function matchesSearch(text: string, search: string) {
  const lower = text.toLowerCase();
  return search.toLowerCase().split(/\s+/).every((word) => lower.includes(word));
}
