"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import KeyField from "./KeyField";
import { startCourse } from "./LinkForm";

export default function ConfirmButtons({ youtubeId, needsKey }: { youtubeId: string; needsKey: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, startTransition] = useTransition();

  function build(formData: FormData) {
    startTransition(async () => {
      setError("");
      const result = await startCourse(
        `https://www.youtube.com/watch?v=${youtubeId}`,
        formData.get("apiKey"),
        !formData.has("hide"),
      );
      startTransition(() => {
        if (!("error" in result)) router.push(`/watch/${result.id}`);
        else if (result.error === "not-logged-in") router.push("/login");
        else setError(result.error);
      });
    });
  }

  return (
    <form
      className="mt-8 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault(); // Not a form action, because React would clear the key on an error.
        build(new FormData(event.currentTarget));
      }}
    >
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" name="hide" className="mt-1 size-4 shrink-0 accent-amber" />
        <span>
          <span className="block font-semibold">Hide my course from the library</span>
          <span className="block text-[15px] text-muted">
            Anyone who pastes the same video link can still open it. You can change this in your profile.
          </span>
        </span>
      </label>
      {needsKey && <KeyField />}
      <button disabled={busy} className="btn btn-primary min-h-13">
        {busy ? "Starting…" : "Yes, build my course"}
      </button>
      <Link href="/profile" className="btn min-h-13">
        No, use another link
      </Link>
      <p role="alert" className="text-fail empty:hidden">
        {error}
      </p>
    </form>
  );
}
