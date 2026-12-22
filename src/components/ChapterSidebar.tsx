import { type CourseChapter, formatTime } from "@/lib/course";
import { Icon } from "./ui";

export default function ChapterSidebar({
  chapters,
  current,
  playing,
  time,
  results,
  onSelect,
}: {
  chapters: CourseChapter[];
  current: number; // First chapter with an open checkpoint.
  playing: number;
  time: number;
  results: string[]; // One line per finished chapter.
  onSelect: (index: number) => void;
}) {
  return (
    <aside className="border border-line bg-panel lg:max-h-[calc(100vh-196px)] lg:min-h-96 lg:overflow-y-auto">
      <div className="flex items-baseline justify-between px-6 py-4">
        <h2 className="text-xl font-semibold">Chapters</h2>
        <p className="text-sm text-muted">
          {current} of {chapters.length} done
        </p>
      </div>
      <ol>
        {chapters.map((chapter, i) => {
          const done = i < current;
          const now = i === playing;
          const left = chapter.checkpoint_seconds - time;
          return (
            <li key={chapter.id}>
              <button
                onClick={() => onSelect(i)}
                aria-current={now || undefined}
                className={`flex min-h-26 w-full cursor-pointer items-start gap-4 border-t border-l-3 border-t-line py-4 pr-6 pl-5 text-left -outline-offset-2 hover:bg-raised ${
                  now ? "border-l-amber bg-raised" : "border-l-transparent"
                }`}
              >
                <span className="flex h-5.5 w-4 shrink-0 items-center justify-center">
                  {now ? (
                    <Icon name="play" className="text-amber" />
                  ) : done ? (
                    <Icon name="check" className="text-pass" />
                  ) : (
                    <Icon name="dot" className="text-muted" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[15px] font-semibold ${done || now ? "" : "text-muted"}`}>
                    {chapter.title}
                  </span>
                  <span className={`mt-1 block text-sm ${now && !done && left > 0 ? "text-amber" : "text-muted"}`}>
                    {done
                      ? results[i]
                      : now && left > 0
                        ? `${formatTime(left)} until the checkpoint`
                        : `Checkpoint at ${formatTime(chapter.checkpoint_seconds)}`}
                  </span>
                </span>
                <span className="text-sm text-muted">
                  {formatTime(chapter.end_seconds - chapter.start_seconds)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
