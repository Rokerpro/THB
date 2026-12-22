import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

// Acts as the signed-in user, so RLS applies. Create one per request.
export async function createClient() {
  const cookieStore = await cookies();
  await io(); // Supabase compares token expiry with the clock, which Next.js does not allow in a prefetch.

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot set cookies; src/proxy.ts refreshes the session.
          }
        },
      },
    },
  );
}
