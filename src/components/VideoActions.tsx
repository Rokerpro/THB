"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import WarnButton from "./WarnButton";

export default function VideoActions({
  videoId,
  started,
  listed,
}: {
  videoId: string;
  started: boolean;
  listed?: boolean; // Only for the user who built the course.
}) {
  const [failed, setFailed] = useState(false);

  // RLS limits all of these to the user's own rows.
  const supabase = createClient();
  const remove = () => save(supabase.from("progress").delete().eq("video_id", videoId));
  const restart = () =>
    save(
      supabase
        .from("progress")
        .update({ current_chapter: 0, completed: false, updated_at: new Date().toISOString() })
        .eq("video_id", videoId),
    );
  const toggleListed = () => save(supabase.from("videos").update({ listed: !listed }).eq("id", videoId));

  async function save(query: PromiseLike<{ error: unknown }>) {
    const { error } = await query;
    if (error) console.error("Could not change the video list", error);
    setFailed(Boolean(error));
    // Not router.refresh(): Next.js keeps visited pages alive, so an open course would keep its old progress.
    if (!error) location.reload();
  }

  return (
    <div className="flex basis-full flex-wrap items-center gap-3 border-t border-line pt-5">
      {started && (
        <WarnButton
          label="Start over"
          warning="You go back to chapter 1 and every checkpoint opens again. Your saved code and past answers are kept."
          keepLabel="Cancel"
          onConfirm={restart}
        />
      )}
      {listed !== undefined && (
        <button onClick={toggleListed} className="btn">
          {listed ? "Hide from library" : "Show in library"}
        </button>
      )}
      <WarnButton
        label="Remove"
        warning="The video leaves your list and your place in it is cleared. The course itself is kept, so you can add it again with the same link."
        keepLabel="Cancel"
        onConfirm={remove}
      />
      <p role="alert" className="text-fail empty:hidden">
        {failed && "That was not saved. Check your connection and try again."}
      </p>
    </div>
  );
}
