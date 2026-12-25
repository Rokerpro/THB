import type { CSSProperties, ReactNode } from "react";

// Pixel icons exported from the Penpot file: width, height, path.
const icons = {
  check: [16, 12, "M14 0h2v2h-2zM12 2h4v2h-4zM0 4h2v2h-2zM10 4h4v2h-4zM0 6h4v2h-4zM8 6h4v2h-4zM2 8h8v2h-8zM4 10h4v2h-4z"],
  cross: [16, 14, "M0 0h4v2h-4zM12 0h4v2h-4zM2 2h4v2h-4zM10 2h4v2h-4zM4 4h8v2h-8zM6 6h4v2h-4zM4 8h8v2h-8zM2 10h4v2h-4zM10 10h4v2h-4zM0 12h4v2h-4zM12 12h4v2h-4z"],
  code: [16, 12, "M4 0h2v2h-2zM10 0h2v2h-2zM2 2h2v2h-2zM12 2h2v2h-2zM0 4h2v2h-2zM14 4h2v2h-2zM0 6h2v2h-2zM14 6h2v2h-2zM2 8h2v2h-2zM12 8h2v2h-2zM4 10h2v2h-2zM10 10h2v2h-2z"],
  quiz: [12, 14, "M2 0h8v2h-8zM0 2h4v2h-4zM8 2h4v2h-4zM8 4h4v2h-4zM6 6h4v2h-4zM4 8h4v2h-4zM4 12h4v2h-4z"],
  bulb: [16, 16, "M4 0h8v2h-8zM2 2h2v2h-2zM12 2h2v2h-2zM0 4h2v2h-2zM14 4h2v2h-2zM0 6h2v2h-2zM14 6h2v2h-2zM2 8h2v2h-2zM12 8h2v2h-2zM4 10h8v2h-8zM4 12h8v2h-8zM6 14h4v2h-4z"],
  lock: [16, 16, "M4 0h8v2h-8zM2 2h2v2h-2zM12 2h2v2h-2zM2 4h2v2h-2zM12 4h2v2h-2zM0 6h16v2h-16zM0 8h6v2h-6zM10 8h6v2h-6zM0 10h6v2h-6zM10 10h6v2h-6zM0 12h16v2h-16zM0 14h16v2h-16z"],
  play: [14, 16, "M0 0h2v2h-2zM0 2h6v2h-6zM0 4h10v2h-10zM0 6h14v2h-14zM0 8h14v2h-14zM0 10h10v2h-10zM0 12h6v2h-6zM0 14h2v2h-2z"],
  back: [16, 16, "M6 0h2v2h-2zM14 0h2v2h-2zM4 2h4v2h-4zM12 2h4v2h-4zM2 4h6v2h-6zM10 4h6v2h-6zM0 6h16v2h-16zM0 8h16v2h-16zM2 10h6v2h-6zM10 10h6v2h-6zM4 12h4v2h-4zM12 12h4v2h-4zM6 14h2v2h-2zM14 14h2v2h-2z"],
  box: [16, 16, "M0 0h16v2h-16zM0 14h16v2h-16zM0 2h2v12h-2zM14 2h2v12h-2z"],
  dot: [8, 8, "M0 0h8v8h-8z"],
  link: [16, 12, "M2 0h6v2h-6zM0 2h2v2h-2zM8 2h2v2h-2zM0 4h2v2h-2zM6 4h8v2h-8zM2 6h8v2h-8zM14 6h2v2h-2zM6 8h2v2h-2zM14 8h2v2h-2zM8 10h6v2h-6z"],
} as const;

// Claude marks code in its text with backticks. The odd parts are the ones between them.
export const withCode = (text: string) =>
  text.split(/`([^`\n]+)`/).map((part, i) => (i % 2 ? <code key={i} className="font-mono text-[0.92em] text-ink">{part}</code> : part));

export type IconName = keyof typeof icons;

export function Icon({ name, className = "", scale = 1 }: { name: IconName; className?: string; scale?: number }) {
  const [width, height, path] = icons[name];
  return (
    <svg
      aria-hidden
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
      className={`shrink-0 ${className}`}
    >
      <path d={path} />
    </svg>
  );
}

export function Logo({ height = 24 }: { height?: number }) {
  return (
    <svg role="img" aria-label="Tutorial Hell Breaker" height={height} viewBox="0 0 99 24">
      <path className="fill-ink" d="M0 9h6v6h-6zM9 9h6v6h-6zM30 9h6v6h-6z" />
      <path className="fill-amber" d="M18 0h9v24h-9z" />
      <path
        className="fill-ink"
        transform="translate(48 1.5)"
        d="M0 0h15v3h-15zM18 0h3v3h-3zM30 0h3v3h-3zM36 0h12v3h-12zM6 3h3v18h-3zM18 3h3v18h-3zM30 3h3v18h-3zM36 3h3v18h-3zM48 3h3v6h-3zM21 9h9v3h-9zM39 9h9v3h-9zM48 12h3v6h-3zM39 18h9v3h-9z"
      />
    </svg>
  );
}

const cells = (color: string): CSSProperties => ({
  backgroundImage: `linear-gradient(90deg, ${color} 83.4%, transparent 0)`,
  backgroundSize: "12px 100%",
  backgroundRepeat: "round no-repeat",
});

export type Mark = { at: number; color: "amber" | "line" | "muted" };
const markColors = { amber: "bg-amber", line: "bg-line", muted: "bg-muted" };

// The pixel progress bar. `progress` and each mark's `at` go from 0 to 1. On a panel, set --track-bg
// to its color, so the marks stand clear of the cells.
export function Track({ progress, marks, className = "" }: { progress: number; marks: Mark[]; className?: string }) {
  return (
    <div aria-hidden className={`relative h-6 ${className}`}>
      <div className="absolute inset-x-0 top-[7px] h-2.5" style={cells("var(--color-line)")} />
      <div
        className="absolute inset-x-0 top-[7px] h-2.5"
        style={{ ...cells("var(--color-ink)"), clipPath: `inset(0 ${100 - clamp(progress) * 100}% 0 0)` }}
      />
      {marks.map(({ at, color }, i) => (
        <span
          key={i}
          className={`absolute top-0 h-6 w-2.5 shadow-[0_0_0_2px_var(--track-bg,var(--color-page))] ${markColors[color]}`}
          style={{ left: `calc((100% - 10px) * ${clamp(at)})` }}
        />
      ))}
    </div>
  );
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

export type Step = "review" | "quiz" | "code";
const stepIcons = { review: "back", quiz: "quiz", code: "code" } as const;

export function StepTabs({ steps, current }: { steps: Step[]; current: Step | "done" }) {
  const now = current === "done" ? steps.length : steps.indexOf(current);
  return (
    <ol className="flex h-12 border-b border-line bg-page">
      {steps.map((step, i) => (
        <li
          key={step}
          aria-current={i === now ? "step" : undefined}
          className={`flex flex-1 items-center gap-2.5 border-b-3 pl-6 font-semibold capitalize ${
            i === now ? "border-amber bg-raised" : "border-transparent text-muted"
          }`}
        >
          {i < now ? (
            <Icon name="check" className="text-pass" />
          ) : (
            <Icon name={stepIcons[step]} className={i === now ? "text-amber" : ""} />
          )}
          {step}
          {i < now && <span className="sr-only">(done)</span>}
        </li>
      ))}
    </ol>
  );
}

export const hintNames = ["the idea", "the approach", "almost there"];

export function Hint({ index, children }: { index: number; children: ReactNode }) {
  return (
    <div className="border-l-3 border-amber bg-raised px-4 py-3.5">
      <p className="flex items-center gap-3 font-semibold">
        <Icon name="bulb" className="text-amber" />
        Hint {index + 1}, {hintNames[index]}
      </p>
      <p className="mt-1.5 text-[15px] leading-[1.45] whitespace-pre-line">{children}</p>
    </div>
  );
}

export function LockedRow({ label, when }: { label: string; when: string }) {
  return (
    <p className="flex items-center gap-3 text-[15px] text-muted">
      <Icon name="lock" />
      {label}
      <span className="ml-auto">{when}</span>
    </p>
  );
}

export function TestLine({ passed, label, error }: { passed: boolean; label: string; error?: string }) {
  return (
    <li className="flex gap-3 text-[15px]">
      <span className={`flex h-6 w-16 shrink-0 items-center gap-3 font-semibold ${passed ? "text-pass" : "text-fail"}`}>
        <Icon name={passed ? "check" : "cross"} />
        {passed ? "Pass" : "Fail"}
      </span>
      <span className="min-w-0">
        {label}
        {error && <span className="block font-mono text-[13px] break-words text-muted">{error}</span>}
      </span>
    </li>
  );
}

export function Thumbnail({ youtubeId, className = "" }: { youtubeId: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- YouTube already serves it small.
    <img
      src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
      alt=""
      loading="lazy"
      className={`aspect-video w-full bg-well object-cover ${className}`}
    />
  );
}
