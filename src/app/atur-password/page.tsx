import Flash from "@/components/Flash";
import FormAturPassword from "@/components/FormAturPassword";
import { getProfil } from "@/lib/auth";

export const metadata = { title: "Buat Password" };

export default async function AturPassword(props: PageProps<"/atur-password">) {
  const sp = await props.searchParams;
  const profil = await getProfil();

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-center text-3xl font-semibold">Buat Password</h1>
      <p className="mt-2 text-center text-sm text-tinta-2">
        {profil ? `Halo, ${profil.nama}. ` : ""}Buat password untuk masuk ke aplikasi.
      </p>
      <div className="kartu mt-6 p-6">
        <Flash pesan={sp.pesan} error={sp.error} />
        <FormAturPassword sudahMasuk={Boolean(profil)} email={profil?.username ? `${profil.email} (nama pengguna: ${profil.username})` : profil?.email ?? null} />
      </div>
    </div>
  );
}
