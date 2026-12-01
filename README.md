# 📚 Perpustakaan Digital: Katalog, Sirkulasi & Antrian Peminjaman

Aplikasi web perpustakaan berbasis **Next.js 16** + **Supabase** (database, login, penyimpanan cover),
disimpan di **GitHub** dan di-deploy ke **Vercel**.

## Fitur

**Halaman depan (publik)**
- Koleksi buku dengan **cover, sinopsis, kategori**, pencarian, dan filter.
- **Status peminjaman** tiap buku: tersedia X dari Y, atau sedang dipinjam beserta perkiraan tanggal kembali dan jumlah orang yang mengantre.

- **Quote acak** di halaman depan, diambil dari [Quotes Indonesia](https://quotes.liupurnomo.com) (bahasa Indonesia)
  atau [Recite](https://recite-flax.vercel.app) (kutipan buku, bahasa Inggris). Jika satu API gagal, otomatis memakai
  yang lain; jika keduanya gagal, kartu quote disembunyikan.

**Anggota**
- Daftar dan masuk sendiri; nomor anggota (mis. `AGT00012`) dibuat otomatis.
- **Ajukan pinjam**: jika buku tersedia, eksemplar langsung disisihkan untuk diambil di meja pustakawan.
- **Masuk antrian**: jika buku sedang dipinjam semua. Saat buku dikembalikan, antrian terdepan otomatis
  menjadi **“siap diambil”**. Jika tidak diambil dalam batas waktu (bawaan 2 hari), giliran pindah ke antrian berikutnya.
- **Rekomendasi buku pribadi** di halaman Akun Saya, berdasarkan minat yang dipilih saat mendaftar (kategori & buku
  favorit), riwayat peminjaman, dan buku yang dipinjam anggota lain dengan selera serupa. Setiap rekomendasi
  disertai alasannya.
- Halaman **Akun Saya**: kartu anggota digital, buku siap diambil, pinjaman aktif + denda berjalan, posisi antrian,
  perpanjangan, dan riwayat.

**Admin/Pustakawan**
- Masuk dengan **nama pengguna + password** (bisa diatur di menu *Akun Saya*).
- Dashboard: statistik, buku siap diambil, dan daftar keterlambatan.
- **Sirkulasi**: catat peminjaman di meja layanan, pengembalian (denda dihitung otomatis), dan perpanjangan.
- **Antrian**: serahkan buku ke anggota yang mendapat giliran, atau batalkan antrian.
- **Impor Katalog** dari API [Buku Indonesia](https://github.com/khrlanamm/buku-indonesia) (±3.000 judul, data CC0):
  cari, centang buku yang dimiliki, isi **jumlah eksemplar**, lalu impor. Judul, pengarang, penerbit, tahun, ISBN,
  kategori, halaman, dan cover (Open Library) terisi otomatis. API ini tidak menyediakan sinopsis, jadi isi manual.
- **Impor Goodreads**: upload file ekspor Goodreads (`goodreads_library_export.csv`), pilih rak dan buku, isi jumlah
  eksemplar, lalu impor. Hanya data buku yang diambil; buku yang sudah ada dilewati sehingga aman diimpor ulang.
- Kelola **buku**. Cover cukup berupa **link Google Drive** (atau URL gambar lain); yang tersimpan di database hanya
  teks link, tanpa upload file. Ada pratinjau langsung di form. **kategori**, dan **anggota** (termasuk menjadikan seseorang pustakawan).
- **Laporan** per periode, buku terpopuler, dan ekspor CSV untuk Excel.
- **Pengaturan**: lama pinjam, denda, batas pinjam/antrian, batas waktu pengambilan, dan zona waktu.

Semua aturan sirkulasi dijalankan **di database** (fungsi PostgreSQL + Row Level Security), sehingga aman
walaupun ada yang mencoba memanggil API secara langsung.

---

## Arsitektur

```
Browser ──► Vercel (Next.js: halaman + Server Actions) ──► Supabase
                                                            ├─ Auth       (login anggota & pustakawan)
                                                            ├─ PostgreSQL (tabel, view, fungsi antrian, RLS)
Cover buku ─► link Google Drive (dibagikan "Siapa saja yang memiliki link"), hanya teks link yang disimpan
GitHub ── push ──► Vercel otomatis build & deploy ulang
```

| Folder | Isi |
|---|---|
| `supabase/schema.sql` | Seluruh skema database: tabel, view, fungsi, RLS, dan bucket storage |
| `supabase/seed.sql` | Contoh kategori & 8 buku |
| `supabase/migrasi-04-akun-katalog.sql` | 1 HP per akun, katalog acak, stok 0 disembunyikan (untuk database lama) |
| `supabase/templat-email.md` | Templat email Indonesia: konfirmasi daftar, undangan, lupa password |
| `supabase/migrasi-03-rekomendasi.sql` | Tabel minat baca & fungsi rekomendasi (untuk database lama) |
| `supabase/migrasi-02-impor-buku.sql` | Kolom tambahan untuk fitur Impor Katalog (untuk database lama) |
| `src/lib/goodreads.ts` | Pembaca file ekspor Goodreads & validasi ISBN |
| `src/lib/bukuIndonesia.ts` | Klien API Buku Indonesia & pemetaan ke tabel buku |
| `src/app/api/quote/route.ts` | Proksi quote acak (Quotes Indonesia / Recite) |
| `supabase/perbaiki-fungsi-login.sql` | Memperbaiki fungsi login nama pengguna (izin & cache API) |
| `supabase/perbaiki-akun-admin.sql` | Diagnosis & perbaikan akun pustakawan yang tidak bisa masuk |
| `supabase/migrasi-01-username-admin.sql` | Tambahan login pustakawan dengan nama pengguna (untuk database lama) |
| `src/app/` | Halaman: beranda, detail buku, masuk/daftar, akun, admin |
| `src/app/actions/` | Server Actions (pinjam, antre, kembalikan, simpan buku, …) |
| `src/lib/` | Klien Supabase, tipe data, helper format |
| `src/proxy.ts` | Menjaga sesi login & melindungi `/akun` dan `/admin` |

---

## Langkah 1: Siapkan Supabase

1. Buat akun di **https://supabase.com**, lalu klik **New project**. Pilih region **Southeast Asia (Singapore)** dan simpan password database.
2. Buka **SQL Editor → New query**, tempel seluruh isi **`supabase/schema.sql`**, lalu klik **Run**.
3. (Opsional) Buat query baru, tempel isi **`supabase/seed.sql`**, lalu **Run** untuk mengisi buku contoh.
4. Buka **Project Settings → API** (atau tombol **Connect** di atas). Catat:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (atau *anon public key* di proyek lama) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
     (atau `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
5. **Authentication → Sign In / Providers → Email**:
   - Untuk tahap uji coba, Anda boleh mematikan **Confirm email** supaya anggota bisa langsung masuk setelah daftar.
   - Untuk produksi, biarkan menyala (anggota harus mengklik tautan konfirmasi di email).

> **Secret key** (atau *service_role*) hanya boleh diisi sebagai `SUPABASE_SECRET_KEY` (tanpa awalan
> `NEXT_PUBLIC_`). Kunci ini hanya dibaca di server, dipakai untuk fitur pustakawan mendaftarkan akun baru. Jangan
> pernah membagikannya atau menaruhnya di kode.

## Langkah 2: Jalankan di komputer (opsional, untuk uji)

Butuh **Node.js 20.9+**.

```bash
npm install
cp .env.example .env.local     # lalu isi URL dan key dari Langkah 1
npm run dev
```

Buka http://localhost:3000.

## Langkah 3: Upload ke GitHub

1. Buat repository baru di **https://github.com/new** (mis. `perpustakaan-web`). Boleh *Private*, tanpa README.
2. Di folder project:
   ```bash
   git remote add origin https://github.com/USERNAME/perpustakaan-web.git
   git branch -M main
   git push -u origin main
   ```
   (Commit pertama sudah disiapkan di paket ini. File `.env.local` tidak ikut ter-upload karena ada di `.gitignore`.)

## Langkah 4: Deploy ke Vercel

1. Masuk ke **https://vercel.com** dengan akun GitHub → **Add New… → Project**.
2. Pilih repository `perpustakaan-web` → **Import**. Framework otomatis terdeteksi sebagai *Next.js*.
3. Buka **Environment Variables** dan tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (atau `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `SUPABASE_SECRET_KEY` (opsional, untuk fitur "Daftarkan Akun" oleh pustakawan)
   - `SITE_URL` = domain produksi (tanpa awalan `NEXT_PUBLIC_`), mis. `https://pinjambuku-di-tbm-rks.vercel.app` (untuk tautan di email)
4. Klik **Deploy**. Setelah selesai, Anda mendapat alamat seperti `https://perpustakaan-web.vercel.app`.
5. Kembali ke Supabase → **Authentication → URL Configuration**:
   - **Site URL**: `https://perpustakaan-web.vercel.app`
   - **Redirect URLs**: tambahkan `https://perpustakaan-web.vercel.app/auth/callback` dan `http://localhost:3000/auth/callback`

Setiap `git push` ke branch `main` akan otomatis di-deploy ulang oleh Vercel.

## Langkah 5: Buat akun Pustakawan (login dengan nama pengguna + password)

Pustakawan masuk memakai **nama pengguna + password**, sedangkan anggota memakai **email + password**.
Keduanya lewat halaman **Masuk** yang sama.

> Supabase Auth tetap membutuhkan email untuk setiap akun. Nama pengguna hanyalah “alias” yang dipetakan ke
> email akun pustakawan, jadi email tetap diisi saat membuat akun.

**Pustakawan pertama:**
1. Buat akunnya dengan salah satu cara berikut:
   - lewat website: klik **Daftar Anggota**, atau
   - di Supabase: **Authentication → Users → Add user → Create new user**. Isi email dan password, lalu centang **Auto Confirm User**.
2. Di Supabase **SQL Editor**, jadikan akun itu pustakawan sekaligus beri nama pengguna:
   ```sql
   update public.profiles
   set role = 'admin', username = 'admin'
   where email = 'email-anda@contoh.com';
   ```
3. Buka website → **Masuk** → isi nama pengguna `admin` dan password akun tersebut.

**Pustakawan berikutnya:** buka **Panel Pustakawan → Anggota**, klik **Jadikan pustakawan** pada orangnya, lalu
isi kolom **Nama pengguna**.

**Mengubah nama pengguna atau password sendiri:** buka **Panel Pustakawan → Akun Saya**.

Aturan nama pengguna: 3–30 karakter (huruf, angka, titik, garis bawah, tanpa spasi). Huruf besar dan kecil dianggap
sama. Hanya akun berperan pustakawan yang bisa masuk memakai nama pengguna.

**Sudah menjalankan `schema.sql` versi sebelumnya?** Jalankan juga `supabase/migrasi-01-username-admin.sql` sekali di
SQL Editor.

---

## Cover buku dari Google Drive

Cover **tidak di-upload** ke Supabase; database hanya menyimpan teks link-nya, sehingga kapasitas database tetap kecil.

1. Upload gambar cover ke Google Drive (sebaiknya satu folder khusus, mis. "Cover Perpustakaan").
2. Klik kanan file gambar → **Bagikan** → *Akses umum* ubah menjadi **“Siapa saja yang memiliki link” (Pelihat)**.
   Cara cepat: bagikan **folder**-nya seperti itu, maka semua gambar di dalamnya ikut terbuka.
3. Klik kanan file → **Bagikan → Salin link**, lalu tempel di kolom **Link cover** pada form buku. Pratinjau akan muncul.
4. Klik **Simpan**.

Bentuk link yang diterima: `https://drive.google.com/file/d/ID/view?usp=sharing`, `…/open?id=ID`, `…/uc?id=ID`,
atau link gambar biasa (`https://…/gambar.jpg`). **Link folder** dan **link Google Docs** ditolak.
Aplikasi mengubah link share menjadi alamat gambar (`drive.google.com/thumbnail?id=…`, cadangan
`lh3.googleusercontent.com/d/…`). Jika keduanya gagal, misalnya karena file belum dibagikan untuk umum, sampul berwarna
otomatis yang ditampilkan.

Tips: gunakan gambar JPG sekitar 600×900 piksel (di bawah 300 KB) agar halaman cepat dimuat. Buku hasil **Impor
Katalog** juga hanya menyimpan link cover (dari Open Library).

Cover lama yang pernah di-upload ke Supabase Storage tetap tampil. Untuk mengosongkan Storage, ganti cover buku
tersebut dengan link Google Drive, lalu hapus file di Supabase → **Storage → cover**.

## Email & akun: lupa password, data login via email, 1 email & 1 HP per akun

**Fitur:**
- **Lupa password** (`/lupa-password`): anggota mengisi email, pustakawan boleh mengisi nama pengguna. Tautan dikirim
  ke email, lalu pemilik akun membuat password baru di `/atur-password`.
- **Data login via email:**
  - Anggota yang **mendaftar sendiri** menerima email selamat datang berisi email login, No. HP, dan tombol aktivasi.
  - Pustakawan bisa **mendaftarkan anggota atau pustakawan baru** (Panel Pustakawan → Anggota → *Daftarkan Akun*).
    Pemilik akun menerima email berisi email login, nama pengguna (pustakawan), dan tombol **Buat Password**.
  - Di daftar Anggota ada tombol **Kirim tautan password** untuk anggota yang lupa atau undangannya kedaluwarsa.
  - **Password tidak pernah dikirim lewat email.** Supabase hanya menyimpan password dalam bentuk acak (hash), dan
    mengirim password lewat email berisiko disalahgunakan. Pemilik akun selalu membuat password sendiri.
- **1 email & 1 nomor HP untuk 1 akun:** nomor HP wajib diisi dan disimpan dalam format baku `62…`, sehingga
  `0812…`, `+62 812…`, dan `812…` dianggap sama. Nomor atau email yang sudah dipakai akun lain ditolak.

**Wajib diatur agar email benar-benar terkirim:**

1. **Custom SMTP.** Tanpa SMTP sendiri, Supabase hanya mengirim email ke anggota tim proyek Supabase dengan kuota
   sangat kecil, jadi email ke anggota TBM tidak akan sampai.
   Buka **Supabase → Authentication → Emails → SMTP Settings**, aktifkan **Custom SMTP**, lalu isi dari penyedia email:
   - **Gmail** (paling mudah untuk mulai): host `smtp.gmail.com`, port `465`, username alamat Gmail, password berupa
     *App Password* (Akun Google → Keamanan → Verifikasi 2 Langkah → Sandi aplikasi). Kuota harian terbatas.
   - **Brevo / Resend / Mailjet** (paket gratis, lebih cocok untuk produksi): ikuti petunjuk SMTP penyedia.
2. **Batas kirim.** Di **Authentication → Rate Limits**, naikkan *emails per hour* sesuai kebutuhan.
3. **Templat email berbahasa Indonesia.** Salin dari `supabase/templat-email.md` ke **Authentication → Emails**
   (Confirm signup, Invite user, Reset password).
4. **URL.** Di **Authentication → URL Configuration**:
   - **Site URL:** alamat website, misalnya `https://pinjambuku-di-tbm-rks.vercel.app`.
   - **Redirect URLs:** tambahkan `https://pinjambuku-di-tbm-rks.vercel.app/**`.
5. **Kunci rahasia** (untuk *Daftarkan Akun*): isi `SUPABASE_SECRET_KEY` di Vercel, lalu Redeploy.

## Katalog acak & buku stok 0

- Halaman depan menampilkan koleksi dalam **urutan acak** setiap kali dibuka. Urutannya tetap saat berpindah halaman
  sehingga tidak ada buku yang berulang. Ada tombol **Acak ulang** dan pilihan urutan **Judul A–Z** atau **Terbaru**.
- Buku dengan **jumlah eksemplar 0 tidak tampil** di katalog, pencarian, halaman detail, pilihan minat baca, dan
  rekomendasi. Pengecualiannya buku yang **masih dipinjam**, misalnya bila jumlahnya dikurangi saat bukunya belum
  kembali.
- Pustakawan tetap melihat semua buku: Dashboard menampilkan jumlah judul tersembunyi, dan menu Buku punya saringan
  **Stok 0 (tersembunyi)** untuk mengisi jumlah eksemplarnya.

Jika database dibuat sebelum fitur ini, jalankan sekali `supabase/migrasi-04-akun-katalog.sql`. Migrasi ini juga
merapikan nomor HP lama. Bila ada nomor yang dipakai lebih dari satu akun, nomor tersebut dipertahankan pada akun
paling lama dan dikosongkan pada akun lainnya, dengan pemberitahuan di hasil SQL. Akun yang nomornya kosong akan
diminta melengkapinya di halaman Akun Saya.

## Rekomendasi buku untuk anggota

**Cara kerja (model hibrida, dihitung di database lewat fungsi `rekomendasi_buku`):**

| Sinyal | Sumber | Bobot |
|---|---|---|
| Minat kategori | Kategori yang dipilih anggota | 4 per kategori |
| Buku favorit | Buku yang dipilih saat mendaftar | 3 (kategori & pengarangnya ikut terangkat) |
| Riwayat | Buku yang pernah dipinjam/diantre | 2 (kategori & pengarangnya ikut terangkat) |
| Pengarang sama | Dari buku favorit & riwayat | ×1,5 |
| Kolaboratif | Buku yang dipinjam anggota lain yang pernah meminjam buku yang sama | ×1,2 |
| Popularitas | Peminjaman 180 hari terakhir | 0,3 per pinjaman (maks 10) |
| Tersedia | Ada eksemplar bebas | +0,5 |

Buku yang sudah pernah dipinjam/diantre/dipilih tidak direkomendasikan lagi. Anggota baru tanpa data mendapat buku
populer. Setiap rekomendasi menampilkan alasannya, mis. *“Dari pengarang yang Anda sukai: Andrea Hirata · juga
dipinjam 2 pembaca dengan selera serupa”*.

**Alur anggota:** setelah mendaftar, anggota diarahkan ke **Minat Baca** (`/akun/minat`) untuk memilih kategori dan
sampai 20 buku favorit. Rekomendasi tampil di **Akun Saya** dan otomatis menyesuaikan setiap kali anggota meminjam.
Minat bisa diubah kapan saja.

Jika database dibuat sebelum fitur ini, jalankan sekali `supabase/migrasi-03-rekomendasi.sql`.

## Mengimpor koleksi dari Goodreads

Cocok bila daftar buku TBM dicatat di Goodreads.

1. **Di Goodreads:** tambahkan buku yang dimiliki TBM ke rak (shelf) Anda. Agar jumlah eksemplar ikut terbawa, isi
   **“Owned copies”** di halaman buku (My Books → klik buku → *I own a copy*); jika kosong, dipakai “Jumlah bawaan”.
2. Ekspor: **My Books → Import and export → Export Library**, lalu unduh `goodreads_library_export.csv`.
3. Di aplikasi: **Panel Pustakawan → Impor Goodreads**, pilih file tersebut.
4. Centang **rak** yang berisi buku milik TBM (biasanya bukan `to-read`), periksa daftar, ubah jumlah per buku bila
   perlu, lalu klik **Impor ke Koleksi**.

Yang diambil hanya data buku: judul, pengarang, penerbit, tahun, ISBN (yang rusak dibuang), halaman, dan jumlah
dimiliki. Rating, ulasan, dan tanggal baca diabaikan. Data tambahan yang diisi otomatis:
- **Cover** berupa link Open Library berdasarkan ISBN; jika tidak ada, dipakai sampul otomatis.
- **Kategori** diambil dari data Buku Indonesia bila ISBN cocok; sisanya mengikuti pilihan kategori cadangan.
- **Sinopsis** tetap diisi manual.

Buku yang sudah ada (ID Goodreads atau ISBN sama) dilewati. Jadi setelah menambah buku di Goodreads, cukup ekspor
lagi dan impor ulang: hanya buku baru yang masuk.

Edisi berbeda dari judul yang sama (mis. dua edisi *The Kite Runner*) diimpor sebagai dua buku. Hapus atau gabungkan
lewat menu Buku bila perlu.

## Mengisi katalog dari API Buku Indonesia

1. Jika database dibuat sebelum fitur ini, jalankan sekali `supabase/migrasi-02-impor-buku.sql` di SQL Editor.
2. Masuk sebagai pustakawan → **Panel Pustakawan → Impor Katalog**.
3. Cari judul atau pengarang (atau saring per kategori), lalu centang buku yang **benar-benar dimiliki** perpustakaan.
4. Isi kolom **Jumlah eks.** per buku (kosong = memakai “Jumlah bawaan”), lalu klik **Impor yang dicentang**
   (maksimal 60 judul per impor).
5. Buku yang sudah ada (ID sumber atau ISBN sama) otomatis dilewati dan ditandai ✓.
6. Lengkapi **sinopsis** lewat menu **Buku → Ubah**, karena API tidak menyediakannya.

Di halaman depan, buku yang punya eksemplar bebas ditandai **“Tersedia X dari Y”**. Buku yang semua eksemplarnya
dipinjam ditandai **“Sedang dipinjam”** dan bisa diantre. Buku dengan jumlah 0 ditandai **“Belum ada eksemplar”**.

## Alur antrian peminjaman

```
Anggota klik "Ajukan Pinjam" / "Masuk Antrian"
        │
        ├─ ada eksemplar bebas & tidak ada yang menunggu ─► SIAP DIAMBIL (eksemplar disisihkan, batas ambil N hari)
        └─ semua dipinjam ──────────────────────────────► MENUNGGU (posisi ke-1, ke-2, …)

Pustakawan memproses pengembalian ─► antrian terdepan otomatis menjadi SIAP DIAMBIL
Anggota datang → Pustakawan klik "Serahkan" ─► tercatat sebagai PEMINJAMAN (jatuh tempo otomatis)
Tidak diambil sampai batas ─► KEDALUWARSA, giliran pindah ke antrian berikutnya
```

Aturan tambahan:
- Perpanjangan ditolak jika ada orang lain yang mengantre buku tersebut.
- Anggota yang masih punya buku terlambat tidak bisa meminjam atau mengantre sampai buku itu dikembalikan.
- Menambah jumlah eksemplar otomatis memberi giliran ke antrian.

Pengecekan antrian yang kedaluwarsa berjalan otomatis setiap kali panel pustakawan dibuka atau ada anggota mengantre.
Jika ingin berjalan terjadwal, aktifkan ekstensi **pg_cron** di Supabase lalu jalankan:
```sql
select cron.schedule('antrian-kedaluwarsa', '0 * * * *', $$select public.proses_kedaluwarsa()$$);
```

## Masalah yang sering muncul

| Gejala | Solusi |
|---|---|
| Banner kuning “Supabase belum dihubungkan” | Environment variable belum diisi di `.env.local` atau Vercel. Setelah mengisi di Vercel, lakukan **Redeploy**. |
| Daftar berhasil tetapi tidak bisa masuk | Email belum dikonfirmasi. Klik tautan di email, atau matikan *Confirm email* (Langkah 1.5). |
| Tautan konfirmasi email membuka `localhost` | Atur **Site URL** dan **Redirect URLs** di Supabase (Langkah 4.5). |
| Cover Google Drive tidak tampil (yang muncul sampul berwarna) | File belum dibagikan “Siapa saja yang memiliki link”, atau link yang ditempel adalah link folder. Buka link itu di jendela *incognito*; jika diminta login, berarti belum dibagikan untuk umum. |
| Tidak muncul menu Panel Pustakawan | Jalankan SQL di Langkah 5, lalu keluar dan masuk lagi. |
| Tautan di email membuka halaman **login Vercel** | Tautan memakai alamat deployment yang dikunci Vercel (`…-projects.vercel.app`). Ubah **Site URL** Supabase ke domain produksi (`https://pinjambuku-di-tbm-rks.vercel.app`), isi `SITE_URL` di Vercel dengan alamat yang sama, Redeploy, lalu minta tautan baru. |
| “API Supabase belum mengenali fungsi email_untuk_login” | Jalankan `supabase/perbaiki-fungsi-login.sql`. Pastikan juga `NEXT_PUBLIC_SUPABASE_URL` di Vercel sama dengan Project URL proyek Supabase tempat SQL dijalankan. |
| Gagal masuk dengan nama pengguna | Jalankan `supabase/perbaiki-akun-admin.sql` (Langkah 1 untuk diagnosis, Langkah 2 untuk perbaikan). Pesan error di halaman Masuk menunjukkan penyebabnya. |
| “Nama pengguna atau password salah” padahal benar | Pastikan akun berperan `admin` dan kolom `username` terisi (cek di Table Editor → profiles). Jika database dibuat sebelum fitur ini, jalankan `migrasi-01-username-admin.sql`. |
| Ganti password gagal “reauthentication” | Di Supabase: Authentication → Sign In / Providers → Email → matikan **Secure password change**, atau keluar lalu masuk kembali. |
