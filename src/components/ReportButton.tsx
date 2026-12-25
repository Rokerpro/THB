"use client";

import { useId, useRef, useState } from "react";

// Answers whether the report was saved.
export type Report = (about: { question_id: string } | { task_id: string }, note: string) => Promise<boolean>;

export default function ReportButton({ onReport }: { onReport: (note: string) => Promise<boolean> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [state, setState] = useState<"open" | "sending" | "failed" | "sent">("open");

  if (state === "sent") {
    return (
      <p role="status" className="text-sm text-muted">
        Thanks, your report was sent.
      </p>
    );
  }
  return (
    <>
      <button
        onClick={() => dialog.current?.showModal()}
        className="cursor-pointer text-sm text-muted underline underline-offset-4 hover:text-ink"
      >
        Report a problem
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        className="m-auto w-[calc(100%-32px)] max-w-md border border-line bg-panel p-6 text-ink backdrop:bg-well/80"
      >
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            const note = String(new FormData(event.currentTarget).get("note")).trim();
            if (!note) return;
            setState("sending");
            setState((await onReport(note)) ? "sent" : "failed");
          }}
        >
          <h2 id={id} className="text-xl font-semibold">
            Report a problem
          </h2>
          <label htmlFor={`${id}-note`} className="mt-2 block text-muted">
            What is wrong? For example, the marked answer is not right.
          </label>
          <textarea
            id={`${id}-note`}
            name="note"
            required
            maxLength={1000}
            rows={4}
            className="mt-3 w-full border border-muted bg-well p-3 outline-none focus:border-amber"
          />
          <p role="alert" className="text-fail empty:hidden">
            {state === "failed" && "Your report was not sent. Check your connection and try again."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button disabled={state === "sending"} className="btn btn-primary">
              {state === "sending" ? "Sending…" : "Send"}
            </button>
            <button type="button" onClick={() => dialog.current?.close()} className="btn">
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
