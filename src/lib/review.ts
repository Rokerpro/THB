type Attempt = { question_id: string | null; correct: boolean; created_at: string };

function latestAnswers(attempts: Attempt[]) {
  const last = new Map<string, Attempt>();
  for (const attempt of attempts) {
    if (!attempt.question_id) continue;
    const known = last.get(attempt.question_id);
    if (!known || Date.parse(attempt.created_at) > Date.parse(known.created_at)) {
      last.set(attempt.question_id, attempt);
    }
  }
  return last;
}

// Picks up to 3 questions to review before a chapter quiz: first those last answered wrong, then
// the rest. Within each group, never answered comes first, then the longest since the last answer.
// Pass the questions of earlier chapters in video order, and the user's attempts in any order.
export function pickReviewQuestions<Q extends { id: string }>(
  questions: Q[],
  attempts: Attempt[],
  count = 3,
): Q[] {
  const last = latestAnswers(attempts);
  const rank = ({ id }: Q) => {
    const attempt = last.get(id);
    return { wrong: attempt?.correct === false, time: attempt ? Date.parse(attempt.created_at) : 0 };
  };
  return questions
    .map((question) => ({ question, ...rank(question) }))
    .sort((a, b) => Number(b.wrong) - Number(a.wrong) || a.time - b.time)
    .slice(0, count)
    .map(({ question }) => question);
}

const REST_MS = 3 * 24 * 60 * 60 * 1000;

// Up to 5 answered questions for /review, from any course: those last answered wrong, then right
// answers that are at least 3 days old.
export function pickDueQuestions(attempts: Attempt[], now: number): string[] {
  const due = [...latestAnswers(attempts)]
    .filter(([, a]) => !a.correct || now - Date.parse(a.created_at) >= REST_MS)
    .map(([id]) => ({ id }));
  return pickReviewQuestions(due, attempts, 5).map(({ id }) => id);
}
