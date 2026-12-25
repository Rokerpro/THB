import assert from "node:assert/strict";
import { test } from "node:test";
import { describeCourse, formatTime, matchesSearch, missedCheckpoint, reachedCheckpoint, resumeSeconds } from "./course.ts";

const chapters = [100, 200, 300].map((checkpoint_seconds) => ({ checkpoint_seconds }));

test("formats times", () => {
  assert.equal(formatTime(5), "0:05");
  assert.equal(formatTime(2875.9), "47:55");
  assert.equal(formatTime(3661), "1:01:01");
});

test("stops at a checkpoint only when playback reaches it", () => {
  assert.equal(reachedCheckpoint(chapters, 0, 99.8, 100.05), 0);
  assert.equal(reachedCheckpoint(chapters, 0, 100, 100.2), -1); // Just continued from it.
  assert.equal(reachedCheckpoint(chapters, 1, 99.8, 100.05), -1); // Already done.
  assert.equal(reachedCheckpoint(chapters, 0, 50, 150), -1); // A seek.
  assert.equal(reachedCheckpoint(chapters, 0, 150, 90), -1);
  assert.equal(reachedCheckpoint(chapters, 0, 199.9, 200.1), 1); // An earlier one was skipped.
});

test("finds the first checkpoint a seek passed", () => {
  assert.equal(missedCheckpoint(chapters, 0, 250), 0);
  assert.equal(missedCheckpoint(chapters, 1, 250), 1);
  assert.equal(missedCheckpoint(chapters, 1, 150), -1);
});

test("resumes after the last finished checkpoint", () => {
  const starts = [10, 110, 210].map((start_seconds) => ({ start_seconds }));
  assert.equal(resumeSeconds(starts, 0), 0);
  assert.equal(resumeSeconds(starts, 2), 210);
  assert.equal(resumeSeconds(starts, 3), 0);
});

test("describes a course by its chapters and tasks", () => {
  const js = { tasks: { language: "javascript" as const } };
  const python = { tasks: { language: "python" as const } };
  assert.equal(describeCourse([js, { tasks: null }]), "2 chapters, 1 JavaScript task");
  assert.equal(describeCourse([js, python]), "2 chapters, 2 JavaScript and Python tasks");
  assert.equal(describeCourse([{ tasks: null }]), "1 chapter, quizzes only");
});

test("a search matches every word in any order", () => {
  assert.ok(matchesSearch("Learn JavaScript Basics", " basics  java"));
  assert.ok(matchesSearch("Learn JavaScript Basics", "  "));
  assert.ok(!matchesSearch("Learn JavaScript Basics", "python basics"));
});
