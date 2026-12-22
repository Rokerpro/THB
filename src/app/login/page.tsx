import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui";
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
  const text = messages[String((await searchParams).message)];
  return (
    text && (
      <p role="status" className="mt-6 border-l-3 border-amber bg-raised px-4 py-3">
        {text}
      </p>
    )
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <div className="flex flex-col px-4 py-8 sm:px-8 xl:px-20">
        <Link href="/" className="self-start">
          <Logo />
        </Link>
        <main className="mx-auto my-auto w-full max-w-[420px] py-12 lg:mx-0">
          <h1 className="font-pixel text-5xl sm:text-[56px]">Log in</h1>
          <p className="mt-2 text-lg text-muted">Your progress and answers are saved to your account.</p>
          <Suspense>
            <Message searchParams={searchParams} />
          </Suspense>
          <form action={signInWithGoogle} className="mt-6">
            <button className="btn h-12 w-full">Continue with Google</button>
          </form>
          <p className="my-6 text-center text-sm text-muted">or use your email</p>
          <form action={signIn} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 font-semibold">
              Email
              <input name="email" type="email" autoComplete="email" required className="field font-normal" />
            </label>
            <label className="flex flex-col gap-1.5 font-semibold">
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                minLength={6}
                required
                className="field font-normal"
              />
            </label>
            <button className="btn btn-primary mt-3 h-12">Log in</button>
            <p className="mt-2 text-center text-muted">
              New here? Fill in both fields and{" "}
              <button formAction={signUp} className="cursor-pointer text-ink underline underline-offset-4">
                create an account
              </button>
            </p>
          </form>
        </main>
      </div>
      <div aria-hidden className="relative hidden items-center overflow-hidden border-l border-line bg-panel lg:flex">
        <div className="w-full border-y border-line bg-well px-12 py-24 font-mono text-2xl leading-[1.6] whitespace-pre xl:text-4xl">
          <span className="text-muted">items</span>
          {"\n  .filter(inStock)"}
        </div>
        <div className="absolute inset-y-0 right-1/4 flex w-44 items-end bg-amber p-5 text-xl font-semibold text-well">
          <p className="mb-24">You left off at a checkpoint.</p>
        </div>
      </div>
    </div>
  );
}
