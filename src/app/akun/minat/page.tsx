import Link from "next/link";
import { redirect } from "next/navigation";
import Flash from "@/components/Flash";
import PilihMinat from "@/components/PilihMinat";
import { createClient } from "@/lib/supabase/server";
import { wajibMasuk } from "@/lib/auth";
import type { BukuPilihan, Kategori } from "@/lib/types";

export const metadata = { title: "Minat Baca" };

export default async function HalamanMinat(props: PageProps<"/akun/minat">) {
  const sp = await props.searchParams;
  const profil = await wajibMasuk();
  if (profil.role === "admin") redirect("/admin");

  const supabase = await createClient();
  const [{ data: kategori }, { data: buku }, { data: mk }, { data: mb }] = await Promise.all([
    supabase.from("kategori").select("id, nama").order("nama"),
    supabase
      .from("buku_status")
      .select("id, judul, pengarang, cover_url, kategori_id, kategori_nama")
      .or("jumlah.gt.0,dipinjam.gt.0")
      .order("judul")
      .limit(2000),
    supabase.from("minat_kategori").select("kategori_id").eq("anggota_id", profil.id),
    supabase.from("minat_buku").select("buku_id").eq("anggota_id", profil.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/akun" className="text-sm text-tinta-2 hover:text-utama">← Akun Saya</Link>
      <h1 className="mt-3 text-3xl font-semibold">Minat Baca Anda</h1>
      <p className="mt-1 max-w-2xl text-tinta-2">
        Pilih kategori dan buku yang Anda sukai. Kami memakainya untuk menampilkan <strong>rekomendasi buku</strong> di
        halaman Akun Saya. Anda bisa mengubahnya kapan saja.
      </p>
      <div className="mt-6">
        <Flash pesan={sp.pesan} error={sp.error} />
        <PilihMinat
          kategori={(kategori ?? []) as Kategori[]}
          buku={(buku ?? []) as BukuPilihan[]}
          awalKategori={((mk ?? []) as { kategori_id: number }[]).map((r) => r.kategori_id)}
          awalBuku={((mb ?? []) as { buku_id: number }[]).map((r) => r.buku_id)}
        />
      </div>
    </div>
  );
}
