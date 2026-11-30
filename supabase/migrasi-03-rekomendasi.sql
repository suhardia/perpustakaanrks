-- =====================================================================
--  MIGRASI 03: Rekomendasi buku untuk anggota
--  Jalankan sekali di Supabase -> SQL Editor jika database dibuat sebelum fitur ini.
--  Untuk instalasi baru, isi file ini sudah termasuk di akhir schema.sql.
--
--  Model hibrida yang bisa dijelaskan (explainable):
--   1. Minat awal   : kategori & buku yang dipilih anggota saat mendaftar
--   2. Riwayat      : buku yang pernah dipinjam / diantre
--   3. Kolaboratif  : buku yang dipinjam anggota lain dengan selera serupa
--   4. Popularitas  : peminjaman 180 hari terakhir (juga untuk anggota baru tanpa data)
-- =====================================================================

create table if not exists public.minat_kategori (
  anggota_id  uuid   not null references public.profiles (id) on delete cascade,
  kategori_id bigint not null references public.kategori (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (anggota_id, kategori_id)
);

create table if not exists public.minat_buku (
  anggota_id uuid   not null references public.profiles (id) on delete cascade,
  buku_id    bigint not null references public.buku (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (anggota_id, buku_id)
);

alter table public.minat_kategori enable row level security;
alter table public.minat_buku     enable row level security;

-- Anggota mengelola minatnya sendiri; pustakawan boleh melihat
drop policy if exists "minat kategori dibaca" on public.minat_kategori;
create policy "minat kategori dibaca" on public.minat_kategori for select to authenticated
  using (anggota_id = auth.uid() or public.is_admin());
drop policy if exists "minat kategori ditulis" on public.minat_kategori;
create policy "minat kategori ditulis" on public.minat_kategori for insert to authenticated
  with check (anggota_id = auth.uid());
drop policy if exists "minat kategori dihapus" on public.minat_kategori;
create policy "minat kategori dihapus" on public.minat_kategori for delete to authenticated
  using (anggota_id = auth.uid());

drop policy if exists "minat buku dibaca" on public.minat_buku;
create policy "minat buku dibaca" on public.minat_buku for select to authenticated
  using (anggota_id = auth.uid() or public.is_admin());
drop policy if exists "minat buku ditulis" on public.minat_buku;
create policy "minat buku ditulis" on public.minat_buku for insert to authenticated
  with check (anggota_id = auth.uid());
drop policy if exists "minat buku dihapus" on public.minat_buku;
create policy "minat buku dihapus" on public.minat_buku for delete to authenticated
  using (anggota_id = auth.uid());

revoke update on public.minat_kategori, public.minat_buku from anon, authenticated;
revoke all on public.minat_kategori, public.minat_buku from anon;

-- ---------------------------------------------------------------------
-- Fungsi rekomendasi: daftar buku untuk anggota yang sedang masuk,
-- lengkap dengan skor dan alasan yang bisa dibaca manusia.
-- Hanya mengembalikan data buku (data peminjaman orang lain tidak dibuka).
-- ---------------------------------------------------------------------
drop function if exists public.rekomendasi_buku(int);
create function public.rekomendasi_buku(p_batas int default 12)
returns table (
  id bigint, judul text, pengarang text, cover_url text, sinopsis text,
  kategori_id bigint, kategori_nama text,
  jumlah int, dipinjam int, dipesan int, antrian int, tersedia int, kembali_terdekat date,
  skor numeric, alasan text
)
language sql stable security definer set search_path = public as $$
  with saya as (
    select auth.uid() as uid
  ),
  -- Buku yang sudah pernah dipinjam / diantre anggota ini
  riwayat as (
    select buku_id from public.peminjaman where anggota_id = (select uid from saya)
    union
    select buku_id from public.antrian where anggota_id = (select uid from saya)
  ),
  -- Buku "benih" yang mencerminkan selera: pilihan saat daftar (bobot 3) + riwayat (bobot 2)
  benih as (
    select buku_id, 3.0::numeric as bobot from public.minat_buku where anggota_id = (select uid from saya)
    union all
    select buku_id, 2.0 from riwayat
  ),
  -- Bobot tiap kategori
  minat_kat as (
    select kategori_id, sum(w) as w from (
      select b.kategori_id, bn.bobot as w
      from benih bn join public.buku b on b.id = bn.buku_id
      where b.kategori_id is not null
      union all
      select kategori_id, 4.0 from public.minat_kategori where anggota_id = (select uid from saya)
    ) x group by kategori_id
  ),
  -- Bobot tiap pengarang
  minat_peng as (
    select lower(trim(b.pengarang)) as p, sum(bn.bobot) as w
    from benih bn join public.buku b on b.id = bn.buku_id
    where coalesce(trim(b.pengarang), '') <> ''
    group by 1
  ),
  -- Anggota lain yang pernah meminjam buku benih yang sama (tetangga selera)
  tetangga as (
    select p.anggota_id, count(distinct p.buku_id)::numeric as kemiripan
    from public.peminjaman p
    where p.buku_id in (select buku_id from benih)
      and p.anggota_id <> coalesce((select uid from saya), '00000000-0000-0000-0000-000000000000'::uuid)
    group by p.anggota_id
  ),
  kolab as (
    select p.buku_id, sum(t.kemiripan) as w, count(distinct p.anggota_id) as n
    from public.peminjaman p join tetangga t on t.anggota_id = p.anggota_id
    group by p.buku_id
  ),
  populer as (
    select buku_id, count(*) as n
    from public.peminjaman
    where tgl_pinjam > public.hari_ini() - 180
    group by buku_id
  ),
  kandidat as (
    select
      s.*,
      coalesce(mk.w, 0)        as s_kat,
      coalesce(mp.w, 0) * 1.5  as s_peng,
      coalesce(kb.w, 0) * 1.2  as s_kolab,
      coalesce(kb.n, 0)        as n_kolab,
      coalesce(po.n, 0)        as n_pop
    from public.buku_status s
    left join minat_kat mk  on mk.kategori_id = s.kategori_id
    left join minat_peng mp on mp.p = lower(trim(s.pengarang))
    left join kolab kb      on kb.buku_id = s.id
    left join populer po    on po.buku_id = s.id
    where s.jumlah > 0
      and s.id not in (select buku_id from riwayat)
      and s.id not in (select buku_id from public.minat_buku where anggota_id = (select uid from saya))
  )
  select
    k.id, k.judul, k.pengarang, k.cover_url, k.sinopsis, k.kategori_id, k.kategori_nama,
    k.jumlah, k.dipinjam, k.dipesan, k.antrian, k.tersedia, k.kembali_terdekat,
    round(k.s_kat + k.s_peng + k.s_kolab + least(k.n_pop, 10) * 0.3
          + case when k.tersedia > 0 then 0.5 else 0 end, 2) as skor,
    case
      when k.s_kolab > 0 and k.s_kolab >= greatest(k.s_kat, k.s_peng)
        then format('%s peminjam dengan selera serupa juga meminjam buku ini', k.n_kolab)
      when k.s_peng > 0 and k.s_peng >= k.s_kat
        then 'Dari pengarang yang Anda sukai: ' || k.pengarang
      when k.s_kat > 0
        then 'Sesuai minat Anda pada kategori ' || k.kategori_nama
      when k.n_pop > 0
        then 'Sedang populer di perpustakaan'
      else 'Koleksi terbaru'
    end
    -- Sinyal kolaboratif ditampilkan sebagai alasan tambahan bila bukan alasan utama
    || case
         when k.n_kolab > 0 and not (k.s_kolab >= greatest(k.s_kat, k.s_peng))
           then format(' · juga dipinjam %s pembaca dengan selera serupa', k.n_kolab)
         else ''
       end as alasan
  from kandidat k
  order by skor desc, k.n_pop desc, k.created_at desc
  limit least(greatest(coalesce(p_batas, 12), 1), 50);
$$;

revoke execute on function public.rekomendasi_buku(int) from public, anon;
grant  execute on function public.rekomendasi_buku(int) to authenticated;

notify pgrst, 'reload schema';
