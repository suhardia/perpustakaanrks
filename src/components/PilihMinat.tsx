"use client";

import { useMemo, useState } from "react";
import Sampul from "@/components/Sampul";
import Tombol from "@/components/Tombol";
import { simpanMinat } from "@/app/actions/anggota";
import type { BukuPilihan, Kategori } from "@/lib/types";

const MAKS_BUKU = 20;

/** Pilih kategori favorit dan buku yang disukai, sebagai dasar rekomendasi. */
export default function PilihMinat({
  kategori,
  buku,
  awalKategori,
  awalBuku,
}: {
  kategori: Kategori[];
  buku: BukuPilihan[];
  awalKategori: number[];
  awalBuku: number[];
}) {
  const [katDipilih, setKatDipilih] = useState<Set<number>>(new Set(awalKategori));
  const [bukuDipilih, setBukuDipilih] = useState<Set<number>>(new Set(awalBuku));
  const [cari, setCari] = useState("");
  const [saringKat, setSaringKat] = useState<number | null>(null);

  const tampil = useMemo(() => {
    const kata = cari.trim().toLowerCase();
    const hasil = buku.filter(
      (b) =>
        (!saringKat || b.kategori_id === saringKat) &&
        (!kata || b.judul.toLowerCase().includes(kata) || (b.pengarang ?? "").toLowerCase().includes(kata)),
    );
    // Buku yang sudah dipilih tampil paling depan
    return hasil.sort((a, b) => Number(bukuDipilih.has(b.id)) - Number(bukuDipilih.has(a.id))).slice(0, 60);
  }, [buku, cari, saringKat, bukuDipilih]);

  function toggle<T>(set: Set<T>, nilai: T, ubah: (s: Set<T>) => void, maks?: number) {
    const s = new Set(set);
    if (s.has(nilai)) s.delete(nilai);
    else if (!maks || s.size < maks) s.add(nilai);
    ubah(s);
  }

  return (
    <form action={simpanMinat} className="space-y-8">
      {[...katDipilih].map((k) => <input key={`k${k}`} type="hidden" name="kategori" value={k} />)}
      {[...bukuDipilih].map((b) => <input key={`b${b}`} type="hidden" name="buku" value={b} />)}

      {/* ---------- Kategori ---------- */}
      <section className="kartu p-6">
        <h2 className="text-lg font-semibold">1. Kategori yang Anda sukai</h2>
        <p className="mb-4 text-sm text-tinta-2">Pilih satu atau lebih.</p>
        <div className="flex flex-wrap gap-2">
          {kategori.map((k) => {
            const aktif = katDipilih.has(k.id);
            return (
              <button
                key={k.id}
                type="button"
                aria-pressed={aktif}
                onClick={() => toggle(katDipilih, k.id, setKatDipilih)}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                  aktif ? "border-utama bg-utama text-white" : "border-garis bg-white hover:border-utama"
                }`}
              >
                {aktif ? "✓ " : ""}{k.nama}
              </button>
            );
          })}
          {kategori.length === 0 && <p className="text-sm text-tinta-2">Belum ada kategori.</p>}
        </div>
      </section>

      {/* ---------- Buku ---------- */}
      <section className="kartu p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">2. Buku yang pernah Anda baca atau sukai</h2>
            <p className="text-sm text-tinta-2">
              Pilih sampai {MAKS_BUKU} buku. Terpilih: <strong>{bukuDipilih.size}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari judul atau pengarang…" className="input w-64" />
            <select value={saringKat ?? ""} onChange={(e) => setSaringKat(Number(e.target.value) || null)} className="input w-48">
              <option value="">Semua kategori</option>
              {kategori.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">
          {tampil.map((b) => {
            const aktif = bukuDipilih.has(b.id);
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={aktif}
                onClick={() => toggle(bukuDipilih, b.id, setBukuDipilih, MAKS_BUKU)}
                className={`group relative rounded-lg p-1.5 text-left transition ${aktif ? "bg-utama-muda ring-2 ring-utama" : "hover:bg-kertas-2"}`}
              >
                <Sampul id={b.id} judul={b.judul} pengarang={b.pengarang} coverUrl={b.cover_url} />
                {aktif && (
                  <span className="absolute top-3 right-3 grid h-7 w-7 place-items-center rounded-full bg-utama text-sm font-bold text-white shadow">
                    ✓
                  </span>
                )}
                <p className="mt-1.5 line-clamp-2 text-xs font-semibold">{b.judul}</p>
                <p className="line-clamp-1 text-[0.7rem] text-tinta-2">{b.pengarang}</p>
              </button>
            );
          })}
        </div>
        {tampil.length === 0 && <p className="py-6 text-center text-sm text-tinta-2">Tidak ada buku yang cocok.</p>}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-tinta-2">
          Rekomendasi juga akan menyesuaikan otomatis dengan riwayat peminjaman Anda.
        </p>
        <Tombol className="btn-utama px-6 py-2.5" teksProses="Menyimpan…">Simpan Minat Baca</Tombol>
      </div>
    </form>
  );
}
