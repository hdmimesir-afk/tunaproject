import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { publicEnv } from "@/lib/env";

/** Klien Supabase untuk Server Components, Server Actions, dan Route Handlers. Membawa sesi pengguna, jadi RLS berlaku. */
export async function createClient() {
  const env = publicEnv();
  // Supabase ngecek kadaluarsa sesi pakai jam (Date.now) begitu kliennya dibuat. Pas Next nyiapin kerangka halaman
  // duluan (prefetch), jam nggak boleh dibaca, jadi bagian yang butuh sesi ditunda sampai permintaan beneran datang.
  // Tanpa ini prefetch dashboard gagal dan halaman pertama abis login bisa "This page couldn't load" (30 Nov 2026).
  await connection();
  const cookieStore = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Dipanggil dari Server Component yang tidak boleh menulis cookie; proxy.ts yang menyegarkan sesi.
        }
      },
    },
  });
}
