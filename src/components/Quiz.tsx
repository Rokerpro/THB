"use client";

import { useEffect, useRef, useState } from "react";
import type { Question } from "@/lib/course";
import ReportButton, { type Report } from "./ReportButton";
import { Icon, withCode } from "./ui";

// `source` says which course the question is from, where that is not clear.
export type QuizQuestion = Question & { missedIn?: number; source?: string };

// One question at a time. `answers` holds whether each answer so far was right.
export default function Quiz({
  questions,
  answers,
  comesBack,
  onAnswer,
  onDone,
  onReport,
}: {
  questions: QuizQuestion[];
  answers: boolean[];
  comesBack: boolean; // Whether a later checkpoint can ask a missed question again.
  onAnswer: (question: Question, correct: boolean) => void;
  onDone: () => void;
  onReport?: Report;
}) {
  const [index, setIndex] = useState(0);
  const last = index === questions.length - 1;
  return (
    <div className="bg-well px-5 py-8 sm:px-14 sm:py-10">
      <div className="flex items-center justify-between font-semibold text-muted">
        <p>
          Question {index + 1} of {questions.length}
        </p>
        <div aria-hidden className="flex gap-1">
          {questions.map((q, i) => (
            <span
              key={q.id}
              className={`size-2.5 ${answers[i] === undefined ? "bg-line" : answers[i] ? "bg-pass" : "bg-fail"}`}
            />
          ))}
        </div>
      </div>
      <QuestionCard
        key={questions[index].id}
        question={questions[index]}
        comesBack={comesBack}
        onAnswer={(correct) => onAnswer(questions[index], correct)}
        onReport={onReport}
        nextLabel={last ? "Continue" : "Next question"}
        onNext={() => (last ? onDone() : setIndex(index + 1))}
      />
    </div>
  );
}

function QuestionCard({
  question,
  comesBack,
  onAnswer,
  onReport,
  nextLabel,
  onNext,
}: {
  question: QuizQuestion;
  comesBack: boolean;
  onAnswer: (correct: boolean) => void;
  onReport?: Report;
  nextLabel: string;
  onNext: () => void;
}) {
  const [chosen, setChosen] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // The button that led here is gone, so keyboard and screen reader users would lose their place.
  useEffect(() => heading.current?.focus(), []);

  const answered = chosen !== null;
  const right = chosen === question.correct_index;
  return (
    <>
      <h2
        ref={heading}
        tabIndex={-1}
        className="mt-2 text-2xl leading-[1.3] font-semibold whitespace-pre-line outline-none sm:text-[28px]"
      >
        {withCode(question.prompt)}
      </h2>
      {question.source && <p className="mt-2 text-sm text-muted">From {question.source}</p>}
      {question.missedIn && (
        <p className="mt-2 text-sm text-fail">You missed this in chapter {question.missedIn}</p>
      )}
      <ul className="mt-8 flex flex-col gap-3">
        {question.options.map((option, i) => {
          const correct = answered && i === question.correct_index;
          const wrong = i === chosen && !right;
          return (
            <li key={i}>
              <button
                disabled={answered}
                onClick={() => {
                  setChosen(i);
                  onAnswer(i === question.correct_index);
                }}
                className={`flex min-h-14 w-full items-center gap-4 bg-panel px-5 py-3 text-left font-semibold outline-offset-2 not-disabled:cursor-pointer not-disabled:hover:bg-raised ${
                  correct ? "border-2 border-pass" : wrong ? "border-2 border-fail" : "border border-line"
                }`}
              >
                <Icon
                  name={correct ? "check" : wrong ? "cross" : "box"}
                  className={correct ? "text-pass" : wrong ? "text-fail" : "text-muted"}
                />
                <span className="min-w-0 flex-1 break-words">{option}</span>
                {correct && <span className="text-[15px] text-pass">{right ? "Your answer" : "Correct answer"}</span>}
                {wrong && <span className="text-[15px] text-fail">Your answer</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div role="status">
        {answered && (
          <div className={`mt-7 border-l-3 bg-panel px-5 py-4 ${right ? "border-pass" : "border-fail"}`}>
            <p className="text-lg font-semibold">{right ? "Right" : "Not quite"}</p>
            <p className="mt-1 whitespace-pre-line text-muted">
              {withCode(question.explanation)}
              {!right && comesBack && " You will see this question again at a later checkpoint."}
            </p>
          </div>
        )}
      </div>
      {answered && (
        // The answer buttons are disabled now, so the focus moves on. Enter goes to the next question.
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button autoFocus onClick={onNext} className="btn btn-primary">
            {nextLabel}
          </button>
          {onReport && <ReportButton onReport={(note) => onReport({ question_id: question.id }, note)} />}
        </div>
      )}
    </>
  );
}
