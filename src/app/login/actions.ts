"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signIn(formData: FormData) {
  const provider = formData.get("provider");
  if (provider !== "google" && provider !== "github") redirect("/login?message=signin-failed");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    // Supabase rejects redirect URLs that are not on the project's allow list.
    options: { redirectTo: `${(await headers()).get("origin")}/auth/callback` },
  });
  redirect(error ? "/login?message=signin-failed" : data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
