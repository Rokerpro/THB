"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Supabase rejects redirect URLs that are not on the project's allow list.
async function callbackUrl() {
  return `${(await headers()).get("origin")}/auth/callback`;
}

function credentials(formData: FormData) {
  return {
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  };
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials(formData));
  redirect(error ? "/login?message=signin-failed" : "/dashboard");
}

export async function signUp(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    ...credentials(formData),
    options: { emailRedirectTo: await callbackUrl() },
  });
  redirect(`/login?message=${error ? "signup-failed" : "check-email"}`);
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await callbackUrl() },
  });
  redirect(error ? "/login?message=google-failed" : data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
