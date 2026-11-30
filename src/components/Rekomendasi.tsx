import Link from "next/link";
import Sampul from "@/components/Sampul";
import StatusBuku from "@/components/StatusBuku";
import AksiPinjam from "@/components/AksiPinjam";
import type { BukuStatus, Profil, Rekomendasi } from "@/lib/types";

/** Bagian "Rekomendasi untuk Anda" di halaman Akun Saya */
export default function BagianRekomendasi({
  daftar,
  profil,
  punyaMinat,
  punyaRiwayat,
}: {
  daftar: Rekomendasi[];
  profil: Profil;
  punyaMinat: boolean;
  punyaRiwayat: boolean;
}) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold">Rekomendasi untuk Anda</h2>
        <Link href="/akun/minat" className="text-sm font-semibold text-utama hover:underline">
          {punyaMinat ? "Ubah minat baca" : "Atur minat baca"} →
        </Link>
      </div>

      {!punyaMinat && !punyaRiwayat && (
        <div className="mb-4 rounded-lg border border-aksen/30 bg-aksen-muda px-4 py-3 text-sm text-aksen">
          Rekomendasi di bawah masih berdasarkan buku populer.{" "}
          <Link href="/akun/minat" className="font-semibold underline">Pilih kategori dan buku favorit Anda</Link> agar
          rekomendasinya lebih tepat.
        </div>
      )}

      {daftar.length === 0 ? (
        <p className="kartu p-6 text-center text-sm text-tinta-2">Belum ada rekomendasi. Koleksi akan bertambah segera.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {daftar.map((r) => {
            const sebagaiStatus = { ...r, created_at: "", penerbit: null, tahun_terbit: null, isbn: null, rak: null } as BukuStatus;
            return (
              <li key={r.id} className="kartu flex gap-4 p-4">
                <Link href={`/buku/${r.id}`} className="w-20 shrink-0">
                  <Sampul id={r.id} judul={r.judul} pengarang={r.pengarang} coverUrl={r.cover_url} kecil />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Link href={`/buku/${r.id}`} className="hover:text-utama">
                    <h3 className="line-clamp-2 leading-snug font-semibold">{r.judul}</h3>
                  </Link>
                  <p className="text-xs text-tinta-2">{r.pengarang ?? "-"}</p>
                  <p className="text-xs leading-snug text-utama">✦ {r.alasan}</p>
                  <div className="mt-auto space-y-2 pt-1">
                    <StatusBuku buku={sebagaiStatus} />
                    <AksiPinjam buku={sebagaiStatus} profil={profil} kembali="/akun" />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
