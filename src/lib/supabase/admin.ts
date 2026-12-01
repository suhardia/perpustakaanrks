import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

/**
 * KUNCI RAHASIA hanya dibaca di server (TANPA awalan NEXT_PUBLIC_, jadi tidak pernah sampai ke browser).
 * Supabase versi baru: "Secret key" (sb_secret_…); proyek lama: "service_role key".
 * Dibutuhkan untuk: pustakawan membuat akun anggota/pustakawan baru lewat undangan email.
 */
const SECRET = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const adminSiap = Boolean(SUPABASE_URL && SECRET);

/** Klien dengan hak penuh (melewati RLS). Pakai hanya setelah memastikan pemanggil adalah pustakawan. */
export function createAdminClient() {
  if (!adminSiap) throw new Error("SUPABASE_SECRET_KEY belum diisi di environment variable.");
  return createClient(SUPABASE_URL, SECRET, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Klien biasa (kunci publik) dengan alur "implicit" untuk mengirim email reset/undangan.
 * Tautan di email jadi bisa dibuka di perangkat/browser mana pun (tidak terikat cookie peminta).
 */
export function createEmailClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, flowType: "implicit" },
  });
}
