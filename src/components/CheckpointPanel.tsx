"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { CourseChapter, Question } from "@/lib/course";
import CodingTask, { type TaskAttempt, type TaskOutcome } from "./CodingTask";
import Quiz, { type QuizQuestion } from "./Quiz";
import type { Report } from "./ReportButton";
import WarnButton from "./WarnButton";
import { Icon, type Step, StepTabs } from "./ui";

export default function CheckpointPanel({
  chapter,
  number,
  last,
  review,
  youtubeId,
  draftKey,
  passedCode,
  onAnswer,
  onTaskAttempt,
  onFinish,
  onContinue,
  onSkip,
  onRewatch,
  onReport,
  ending,
}: {
  chapter: CourseChapter;
  number: number;
  last: boolean;
  review: QuizQuestion[];
  youtubeId?: string;
  draftKey: string;
  passedCode?: string | null;
  onAnswer: (question: Question, correct: boolean) => void;
  onTaskAttempt: (attempt: TaskAttempt) => void;
  onFinish: () => void; // Every step is done. The results are on screen until onContinue.
  onContinue?: () => void;
  onSkip: () => void;
  onRewatch?: () => void;
  onReport?: Report;
  ending?: ReactNode; // Shown at the end in place of this chapter's results.
}) {
  const steps: Step[] = [
    ...(review.length ? (["review"] as const) : []),
    "quiz",
    ...(chapter.tasks ? (["code"] as const) : []),
  ];
  const [step, setStep] = useState<Step | "done">(steps[0]);
  const [answers, setAnswers] = useState<Record<"review" | "quiz", boolean[]>>({ review: [], quiz: [] });
  const [outcome, setOutcome] = useState<TaskOutcome | null>(null);

  function next() {
    const following = steps.at(steps.indexOf(step as Step) + 1) ?? "done";
    setStep(following);
    if (following === "done") onFinish();
  }

  const tabs = <StepTabs steps={steps} current={step} />;
  const score = (kind: "review" | "quiz") => {
    const list = answers[kind];
    const right = `${list.filter(Boolean).length} of ${list.length} right`;
    return step === kind ? (list.length ? `${right} so far` : "Now") : list.length ? right : "Up next";
  };
  const frame = "grid border border-line lg:min-h-[704px] lg:grid-cols-[400px_minmax(0,1fr)]";

  if (step === "code") {
    return (
      <section aria-label={`Chapter ${number} checkpoint`} className={frame}>
        <CodingTask
          title={chapter.title}
          task={chapter.tasks!}
          tabs={tabs}
          draftKey={draftKey}
          passedCode={passedCode}
          onAttempt={onTaskAttempt}
          onReport={onReport}
          onDone={(result) => {
            setOutcome(result);
            next();
          }}
        />
      </section>
    );
  }

  const rows = steps.map((s) => [s, s === "code" ? (outcome ?? "Up next") : score(s)] as const);
  return (
    <section aria-label={`Chapter ${number} checkpoint`} className={frame}>
      <div className="flex flex-col bg-panel lg:border-r lg:border-line">
        {tabs}
        <div className="flex flex-1 flex-col p-6">
          {youtubeId && (
            <Image
              src={`https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`}
              alt=""
              width={320}
              height={180}
              unoptimized
              className="mb-5 hidden w-full border border-line lg:block"
            />
          )}
          <p className="font-semibold">{chapter.title}</p>
          <p className="mt-1 text-[15px] text-muted">{chapter.summary}</p>
          {step !== "done" && onRewatch && (
            <button onClick={onRewatch} className="btn mt-6 self-start">
              <Icon name="back" />
              Rewatch chapter
            </button>
          )}
          <dl className="mt-7 flex flex-col gap-2.5 border-t border-line pt-5 text-[15px]">
            {rows.map(([name, value]) => (
              <div key={name} className="flex justify-between">
                <dt className={`capitalize ${value === "Up next" ? "text-muted" : ""}`}>{name}</dt>
                <dd className="text-muted first-letter:uppercase">{value}</dd>
              </div>
            ))}
          </dl>
          {step !== "done" && (
            <WarnButton
              label="Skip checkpoint"
              warning="Practice is what makes the video stick. You can still open this checkpoint later from the chapter list."
              onConfirm={onSkip}
              className="mt-9 self-start lg:mt-auto"
            />
          )}
        </div>
      </div>
      {step === "done" ? (
        <Ending>
          {ending || (
            <>
              <h2 className="font-pixel text-4xl sm:text-[44px]">Chapter {number} done</h2>
              <dl className="mt-6 w-full max-w-md">
                {rows.map(([name, value]) => (
                  <div key={name} className="flex justify-between border-t border-line py-3">
                    <dt className="font-semibold capitalize">{name}</dt>
                    <dd className="text-muted first-letter:uppercase">{value}</dd>
                  </div>
                ))}
              </dl>
              <button onClick={onContinue} className="btn btn-primary mt-6">
                <Icon name="play" />
                Continue video
              </button>
            </>
          )}
        </Ending>
      ) : (
        <Quiz
          key={step}
          questions={step === "review" ? review : chapter.questions}
          answers={answers[step]}
          comesBack={!last}
          onAnswer={(question, correct) => {
            setAnswers({ ...answers, [step]: [...answers[step], correct] });
            onAnswer(question, correct);
          }}
          onDone={next}
          onReport={onReport}
        />
      )}
    </section>
  );
}

function Ending({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), []); // The button that led here is gone.
  return (
    <div
      ref={box}
      tabIndex={-1}
      className="flex flex-col items-start justify-center bg-well px-5 py-10 outline-none sm:px-14"
    >
      {children}
    </div>
  );
}
