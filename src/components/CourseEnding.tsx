import Link from "next/link";
import type { ReactNode } from "react";

export type ChapterResult = { title: string; text: string; right: number; questions: number; task: "none" | "passed" | "open" };

// The last screen of a course: the totals, and the chapters that are worth another go.
export default function CourseEnding({
  results,
  onOpen,
  children,
}: {
  results: ChapterResult[];
  onOpen: (index: number) => void;
  children: ReactNode;
}) {
  const sum = (pick: (r: ChapterResult) => number) => results.reduce((total, r) => total + pick(r), 0);
  const tasks = results.filter((r) => r.task !== "none");
  const unfinished = results
    .map((r, index) => ({ ...r, index }))
    .filter((r) => r.right < r.questions || r.task === "open");
  const totals = [
    ["Questions right", `${sum((r) => r.right)} of ${sum((r) => r.questions)}`],
    ...(tasks.length ? [["Tasks passed", `${tasks.filter((r) => r.task === "passed").length} of ${tasks.length}`]] : []),
  ];
  return (
    <>
      <h2 className="font-pixel text-4xl sm:text-[44px]">Course finished</h2>
      <dl className="mt-6 w-full max-w-xl">
        {totals.map(([name, value]) => (
          <div key={name} className="flex justify-between border-t border-line py-3">
            <dt className="font-semibold">{name}</dt>
            <dd className="text-muted">{value}</dd>
          </div>
        ))}
      </dl>
      {unfinished.length > 0 ? (
        <>
          <h3 className="mt-6 text-xl font-semibold">Worth another go</h3>
          <ul className="mt-3 max-h-80 w-full max-w-xl overflow-y-auto">
            {unfinished.map(({ index, title, text }) => (
              <li key={index} className="flex items-center gap-4 border-t border-line py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-muted">{text}</p>
                </div>
                <button onClick={() => onOpen(index)} className="btn">
                  Open
                  <span className="sr-only">the checkpoint of {title}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-6 text-muted">Every question right and every task passed.</p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/library" className="btn btn-primary">
          Find the next course
        </Link>
        {children}
      </div>
    </>
  );
}
