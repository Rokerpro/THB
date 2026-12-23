"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { startCourse } from "./LinkForm";

export default function ConfirmButtons({ youtubeId }: { youtubeId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, startTransition] = useTransition();

  function build() {
    startTransition(async () => {
      setError("");
      const result = await startCourse(`https://www.youtube.com/watch?v=${youtubeId}`);
      startTransition(() => {
        if (!("error" in result)) router.push(`/watch/${result.id}`);
        else if (result.error === "not-logged-in") router.push("/login");
        else setError(result.error);
      });
    });
  }

  return (
    <div className="mt-8 flex flex-col gap-4">
      <button onClick={build} disabled={busy} className="btn btn-primary min-h-13">
        {busy ? "Starting…" : "Yes, build my course"}
      </button>
      <Link href="/dashboard" className="btn min-h-13">
        No, use another link
      </Link>
      <p role="alert" className="text-fail empty:hidden">
        {error}
      </p>
    </div>
  );
}
