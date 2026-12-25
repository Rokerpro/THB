"use client";

import { useId, useRef } from "react";

// Asks before it acts. Skipping uses it: that warns, but never locks.
export default function WarnButton({
  label,
  warning,
  keepLabel = "Keep going",
  onConfirm,
  className = "",
}: {
  label: string;
  warning: string;
  keepLabel?: string;
  onConfirm: () => void;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <button onClick={() => dialog.current?.showModal()} className={`btn ${className}`}>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={id}
        className="m-auto w-[calc(100%-32px)] max-w-md border border-line bg-panel p-6 text-ink backdrop:bg-well/80"
      >
        <h2 id={id} className="text-xl font-semibold">
          {label}?
        </h2>
        <p className="mt-2 text-muted">{warning}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button autoFocus onClick={() => dialog.current?.close()} className="btn btn-primary">
            {keepLabel}
          </button>
          <button
            onClick={() => {
              dialog.current?.close();
              onConfirm();
            }}
            className="btn"
          >
            {label}
          </button>
        </div>
      </dialog>
    </>
  );
}
