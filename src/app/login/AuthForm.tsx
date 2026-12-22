"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { signIn, signInWithGoogle, signUp } from "./actions";

// Fixed texts only, so a crafted link cannot put its own words on this page.
const messages: Record<string, string> = {
  "signin-failed": "Sign-in failed. Check your email and password, and confirm your email.",
  "signup-failed": "Sign-up failed. Try a longer password, or try again later.",
  "check-email": "Check your email for a confirmation link.",
  "google-failed": "Google sign-in failed.",
  "link-failed": "That sign-in link did not work. Open it in the browser you started in.",
};

function Submit({ children, className }: { children: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={`btn h-12 ${className}`}>
      {pending ? "One moment…" : children}
    </button>
  );
}

export default function AuthForm({ signup, message = "" }: { signup: boolean; message?: string }) {
  const [result, action] = useActionState(signup ? signUp : signIn, message);
  const [email, setEmail] = useState(""); // Kept here, because React clears a form after its action.
  const title = signup ? "Create account" : "Log in";
  return (
    <>
      <h1 className="font-pixel text-5xl sm:text-[56px] sm:leading-tight">{title}</h1>
      <p className="mt-2 text-lg text-muted">Your progress and answers are saved to your account.</p>
      {messages[result] && (
        <p role="status" className="mt-6 border-l-3 border-amber bg-raised px-4 py-3">
          {messages[result]}
        </p>
      )}
      <form action={signInWithGoogle} className="mt-6">
        <Submit className="w-full">Continue with Google</Submit>
      </form>
      <p className="my-6 text-center text-sm text-muted">or use your email</p>
      <form action={action} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 font-semibold">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="field font-normal"
          />
        </label>
        <label className="flex flex-col gap-1.5 font-semibold">
          Password
          <input
            name="password"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={6}
            required
            aria-describedby={signup ? "password-rule" : undefined}
            className="field font-normal"
          />
          {signup && (
            <span id="password-rule" className="text-sm font-normal text-muted">
              At least 6 characters
            </span>
          )}
        </label>
        <Submit className="btn-primary mt-3">{title}</Submit>
      </form>
      <p className="mt-6 text-center text-muted">
        {signup ? "Already have an account? " : "New here? "}
        <Link href={signup ? "/login" : "/login?mode=signup"} className="text-ink underline underline-offset-4">
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </>
  );
}
