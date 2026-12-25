import assert from "node:assert/strict";
import { test } from "node:test";
import { pickDueQuestions, pickReviewQuestions } from "./review.ts";

const questions = ["a", "b", "c", "d"].map((id) => ({ id }));
const attempt = (question_id: string | null, correct: boolean, day: number) => ({
  question_id,
  correct,
  created_at: `2026-12-0${day}T00:00:00+00:00`,
});
const pick = (...attempts: ReturnType<typeof attempt>[]) =>
  pickReviewQuestions(questions, attempts).map((q) => q.id);

test("wrong answers first, then the longest not reviewed", () => {
  assert.deepEqual(pick(), ["a", "b", "c"]);
  assert.deepEqual(
    pick(attempt("d", false, 4), attempt("a", true, 3), attempt("b", true, 1), attempt("c", true, 2)),
    ["d", "b", "c"],
  );
  // Only the latest answer counts, whatever the order. Task attempts have no question.
  assert.deepEqual(
    pick(attempt("a", true, 5), attempt("a", false, 1), attempt("b", false, 2), attempt(null, false, 1)),
    ["b", "c", "d"],
  );
  assert.deepEqual(pickReviewQuestions([], []), []);
});

test("due questions: missed ones at once, right ones after 3 days", () => {
  const now = Date.parse("2026-12-08T00:00:00Z");
  const due = pickDueQuestions(
    [
      attempt("old", true, 5),
      attempt("fresh", true, 6),
      attempt("missed", false, 7),
      attempt("fixed", false, 1),
      attempt("fixed", true, 7),
      attempt(null, false, 1),
    ],
    now,
  );
  assert.deepEqual(due, ["missed", "old"]);
  assert.equal(pickDueQuestions(["a", "b", "c", "d", "e", "f"].map((id) => attempt(id, false, 1)), now).length, 5);
});
