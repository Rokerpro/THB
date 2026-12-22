import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google sign-in and email confirmation links land here with a one-time code.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return Response.redirect(new URL("/dashboard", request.url));
  }
  return Response.redirect(new URL("/login?message=link-failed", request.url));
}
