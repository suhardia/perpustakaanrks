/**
 * Nomor HP Indonesia disimpan dalam format baku 62xxxxxxxxxx
 * (sama dengan fungsi normal_hp di database). Dipakai di browser & server.
 */
export function normalHp(masukan: string | null | undefined): string | null {
  const d = (masukan ?? "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("62")) return d;
  if (d.startsWith("0")) return "62" + d.slice(1);
  if (d.startsWith("8")) return "62" + d;
  return d;
}

/** Nomor HP seluler Indonesia: 62 8xx, total 10–15 digit */
export function hpValid(masukan: string | null | undefined): boolean {
  const n = normalHp(masukan);
  return n !== null && /^628\d{7,12}$/.test(n);
}

/** 6281234567890 → 0812-3456-7890 (untuk tampilan) */
export function tampilHp(n: string | null | undefined): string {
  if (!n) return "-";
  const lokal = n.startsWith("62") ? "0" + n.slice(2) : n;
  return lokal.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}
