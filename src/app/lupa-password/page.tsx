import Link from "next/link";
import Flash from "@/components/Flash";
import Tombol from "@/components/Tombol";
import { lupaPassword } from "@/app/actions/auth";

export const metadata = { title: "Lupa Password" };

export default async function LupaPassword(props: PageProps<"/lupa-password">) {
  const sp = await props.searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-center text-3xl font-semibold">Lupa Password</h1>
      <p className="mt-2 text-center text-sm text-tinta-2">
        Kami akan mengirim tautan ke email akun Anda untuk membuat password baru.
      </p>
      <div className="kartu mt-6 p-6">
        <Flash pesan={sp.pesan} error={sp.error} />
        <form action={lupaPassword} className="space-y-4">
          <div>
            <label className="label" htmlFor="identitas">Email atau nama pengguna</label>
            <input id="identitas" name="identitas" required autoComplete="username" autoCapitalize="none" className="input" />
            <p className="mt-1 text-xs text-tinta-2">Anggota: email. Pustakawan: email atau nama pengguna.</p>
          </div>
          <Tombol className="btn-utama w-full py-2.5" teksProses="Mengirim…">Kirim Tautan</Tombol>
        </form>
      </div>
      <p className="mt-4 text-center text-sm text-tinta-2">
        Ingat password? <Link href="/masuk" className="font-semibold text-utama hover:underline">Masuk</Link>
      </p>
    </div>
  );
}
