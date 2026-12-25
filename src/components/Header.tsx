import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "./ui";

// The user's picture from Google or GitHub. Their initial lies under it, for when there is none or it does not load.
async function Account() {
  const { data: auth } = await (await createClient()).auth.getClaims();
  if (!auth) {
    return (
      <Link href="/login" className="btn min-h-10 px-7">
        Log in
      </Link>
    );
  }
  const { email, user_metadata } = auth.claims;
  const picture = user_metadata?.avatar_url;
  return (
    <Link
      href="/profile"
      aria-label="Profile"
      className="relative flex size-10 items-center justify-center overflow-hidden rounded-full border border-muted bg-raised font-semibold text-ink uppercase hover:border-amber"
    >
      {email?.[0]}
      {picture && (
        // eslint-disable-next-line @next/next/no-img-element -- Google and GitHub already serve it small.
        <img src={picture} alt="" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />
      )}
    </Link>
  );
}

// `children` are extra links, left of the picture.
export default function Header({ title, children }: { title?: string | null; children?: ReactNode }) {
  return (
    <header className="border-b border-line bg-panel">
      <div className="flex min-h-[63px] flex-wrap items-center gap-x-8 gap-y-1 px-4 py-2 sm:px-8">
        <Link href="/" className="lg:w-38">
          <Logo />
        </Link>
        <p className="order-last w-full truncate font-semibold md:order-none md:w-auto md:flex-1">{title}</p>
        <nav className="ml-auto flex items-center gap-5 text-muted sm:gap-10">
          {children}
          <Link href="/library" className="hover:text-ink">
            Library
          </Link>
          <Suspense fallback={<span className="size-10" />}>
            <Account />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
