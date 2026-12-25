"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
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

// Deletes the logged-in user. Their rows go with them, and their courses stay without a builder.
// Returns only if it failed.
export async function deleteAccount() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/login");
  const admin = createAdminClient();
  const { error: rememberError } = await admin.rpc("remember_free_course", { p_user_id: auth.claims.sub });
  const error = rememberError ?? (await admin.auth.admin.deleteUser(auth.claims.sub)).error;
  if (error) {
    console.error("Could not delete the account", error);
    return;
  }
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?message=account-deleted");
}
