"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { gagal, sukses } from "@/lib/aksi";
import { createEmailClient } from "@/lib/supabase/admin";
import { hpValid, normalHp } from "@/lib/hp";

function lanjutAman(v: FormDataEntryValue | null): string {
  const p = String(v ?? "");
  return p.startsWith("/") && !p.startsWith("//") ? p : "/";
}

export async function masuk(form: FormData) {
  // Anggota masuk dengan email; pustakawan boleh memakai nama pengguna
  const identitas = String(form.get("identitas") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const lanjut = lanjutAman(form.get("lanjut"));
  const balik = `/masuk?lanjut=${encodeURIComponent(lanjut)}`;

  if (!identitas || !password) gagal(balik, "Email/nama pengguna dan password wajib diisi.");

  const supabase = await createClient();
  let email = identitas;
  const pakaiUsername = !identitas.includes("@");
  if (pakaiUsername) {
    const { data, error: rpcError } = await supabase.rpc("email_untuk_login", { p_username: identitas });
    if (rpcError) {
      console.error("email_untuk_login gagal:", rpcError);
      const kode = rpcError.code ?? "";
      const sebab =
        kode === "PGRST202"
          ? "API Supabase belum mengenali fungsi email_untuk_login (cache skema belum dimuat ulang, atau fungsi belum dibuat di proyek Supabase yang dipakai website)."
          : kode === "42501"
            ? "Fungsi email_untuk_login ada, tetapi belum diberi izin eksekusi untuk pengunjung (anon)."
            : kode === "42883"
              ? "Fungsi email_untuk_login belum dibuat di database."
              : "Gagal memanggil fungsi email_untuk_login.";
      gagal(
        balik,
        `${sebab} Jalankan supabase/perbaiki-fungsi-login.sql di Supabase SQL Editor. [${kode || "tanpa kode"}: ${rpcError.message}]`,
      );
    }
    if (!data) {
      gagal(
        balik,
        `Nama pengguna "${identitas}" tidak terdaftar sebagai pustakawan. Periksa kolom username & role di tabel profiles, atau masuk dengan email.`,
      );
    }
    email = data as string;
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    gagal(
      balik,
      error.message.includes("Email not confirmed")
        ? "Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk email Anda."
        : pakaiUsername
          ? "Password salah untuk nama pengguna ini."
          : "Email atau password salah.",
    );
  }

  revalidatePath("/", "layout");
  redirect(lanjut);
}

/** Alamat situs (untuk tautan di email) */
async function asalSitus(): Promise<string> {
  const h = await headers();
  return h.get("origin") ?? `https://${h.get("host")}`;
}

export async function daftar(form: FormData) {
  const nama = String(form.get("nama") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const noHpMasukan = String(form.get("no_hp") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const ulangi = String(form.get("ulangi") ?? "");

  if (!nama || !email || !password || !noHpMasukan) gagal("/daftar", "Nama, email, No. HP, dan password wajib diisi.");
  if (!hpValid(noHpMasukan)) gagal("/daftar", "Nomor HP tidak valid. Gunakan nomor seluler, contoh 0812-3456-7890.");
  if (password.length < 6) gagal("/daftar", "Password minimal 6 karakter.");
  if (password !== ulangi) gagal("/daftar", "Konfirmasi password tidak sama.");
  const noHp = normalHp(noHpMasukan)!;

  const supabase = await createClient();

  // 1 nomor HP hanya untuk 1 akun
  const { data: hpDipakai } = await supabase.rpc("no_hp_terpakai", { p_no_hp: noHp });
  if (hpDipakai) gagal("/daftar", "Nomor HP ini sudah terdaftar pada akun lain. Gunakan nomor lain atau masuk dengan akun Anda.");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { nama, no_hp: noHp },
      emailRedirectTo: `${await asalSitus()}/auth/callback?lanjut=/akun/minat`,
    },
  });
  if (error) {
    const m = error.message.toLowerCase();
    gagal(
      "/daftar",
      m.includes("already registered")
        ? "Email sudah terdaftar. Silakan masuk, atau gunakan Lupa password."
        : m.includes("database error")
          ? "Email atau nomor HP sudah terdaftar pada akun lain."
          : m.includes("rate limit")
            ? "Terlalu banyak permintaan email. Coba lagi beberapa saat lagi."
            : error.message,
    );
  }

  // 1 email hanya untuk 1 akun (saat konfirmasi email aktif, Supabase tidak memberi error untuk email lama)
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    gagal("/daftar", "Email sudah terdaftar. Silakan masuk, atau gunakan Lupa password.");
  }

  // Jika konfirmasi email dimatikan di Supabase, user langsung masuk
  if (data.session) {
    revalidatePath("/", "layout");
    sukses("/akun/minat", `Selamat datang, ${nama}! Pilih minat baca Anda agar kami bisa merekomendasikan buku.`);
  }
  sukses("/masuk", `Pendaftaran berhasil. Kami mengirim email ke ${email} berisi data login dan tautan konfirmasi.`);
}

/** Lupa password: kirim tautan untuk membuat password baru (email atau nama pengguna pustakawan). */
export async function lupaPassword(form: FormData) {
  const identitas = String(form.get("identitas") ?? "").trim();
  if (!identitas) gagal("/lupa-password", "Isi email atau nama pengguna Anda.");

  let email: string | null = identitas.includes("@") ? identitas.toLowerCase() : null;
  if (!email) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("email_untuk_login", { p_username: identitas });
    email = (data as string | null) ?? null;
  }

  // Pesan sama untuk akun yang ada maupun tidak, agar data akun tidak bisa ditebak orang lain
  const pesanUmum =
    "Jika akun tersebut terdaftar, tautan untuk membuat password baru sudah dikirim ke emailnya. Periksa juga folder Spam. Tautan berlaku terbatas.";
  if (!email) sukses("/lupa-password", pesanUmum);

  const { error } = await createEmailClient().auth.resetPasswordForEmail(email, {
    redirectTo: `${await asalSitus()}/atur-password`,
  });
  if (error) {
    console.error("resetPasswordForEmail:", error);
    const m = error.message.toLowerCase();
    if (m.includes("rate limit") || error.status === 429) {
      gagal("/lupa-password", "Terlalu banyak permintaan. Tunggu sekitar satu menit, lalu coba lagi.");
    }
    if (m.includes("not authorized") || m.includes("smtp") || m.includes("sending")) {
      gagal("/lupa-password", "Email tidak dapat dikirim. Hubungi pustakawan (pengaturan email server belum aktif).");
    }
  }
  sukses("/lupa-password", pesanUmum);
}

/** Menyimpan password baru setelah membuka tautan dari email (sesi sudah aktif). */
export async function aturPasswordBaru(form: FormData) {
  const password = String(form.get("password") ?? "");
  const ulangi = String(form.get("ulangi") ?? "");
  if (password.length < 8) gagal("/atur-password", "Password minimal 8 karakter.");
  if (password !== ulangi) gagal("/atur-password", "Konfirmasi password tidak sama.");

  const supabase = await createClient();
  const { data: klaim } = await supabase.auth.getClaims();
  if (!klaim?.claims?.sub) {
    gagal("/lupa-password", "Tautan sudah kedaluwarsa atau tidak valid. Minta tautan baru.");
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    gagal(
      "/atur-password",
      error.message.toLowerCase().includes("different")
        ? "Password baru harus berbeda dari password lama."
        : error.message,
    );
  }

  const { data: profil } = await supabase.from("profiles").select("role").eq("id", klaim!.claims.sub).maybeSingle();
  revalidatePath("/", "layout");
  sukses(profil?.role === "admin" ? "/admin" : "/akun", "Password berhasil dibuat. Gunakan password ini untuk masuk berikutnya.");
}

export async function keluar() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
