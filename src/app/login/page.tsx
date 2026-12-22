import { Suspense } from "react";
import { signIn, signInWithGoogle, signUp } from "./actions";

// Fixed texts only, so a crafted link cannot put its own words on this page.
const messages: Record<string, string> = {
  "signin-failed": "Sign-in failed. Check your email and password, and confirm your email.",
  "signup-failed": "Sign-up failed. Try a longer password, or try again later.",
  "check-email": "Check your email for a confirmation link.",
  "google-failed": "Google sign-in failed.",
  "link-failed": "That sign-in link did not work. Open it in the browser you started in.",
};

async function Message({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { message } = await searchParams;
  return <p role="status">{messages[String(message)]}</p>;
}

const field = "rounded border border-zinc-400 bg-transparent p-2";
const button = "rounded border border-zinc-400 p-2 font-medium";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">Log in</h1>
      <Suspense>
        <Message searchParams={searchParams} />
      </Suspense>
      <form action={signIn} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          Email
          <input name="email" type="email" autoComplete="email" required className={field} />
        </label>
        <label className="flex flex-col gap-1">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            minLength={6}
            required
            className={field}
          />
        </label>
        <button className={button}>Log in</button>
        <button formAction={signUp} className={button}>
          Create account
        </button>
      </form>
      <form action={signInWithGoogle} className="flex flex-col">
        <button className={button}>Continue with Google</button>
      </form>
    </main>
  );
}
