import Link from "next/link";
import Header from "@/components/Header";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="m-auto max-w-md p-8">
        <h1 className="font-pixel text-4xl">Page not found</h1>
        <p className="mt-3 text-muted">This link is wrong, or the course no longer exists.</p>
        <Link href="/library" className="btn btn-primary mt-6">
          Open the library
        </Link>
      </main>
    </>
  );
}
