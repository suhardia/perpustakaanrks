import "server-only";
import { headers } from "next/headers";

/**
 * Alamat publik website untuk tautan di email (konfirmasi, undangan, lupa password).
 * Isi SITE_URL di Vercel dengan domain produksi, mis. https://pinjambuku-di-tbm-rks.vercel.app,
 * agar tautan tidak memakai alamat deployment Vercel yang terkunci (…-projects.vercel.app).
 * Hanya dibaca di server, jadi tidak perlu awalan NEXT_PUBLIC_.
 */
export async function alamatSitus(): Promise<string> {
  const tetap = (process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (/^https?:\/\//.test(tetap)) return tetap;
  // Cadangan: domain produksi yang diberikan Vercel otomatis
  const produksi = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (produksi) return `https://${produksi}`;
  const h = await headers();
  return h.get("origin") ?? `https://${h.get("host")}`;
}
