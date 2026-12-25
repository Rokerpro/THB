"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { extractYoutubeId } from "@/lib/youtube-id";
import { saveKey } from "./KeyField";
import { Icon } from "./ui";

const errors: Record<string, string> = {
  "invalid-link": "That is not a link to a YouTube video.",
  "no-captions": "This video has no captions. Try one that does.",
  unavailable: "This video is private, deleted or not available.",
  "youtube-busy": "YouTube did not answer. Try again in a few minutes.",
  "video-too-long": "This video is too long. Try one under about 3 hours.",
  "needs-key": "You have used your free course. Reload the page to use your own API key.",
  "invalid-key": "Anthropic does not know this API key. Check that you copied all of it, or change it in your profile.",
  "key-refused": "Anthropic refused this key. Check that its account has credit and its spending limit is not reached.",
  "claude-busy": "Claude is busy. Try again in a minute.",
};

// Asks for a course. Answers its id, or a message to show. A key that worked is kept for next time.
export async function requestCourse(
  url: string,
  apiKey: FormDataEntryValue | null = null,
  listed?: boolean,
): Promise<{ id: string } | { error: string }> {
  try {
    const response = await fetch("/api/videos", { method: "POST", body: JSON.stringify({ url, apiKey, listed }) });
    const body = await response.json();
    if (response.ok) {
      if (apiKey) saveKey(String(apiKey));
      return { id: body.id };
    }
    if (response.status === 401) return { error: "not-logged-in" };
    return { error: errors[body.error] ?? "Something went wrong. Try again." };
  } catch {
    return { error: "Something went wrong. Check your connection and try again." };
  }
}

// Asks for the course and puts it on the user's profile page, keeping the progress they already have.
export async function startCourse(url: string, apiKey: FormDataEntryValue | null = null, listed?: boolean) {
  const result = await requestCourse(url, apiKey, listed);
  if ("id" in result) {
    const { error } = await createClient()
      .from("progress")
      .upsert({ video_id: result.id }, { onConflict: "user_id,video_id", ignoreDuplicates: true });
    if (error) console.error("Could not add the video to the profile", error);
  }
  return result;
}

// A guest's link, kept while they log in. Not in the URL, because the login leaves this site.
const SAVED_LINK = "thb-link";
export const saveLink = (url: string) => localStorage.setItem(SAVED_LINK, url);

export default function LinkForm() {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, startTransition] = useTransition();

  useEffect(() => {
    const link = localStorage.getItem(SAVED_LINK);
    if (link && input.current) input.current.value = link;
  }, []);

  function submit(formData: FormData) {
    startTransition(async () => {
      setError("");
      const url = String(formData.get("url"));
      const youtubeId = extractYoutubeId(url);
      if (!youtubeId) return startTransition(() => setError(errors["invalid-link"]));

      const supabase = createClient();
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) return logIn(url);

      // A course that is already built costs nothing, so it opens without asking.
      const { data: built } = await supabase
        .from("videos")
        .select("id")
        .eq("youtube_id", youtubeId)
        .eq("status", "ready")
        .maybeSingle();
      if (!built) {
        localStorage.removeItem(SAVED_LINK);
        return startTransition(() => router.push(`/confirm?v=${youtubeId}`));
      }

      const result = await startCourse(url);
      if ("error" in result) {
        if (result.error === "not-logged-in") logIn(url);
        else startTransition(() => setError(result.error));
        return;
      }
      localStorage.removeItem(SAVED_LINK);
      startTransition(() => router.push(`/watch/${result.id}`));
    });
  }

  function logIn(url: string) {
    saveLink(url);
    router.push("/login");
  }

  return (
    <form
      className="min-w-0"
      onSubmit={(event) => {
        event.preventDefault(); // Not a form action, because React would clear the link on an error.
        submit(new FormData(event.currentTarget));
      }}
    >
      <div className="flex flex-wrap items-center gap-x-3 border border-muted bg-well p-[5px] focus-within:border-amber">
        <Icon name="link" className="ml-3 text-muted" />
        <input
          ref={input}
          name="url"
          required
          maxLength={2000}
          inputMode="url"
          autoComplete="off"
          aria-label="YouTube link"
          placeholder="YouTube link"
          className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
        />
        <button disabled={busy} className="btn btn-primary w-full px-3.5 sm:w-auto">
          {busy ? "Checking…" : "Build my course"}
        </button>
      </div>
      <p role="alert" className="mt-2 text-fail empty:hidden">
        {error}
      </p>
    </form>
  );
}
