import "server-only";
import { createClient } from "@supabase/supabase-js";

// Bypasses RLS. Use only on the server, for what users are not allowed to do or read themselves.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export async function hasFreeCourse(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().rpc("has_free_course", { p_user_id: userId }).throwOnError();
  return data === true;
}
