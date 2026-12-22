import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export default function LogoutPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">Log out</h1>
      <form action={signOut} className="flex flex-col">
        <button className="rounded border border-zinc-400 p-2 font-medium">Log out</button>
      </form>
    </main>
  );
}
