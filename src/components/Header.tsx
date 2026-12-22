import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { Logo } from "./ui";

export default function Header({ title }: { title?: string | null }) {
  return (
    <header className="border-b border-line bg-panel">
      <div className="flex min-h-[63px] flex-wrap items-center gap-x-8 gap-y-1 px-4 py-2 sm:px-8">
        <Link href="/" className="lg:w-38">
          <Logo />
        </Link>
        <p className="order-last w-full truncate font-semibold md:order-none md:w-auto md:flex-1">{title}</p>
        <nav className="ml-auto flex items-center gap-6 text-muted sm:gap-12">
          <Link href="/dashboard" className="hover:text-ink">
            Your videos
          </Link>
          <form action={signOut}>
            <button className="cursor-pointer hover:text-ink">Log out</button>
          </form>
        </nav>
      </div>
    </header>
  );
}
