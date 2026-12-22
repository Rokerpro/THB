import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google sign-in and email confirmation links land here with a one-time code.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  let failed = true;
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) console.error("Sign-in link failed", error);
    failed = Boolean(error);
  }
  // Not an absolute URL from request.url: that says "localhost" even when another device asks.
  redirect(failed ? "/login?message=link-failed" : "/dashboard");
}
