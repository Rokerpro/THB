import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui";
import AuthForm from "./AuthForm";

export const metadata = { title: "Log in" };

async function Form({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { mode, message } = await searchParams;
  return <AuthForm signup={mode === "signup"} message={String(message)} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <div className="flex flex-col px-4 py-8 sm:px-8 xl:px-20">
        <Link href="/" className="self-start">
          <Logo />
        </Link>
        <main className="mx-auto my-auto w-full max-w-[420px] py-12 lg:mx-0">
          <Suspense>
            <Form searchParams={searchParams} />
          </Suspense>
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
