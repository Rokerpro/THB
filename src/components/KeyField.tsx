"use client";

import { useEffect, useRef } from "react";

// The key stays in this browser. It is sent only to build a course, and the login page clears it.
const SAVED_KEY = "thb-anthropic-key";
export const saveKey = (key: string) => localStorage.setItem(SAVED_KEY, key);
export const forgetKey = () => localStorage.removeItem(SAVED_KEY);

// Put it in a form and read "apiKey".
export default function KeyField() {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current) input.current.value ||= localStorage.getItem(SAVED_KEY) ?? "";
  }, []);
  return (
    <div>
      <label htmlFor="api-key" className="font-semibold">
        Your Anthropic API key
      </label>
      <input
        ref={input}
        id="api-key"
        name="apiKey"
        type="password"
        required
        maxLength={300}
        autoComplete="off"
        spellCheck={false}
        placeholder="sk-ant-…"
        aria-describedby="api-key-help"
        className="mt-2 h-13 w-full border border-muted bg-well px-4 outline-none placeholder:text-muted focus:border-amber"
      />
      <p id="api-key-help" className="mt-2 text-[15px] text-muted">
        Make one in the{" "}
        <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer" className="underline">
          Claude Console
        </a>{" "}
        and set a spending limit there. Anthropic bills you for the build. We never save your key: it stays in this
        browser until you log out or{" "}
        <button
          type="button"
          onClick={() => {
            forgetKey();
            if (input.current) input.current.value = "";
          }}
          className="cursor-pointer underline"
        >
          remove it
        </button>
        .
      </p>
    </div>
  );
}
