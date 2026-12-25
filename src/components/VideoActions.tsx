"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import WarnButton from "./WarnButton";

export default function VideoActions({ videoId, started }: { videoId: string; started: boolean }) {
  const [failed, setFailed] = useState(false);

  // RLS limits both to the user's own row.
  async function save(change: "restart" | "remove") {
    const progress = createClient().from("progress");
    const { error } = await (change === "remove"
      ? progress.delete()
      : progress.update({ current_chapter: 0, completed: false, updated_at: new Date().toISOString() })
    ).eq("video_id", videoId);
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
          onConfirm={() => save("restart")}
        />
      )}
      <WarnButton
        label="Remove"
        warning="The video leaves your list and your place in it is cleared. The course stays in the library, so you can add it again."
        keepLabel="Cancel"
        onConfirm={() => save("remove")}
      />
      <p role="alert" className="text-fail empty:hidden">
        {failed && "That was not saved. Check your connection and try again."}
      </p>
    </div>
  );
}
