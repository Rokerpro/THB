"use client";

import { useEffect } from "react";
import { useFormStatus } from "react-dom";
import { forgetKey } from "@/components/KeyField";
import { signIn } from "./actions";

// Fixed texts only, so a crafted link cannot put its own words on this page.
const messages: Record<string, string> = {
  "signin-failed": "Sign-in failed. Try again.",
  "link-failed": "Sign-in did not finish. Try again in this browser.",
};

function Providers() {
  const { pending } = useFormStatus();
  return (
    <>
      <button name="provider" value="google" disabled={pending} className="btn h-12 w-full">
        Continue with Google
      </button>
      <button name="provider" value="github" disabled={pending} className="btn h-12 w-full">
        Continue with GitHub
      </button>
    </>
  );
}

export default function AuthForm({ message = "" }: { message?: string }) {
  useEffect(forgetKey, []); // Logging out leads here. The next user of this browser must not get the key.
  return (
    <>
      <h1 className="font-pixel text-5xl sm:text-[56px] sm:leading-tight">Log in</h1>
      <p className="mt-2 text-lg text-muted">
        Your progress and answers are saved to your account. New here? This creates one.
      </p>
      {messages[message] && (
        <p role="status" className="mt-6 border-l-3 border-amber bg-raised px-4 py-3">
          {messages[message]}
        </p>
      )}
      <form action={signIn} className="mt-6 flex flex-col gap-4">
        <Providers />
      </form>
    </>
  );
}
