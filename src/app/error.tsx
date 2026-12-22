"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="m-auto max-w-md p-8">
      <h1 className="font-pixel text-4xl">Something went wrong</h1>
      <p className="mt-3 text-muted">This page did not load. Your saved progress is safe.</p>
      <button onClick={retry} className="btn btn-primary mt-6">
        Try again
      </button>
    </main>
  );
}
