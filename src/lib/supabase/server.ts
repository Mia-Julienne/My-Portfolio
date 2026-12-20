import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function getSupabaseCredentials(
  keyName:
    | "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
    | "SUPABASE_SECRET_KEY",
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env[keyName]?.trim();

  if (!url || !key) return null;

  try {
    const parsedUrl = new URL(url);
    const isLocalHttp =
      parsedUrl.protocol === "http:" &&
      (parsedUrl.hostname === "localhost" ||
        parsedUrl.hostname === "127.0.0.1" ||
        parsedUrl.hostname === "[::1]");

    if (
      (parsedUrl.protocol !== "https:" && !isLocalHttp) ||
      parsedUrl.username ||
      parsedUrl.password ||
      parsedUrl.pathname !== "/" ||
      parsedUrl.search ||
      parsedUrl.hash
    ) {
      return null;
    }
  } catch {
    return null;
  }

  return { url, key };
}

function createServerClient(
  keyName:
    | "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
    | "SUPABASE_SECRET_KEY",
) {
  const credentials = getSupabaseCredentials(keyName);
  if (!credentials) return null;

  return createClient(credentials.url, credentials.key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

export function createSupabasePublicClient(): SupabaseClient | null {
  return createServerClient("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
}

export function createSupabaseServiceClient(): SupabaseClient | null {
  return createServerClient("SUPABASE_SECRET_KEY");
}
