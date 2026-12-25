"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveLink, startCourse } from "./LinkForm";
import { Thumbnail } from "./ui";

// A button and not a link: opening a course also puts it on the user's profile page.
export default function CourseCard({
  youtubeId,
  title,
  duration,
  details,
}: {
  youtubeId: string;
  title: string;
  duration: string;
  details: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, startTransition] = useTransition();

  function open() {
    startTransition(async () => {
      setError("");
      const url = `https://www.youtube.com/watch?v=${youtubeId}`;
      const result = await startCourse(url);
      startTransition(() => {
        if (!("error" in result)) router.push(`/watch/${result.id}`);
        else if (result.error === "not-logged-in") {
          saveLink(url);
          router.push("/login");
        } else setError(result.error);
      });
    });
  }

  return (
    <li className="min-w-0">
      <button
        onClick={open}
        disabled={busy}
        className="flex h-full w-full cursor-pointer flex-col border border-line bg-panel text-left hover:border-amber hover:bg-raised disabled:cursor-default"
      >
        <Thumbnail youtubeId={youtubeId} className="border-b border-line" />
        <span className="flex w-full flex-1 flex-col p-6">
          <span className="line-clamp-2 text-lg font-semibold break-words">{title}</span>
          <span className="mt-auto flex justify-between gap-4 pt-3 text-sm text-muted">
            <span>{busy ? "Opening…" : details}</span>
            <span>{duration}</span>
          </span>
        </span>
      </button>
      <p role="alert" className="mt-2 text-fail empty:hidden">
        {error}
      </p>
    </li>
  );
}
