import Link from "next/link";
import Flash from "@/components/Flash";
import FormAkunBaru from "@/components/FormAkunBaru";
import { adminSiap } from "@/lib/supabase/admin";

export const metadata = { title: "Daftarkan Akun" };

export default async function AkunBaru(props: PageProps<"/admin/anggota/baru">) {
  const sp = await props.searchParams;
  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/admin/anggota" className="text-sm text-tinta-2 hover:text-utama">← Anggota</Link>
      <div>
        <h1 className="text-2xl font-semibold">Daftarkan Akun Baru</h1>
        <p className="mt-1 text-sm text-tinta-2">
          Untuk anggota yang mendaftar di meja layanan, atau pustakawan baru. Sistem mengirim email berisi
          <strong> data login</strong> (email dan nama pengguna) serta <strong>tautan untuk membuat password</strong>. Demi
          keamanan, password tidak dikirim lewat email; pemilik akun membuatnya sendiri.
        </p>
      </div>
      {!adminSiap && (
        <div className="rounded-lg border border-aksen/30 bg-aksen-muda px-4 py-3 text-sm text-aksen">
          Fitur ini belum aktif: isi <code>SUPABASE_SECRET_KEY</code> di Vercel (Settings → Environment Variables), lalu
          Redeploy. Lihat README bagian “Email & akun”.
        </div>
      )}
      <Flash pesan={sp.pesan} error={sp.error} />
      <FormAkunBaru />
    </div>
  );
}
