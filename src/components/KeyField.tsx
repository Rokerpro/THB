"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

// The key stays in this browser. It is sent only to build a course, and the login page clears it.
const SAVED_KEY = "thb-anthropic-key";

// Browsers send "storage" only to other tabs, so this tab is told by hand.
const changed = () => void window.dispatchEvent(new Event("storage"));
export function saveKey(key: string) {
  localStorage.setItem(SAVED_KEY, key.trim());
  changed();
}
export function forgetKey() {
  localStorage.removeItem(SAVED_KEY);
  changed();
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

// The saved key, null without one, or undefined on the server, which cannot know.
const useSavedKey = () =>
  useSyncExternalStore<string | null | undefined>(subscribe, () => localStorage.getItem(SAVED_KEY), () => undefined);

function KeyInput({ label }: { label: string }) {
  return (
    <div>
      <label htmlFor="api-key" className="font-semibold">
        {label}
      </label>
      <input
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
        and set a spending limit there. Anthropic bills you for each build. We never save your key: it stays in this
        browser until you log out or remove it.
      </p>
    </div>
  );
}

const Ending = ({ of }: { of: string }) => <span className="font-mono text-ink">…{of.slice(-4)}</span>;

// Put it in a form and read "apiKey". Asks for a key only if this browser has none.
export default function KeyField() {
  const saved = useSavedKey();
  if (saved === undefined) return null;
  if (!saved) return <KeyInput label="Your Anthropic API key" />;
  return (
    <p className="text-muted">
      <input type="hidden" name="apiKey" value={saved} />
      Using the API key you last used, ending in <Ending of={saved} />.{" "}
      <Link href="/profile#key" className="underline hover:text-ink">
        Change it in your profile
      </Link>
    </p>
  );
}

// For the profile page.
export function KeySettings() {
  const saved = useSavedKey();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        saveKey(String(new FormData(event.currentTarget).get("apiKey")));
        event.currentTarget.reset();
      }}
    >
      <p role="status" className="mb-5 text-muted">
        {saved ? (
          <>
            Your key ends in <Ending of={saved} />.
          </>
        ) : (
          saved === null && "No key in this browser. You need one after your free course."
        )}
      </p>
      <KeyInput label={saved ? "New key" : "Your key"} />
      <div className="mt-5 flex flex-wrap gap-3">
        <button className="btn btn-primary">{saved ? "Change key" : "Save key"}</button>
        {saved && (
          <button type="button" onClick={forgetKey} className="btn">
            Remove key
          </button>
        )}
      </div>
    </form>
  );
}
