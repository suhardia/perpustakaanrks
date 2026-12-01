# Templat Email (Bahasa Indonesia)

Tempel di **Supabase → Authentication → Emails (Templates)**. Ganti teks "Perpustakaan Digital" dengan nama TBM Anda.

> Supabase hanya mengizinkan templat diubah bila **Custom SMTP sudah aktif** (lihat README, bagian "Email & akun").
> Pastikan juga **Authentication → URL Configuration → Site URL** berisi alamat website Anda,
> misalnya `https://pinjambuku-di-tbm-rks.vercel.app`, karena `{{ .SiteURL }}` di bawah diambil dari situ.

Tautan di templat ini memakai `token_hash`, jadi bisa dibuka di HP atau browser mana pun, termasuk yang berbeda dari
tempat pendaftaran.

---

## 1. Confirm signup (anggota mendaftar sendiri)

**Subject:** `Selamat datang di Perpustakaan Digital — konfirmasi email Anda`

```html
<h2>Halo, {{ .Data.nama }}!</h2>
<p>Terima kasih telah mendaftar sebagai anggota <b>Perpustakaan Digital</b>.</p>
<p><b>Data login Anda</b></p>
<ul>
  <li>Email login: <b>{{ .Email }}</b></li>
  <li>No. HP: {{ .Data.no_hp }}</li>
  <li>Password: yang Anda buat saat mendaftar (tidak kami kirim demi keamanan)</li>
</ul>
<p>Klik tombol di bawah untuk mengaktifkan akun:</p>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&lanjut=/akun/minat"
      style="background:#1d5c63;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Aktifkan Akun</a></p>
<p>Lupa password nanti? Buka {{ .SiteURL }}/lupa-password</p>
<p>Jika Anda tidak merasa mendaftar, abaikan email ini.</p>
```

## 2. Invite user (akun dibuat pustakawan)

**Subject:** `Akun Perpustakaan Digital Anda sudah dibuat`

```html
<h2>Halo, {{ .Data.nama }}!</h2>
<p>Pustakawan telah membuatkan akun untuk Anda di <b>Perpustakaan Digital</b>.</p>
<p><b>Data login Anda</b></p>
<ul>
  <li>Email login: <b>{{ .Email }}</b></li>
  {{ if .Data.username }}<li>Nama pengguna (pustakawan): <b>{{ .Data.username }}</b></li>{{ end }}
  <li>No. HP: {{ .Data.no_hp }}</li>
</ul>
<p>Langkah terakhir: <b>buat password Anda sendiri</b> melalui tombol berikut.</p>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=invite&lanjut=/atur-password"
      style="background:#1d5c63;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Buat Password</a></p>
<p>Tautan ini hanya bisa dipakai sekali dan berlaku terbatas. Jika kedaluwarsa, minta tautan baru di
{{ .SiteURL }}/lupa-password atau hubungi pustakawan.</p>
```

## 3. Reset password (lupa password)

**Subject:** `Buat password baru — Perpustakaan Digital`

```html
<h2>Permintaan password baru</h2>
<p>Kami menerima permintaan untuk membuat password baru bagi akun:</p>
<ul>
  <li>Email login: <b>{{ .Email }}</b></li>
  {{ if .Data.username }}<li>Nama pengguna: <b>{{ .Data.username }}</b></li>{{ end }}
</ul>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&lanjut=/atur-password"
      style="background:#1d5c63;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Buat Password Baru</a></p>
<p>Jika Anda tidak meminta ini, abaikan email ini. Password lama Anda tetap berlaku.</p>
```

---

### Catatan
- `{{ .Data.… }}` berasal dari data yang diisi saat mendaftar / dibuat pustakawan. Akun lama mungkin tidak
  memilikinya; bagian itu akan tampil kosong.
- **Password tidak pernah dikirim lewat email.** Supabase hanya menyimpan password dalam bentuk acak (hash), sehingga
  password asli memang tidak bisa dikirim. Pemilik akun selalu membuat password sendiri lewat tautan.
