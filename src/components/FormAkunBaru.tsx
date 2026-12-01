"use client";

import { useState } from "react";
import Tombol from "@/components/Tombol";
import { tambahAkun } from "@/app/actions/admin";

export default function FormAkunBaru() {
  const [peran, setPeran] = useState<"anggota" | "admin">("anggota");
  return (
    <form action={tambahAkun} className="kartu grid gap-4 p-6 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label">Peran</label>
        <div className="flex gap-4 text-sm">
          {(["anggota", "admin"] as const).map((p) => (
            <label key={p} className="flex items-center gap-2">
              <input type="radio" name="role" value={p} checked={peran === p} onChange={() => setPeran(p)} />
              {p === "admin" ? "Pustakawan" : "Anggota"}
            </label>
          ))}
        </div>
      </div>
      <div className="sm:col-span-2">
        <label className="label">Nama lengkap *</label>
        <input name="nama" required className="input" />
      </div>
      <div>
        <label className="label">Email *</label>
        <input name="email" type="email" required className="input" autoComplete="off" />
      </div>
      <div>
        <label className="label">No. HP / WhatsApp *</label>
        <input name="no_hp" type="tel" required className="input" placeholder="0812-3456-7890" />
      </div>
      {peran === "admin" && (
        <div className="sm:col-span-2">
          <label className="label">Nama pengguna untuk login *</label>
          <input name="username" required pattern="[A-Za-z0-9_.]{3,30}" className="input font-mono" placeholder="mis. pustakawan.sore" />
        </div>
      )}
      <div className="sm:col-span-2">
        <label className="label">Alamat</label>
        <textarea name="alamat" rows={2} className="input" />
      </div>
      <p className="text-xs text-tinta-2 sm:col-span-2">Satu email dan satu nomor HP hanya boleh dipakai satu akun.</p>
      <div className="sm:col-span-2">
        <Tombol teksProses="Mendaftarkan & mengirim email…">Daftarkan & Kirim Email</Tombol>
      </div>
    </form>
  );
}
