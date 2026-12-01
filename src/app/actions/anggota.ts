"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { gagal, pathKembali, pesanError, sukses } from "@/lib/aksi";
import { tanggal } from "@/lib/format";
import { getProfil } from "@/lib/auth";
import { hpValid, normalHp } from "@/lib/hp";

/** Anggota mengajukan antrian peminjaman sebuah buku. */
export async function ajukanAntrian(form: FormData) {
  const kembali = pathKembali(form);
  const profil = await getProfil();
  if (!profil) gagal(`/masuk?lanjut=${encodeURIComponent(kembali)}`, "Silakan masuk untuk mengajukan peminjaman.");

  const bukuId = Number(form.get("buku_id"));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ajukan_antrian", { p_buku_id: bukuId });
  if (error) gagal(kembali, pesanError(error));

  revalidatePath("/", "layout");
  if (data?.status === "siap_diambil") {
    sukses(kembali, `Buku sudah disiapkan untuk Anda! Ambil di meja pustakawan paling lambat ${tanggal(data.batas_ambil)}.`);
  }
  sukses(kembali, "Anda masuk antrian. Kami akan menyisihkan buku saat giliran Anda tiba — pantau di halaman Akun Saya.");
}

export async function batalkanAntrian(form: FormData) {
  const kembali = pathKembali(form, "/akun");
  const supabase = await createClient();
  const { error } = await supabase.rpc("batalkan_antrian", { p_antrian_id: Number(form.get("antrian_id")) });
  if (error) gagal(kembali, pesanError(error));
  revalidatePath("/", "layout");
  sukses(kembali, "Antrian dibatalkan.");
}

export async function perpanjang(form: FormData) {
  const kembali = pathKembali(form, "/akun");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("perpanjang_peminjaman", {
    p_peminjaman_id: Number(form.get("peminjaman_id")),
  });
  if (error) gagal(kembali, pesanError(error));
  revalidatePath("/", "layout");
  sukses(kembali, `Masa pinjam diperpanjang sampai ${tanggal(data?.tgl_jatuh_tempo)}.`);
}

export async function ubahProfil(form: FormData) {
  const profil = await getProfil();
  if (!profil) gagal("/masuk", "Silakan masuk.");

  const nama = String(form.get("nama") ?? "").trim();
  if (!nama) gagal("/akun", "Nama wajib diisi.");

  const hpMasukan = String(form.get("no_hp") ?? "").trim();
  if (!hpValid(hpMasukan)) gagal("/akun", "Nomor HP wajib diisi dengan nomor seluler yang valid, contoh 0812-3456-7890.");
  const noHp = normalHp(hpMasukan)!;

  const supabase = await createClient();
  const { data: dipakai } = await supabase.rpc("no_hp_terpakai", { p_no_hp: noHp, p_kecuali: profil.id });
  if (dipakai) gagal("/akun", "Nomor HP ini sudah dipakai akun lain. Satu nomor HP hanya untuk satu akun.");

  const { error } = await supabase
    .from("profiles")
    .update({ nama, no_hp: noHp, alamat: String(form.get("alamat") ?? "").trim() || null })
    .eq("id", profil.id);
  if (error) gagal("/akun", pesanError(error));

  revalidatePath("/", "layout");
  sukses("/akun", "Profil disimpan.");
}

/** Menyimpan minat baca (kategori & buku favorit) untuk rekomendasi. */
export async function simpanMinat(form: FormData) {
  const profil = await getProfil();
  if (!profil) gagal("/masuk", "Silakan masuk.");
  if (profil.role !== "anggota") gagal("/", "Minat baca hanya untuk akun anggota.");

  const angka = (k: string) =>
    [...new Set(form.getAll(k).map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))];
  const kategori = angka("kategori").slice(0, 30);
  const buku = angka("buku").slice(0, 30);

  const supabase = await createClient();
  const hapus = await Promise.all([
    supabase.from("minat_kategori").delete().eq("anggota_id", profil.id),
    supabase.from("minat_buku").delete().eq("anggota_id", profil.id),
  ]);
  const errHapus = hapus.find((h) => h.error)?.error;
  if (errHapus) gagal("/akun/minat", pesanError(errHapus));

  if (kategori.length) {
    const { error } = await supabase.from("minat_kategori").insert(kategori.map((k) => ({ anggota_id: profil.id, kategori_id: k })));
    if (error) gagal("/akun/minat", pesanError(error));
  }
  if (buku.length) {
    const { error } = await supabase.from("minat_buku").insert(buku.map((b) => ({ anggota_id: profil.id, buku_id: b })));
    if (error) gagal("/akun/minat", pesanError(error));
  }

  revalidatePath("/", "layout");
  sukses("/akun", "Minat baca disimpan. Rekomendasi buku sudah disesuaikan untuk Anda.");
}
