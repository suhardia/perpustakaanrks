"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Tombol from "@/components/Tombol";
import { aturPasswordBaru } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/browser";

/**
 * Tautan undangan / reset dari email bisa membawa sesi di bagian "#access_token=…" URL.
 * Bagian itu tidak pernah dikirim ke server, jadi diterima di browser lalu disimpan sebagai cookie sesi.
 */
export default function FormAturPassword({ sudahMasuk, email }: { sudahMasuk: boolean; email: string | null }) {
  const router = useRouter();
  const [status, setStatus] = useState<"siap" | "memproses" | "gagal">(sudahMasuk ? "siap" : "memproses");
  const [pesan, setPesan] = useState<string | null>(null);

  useEffect(() => {
    if (sudahMasuk) return;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    const kodeGalat = hash.get("error_code");
    const galat =
      kodeGalat === "otp_expired"
        ? "Tautan sudah kedaluwarsa atau sudah pernah dipakai."
        : hash.get("error")
          ? "Tautan tidak valid."
          : null;

    if (accessToken && refreshToken) {
      createClient()
        .auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ error }) => {
          window.history.replaceState(null, "", window.location.pathname);
          if (error) {
            setPesan("Tautan sudah kedaluwarsa atau tidak valid.");
            setStatus("gagal");
          } else router.refresh(); // halaman dimuat ulang dalam keadaan sudah masuk
        });
    } else {
      // Ditunda sedikit agar tidak mengubah state langsung di dalam effect
      const t = setTimeout(() => {
        setPesan(galat ?? "Buka halaman ini dari tautan di email Anda.");
        setStatus("gagal");
      }, 0);
      return () => clearTimeout(t);
    }
  }, [sudahMasuk, router]);

  if (status === "memproses") {
    return <p className="text-center text-sm text-tinta-2">Memeriksa tautan…</p>;
  }
  if (status === "gagal") {
    return (
      <div className="space-y-3 text-center text-sm">
        <p className="text-bahaya">{pesan}</p>
        <Link href="/lupa-password" className="btn-utama">Minta tautan baru</Link>
      </div>
    );
  }

  return (
    <form action={aturPasswordBaru} className="space-y-4">
      {email && (
        <p className="rounded-lg bg-kertas-2 px-3 py-2 text-sm">
          Akun: <strong>{email}</strong>
        </p>
      )}
      <div>
        <label className="label" htmlFor="password">Password baru</label>
        <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="ulangi">Ulangi password baru</label>
        <input id="ulangi" name="ulangi" type="password" minLength={8} required autoComplete="new-password" className="input" />
      </div>
      <p className="text-xs text-tinta-2">Minimal 8 karakter. Gunakan kombinasi huruf dan angka.</p>
      <Tombol className="btn-utama w-full py-2.5" teksProses="Menyimpan…">Simpan Password</Tombol>
    </form>
  );
}
