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

// signIn and signUp answer the key of a message in AuthForm.
export async function signIn(_previous: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials(formData));
  if (error) return "signin-failed";
  redirect("/dashboard");
}

export async function signUp(_previous: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...credentials(formData),
    options: { emailRedirectTo: await callbackUrl() },
  });
  if (error) return "signup-failed";
  // There is a session only if the project does not ask to confirm the email.
  redirect(data.session ? "/dashboard" : "/login?message=check-email");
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
