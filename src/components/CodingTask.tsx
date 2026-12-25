"use client";

import dynamic from "next/dynamic";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { type CourseTask, formatTime } from "@/lib/course";
import type { TestResult } from "@/lib/harness";
import { loadPython, runTests } from "@/lib/runner";
import ReportButton, { type Report } from "./ReportButton";
import WarnButton from "./WarnButton";
import { Hint, hintNames, Icon, LockedRow, TestLine, Track, withCode } from "./ui";

const CodeEditor = dynamic(() => import("./CodeEditor"), {
  ssr: false,
  loading: () => <p className="p-6 text-muted">Loading the editor…</p>,
});

export type TaskOutcome = "passed" | "solution shown" | "skipped";
export type TaskAttempt = { correct: boolean; time_spent_seconds: number; hints_used: number; code: string | null };

const HINT_AT = [0.4, 0.7, 1]; // Share of the estimated time.

const LANGUAGES = {
  javascript: { name: "JavaScript", file: "task.js" },
  python: { name: "Python", file: "task.py" },
};

export default function CodingTask({
  title,
  task,
  tabs,
  draftKey,
  passedCode,
  onAttempt,
  onDone,
  onReport,
}: {
  title: string;
  task: CourseTask;
  tabs: ReactNode;
  draftKey: string; // Where this browser keeps what the user typed.
  passedCode?: string | null; // From the account, for a browser without a draft.
  onAttempt: (attempt: TaskAttempt) => void; // Called once.
  onDone: (outcome: TaskOutcome) => void;
  onReport?: Report;
}) {
  const [code, setCode] = useState(() => localStorage.getItem(draftKey) ?? passedCode ?? task.starter_code);
  const [elapsed, setElapsed] = useState(0);
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [outcome, setOutcome] = useState<TaskOutcome | null>(null);

  useEffect(() => {
    if (outcome) return;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [outcome]);

  useEffect(() => {
    if (task.language === "python") loadPython();
  }, [task.language]);

  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []); // The quiz button that led here is gone.

  const total = task.estimated_minutes * 60;
  const hintTimes = HINT_AT.map((share) => Math.round(share * total));
  const shown = hintTimes.filter((at) => elapsed >= at).length;
  // Every test runs the code again, so show what one of them printed: the first that failed, if any.
  const printed = [results?.findIndex((r) => !r.passed && r.output), results?.findIndex((r) => r.output)].find(
    (i) => i !== undefined && i !== -1,
  );
  const passedCount = results?.filter((r) => r.passed).length;

  function change(next: string) {
    setCode(next);
    try {
      localStorage.setItem(draftKey, next);
    } catch (error) {
      console.error("Could not keep the draft", error); // The browser's storage is full.
    }
  }

  function finish(next: TaskOutcome) {
    if (outcome) return;
    setOutcome(next);
    onAttempt({ correct: next === "passed", time_spent_seconds: elapsed, hints_used: shown, code: next === "passed" ? code : null });
  }

  async function run() {
    if (running) return;
    setRunning(true);
    const next = await runTests(code, task.tests, task.language);
    setRunning(false);
    setResults(next);
    if (next.every((r) => r.passed)) finish("passed");
  }

  function skip() {
    finish("skipped");
    onDone("skipped");
  }

  return (
    <>
      <div className="flex flex-col bg-panel lg:border-r lg:border-line">
        {tabs}
        <div className="flex flex-1 flex-col p-6">
          <h2 ref={heading} tabIndex={-1} className="font-pixel text-[26px] leading-[1.1] outline-none">{title}</h2>
          <p className="mt-3 break-words whitespace-pre-line text-muted">{withCode(task.instructions)}</p>

          <div className="mt-8 flex items-end justify-between border-t border-line pt-4">
            <p role="timer" className="font-mono text-4xl leading-none font-medium">
              {formatTime(elapsed)}
            </p>
            <p className="text-sm text-muted">
              {outcome ? "Timer stopped" : shown < 3 ? `Next hint at ${formatTime(hintTimes[shown])}` : "Take your time"}
            </p>
          </div>
          <Track
            className="mt-5 [--track-bg:var(--color-panel)]"
            progress={elapsed / total}
            marks={HINT_AT.map((at, i) => ({ at, color: i < shown ? "amber" : "muted" }))}
          />

          <div aria-live="polite" className="mt-5 flex flex-col gap-3">
            {task.hints.map((hint, i) =>
              i < shown ? (
                <Hint key={i} index={i}>
                  {withCode(hint)}
                </Hint>
              ) : (
                <LockedRow key={i} label={`Hint ${i + 1}, ${hintNames[i]}`} when={formatTime(hintTimes[i])} />
              ),
            )}
            {outcome ? (
              <div className="border border-line bg-well p-4">
                <p className="font-semibold">Solution</p>
                <pre className="mt-2 overflow-x-auto font-mono text-sm leading-[1.6]">{task.solution_code}</pre>
              </div>
            ) : (
              shown < 3 && <LockedRow label="Solution" when="After hint 3" />
            )}
          </div>

          {!outcome && (
            <button onClick={() => finish("solution shown")} className="btn mt-8 self-start">
              {shown < 3 ? "Give up and show solution" : "Show solution"}
            </button>
          )}
          {onReport && (
            <div className="mt-6">
              <ReportButton onReport={(note) => onReport({ task_id: task.id }, note)} />
            </div>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col bg-well">
        <div className="flex h-12 items-center justify-between bg-panel pr-6">
          <span className="flex h-full items-center border-t-2 border-amber bg-well px-6 font-mono text-sm">{LANGUAGES[task.language].file}</span>
          <span className="text-sm text-muted">{LANGUAGES[task.language].name}</span>
        </div>
        <div className="relative min-h-80 flex-1">
          <CodeEditor value={code} language={task.language} onChange={change} onRun={run} />
        </div>
        <div className="border-t border-line bg-panel px-6 py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 role="status" className="text-lg font-semibold">
              {results ? `${passedCount} of ${results.length} tests pass` : `${task.tests.length} tests to pass`}
            </h3>
            <p className="text-sm text-muted">Runs only in your browser. Ctrl+Enter runs the tests.</p>
          </div>
          <ul className="mt-3 flex max-h-60 flex-col gap-2 overflow-y-auto">
            {task.tests.map((test, i) =>
              results ? (
                <TestLine
                  key={i}
                  passed={results[i].passed}
                  label={test.description}
                  error={results[i].error?.replace(/^Error: /, "")}
                />
              ) : (
                <li key={i} className="flex items-center gap-3 text-[15px] text-muted">
                  <Icon name="box" />
                  {test.description}
                </li>
              ),
            )}
          </ul>
          {results && printed !== undefined && (
            <div className="mt-4 border border-line bg-well p-4">
              <p className="text-sm text-muted">Printed during “{task.tests[printed].description}”</p>
              <pre className="mt-2 max-h-40 overflow-auto font-mono text-sm leading-[1.6] whitespace-pre-wrap">
                {results[printed].output}
              </pre>
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button disabled={running} onClick={run} className={`btn ${outcome ? "" : "btn-primary"}`}>
              <Icon name="play" />
              {running ? "Running…" : "Run tests"}
            </button>
            {code !== task.starter_code && (
              <button onClick={() => change(task.starter_code)} className="btn">
                Reset code
              </button>
            )}
            {outcome ? (
              <button onClick={() => onDone(outcome)} className="btn btn-primary">
                Continue
              </button>
            ) : (
              <WarnButton
                label="Skip task"
                warning="Writing the code yourself is where most of the learning happens."
                onConfirm={skip}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
