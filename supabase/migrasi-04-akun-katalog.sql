-- =====================================================================
--  MIGRASI 04: 1 email & 1 nomor HP per akun, katalog acak, stok 0 disembunyikan
--  Jalankan sekali di Supabase -> SQL Editor jika database dibuat sebelum fitur ini.
--  Untuk instalasi baru, isi file ini sudah termasuk di akhir schema.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- A. Nomor HP: format baku 62xxxxxxxxxx dan tidak boleh dipakai dua akun
-- ---------------------------------------------------------------------
create or replace function public.normal_hp(p text)
returns text language sql immutable as $$
  select case
    when d = '' then null
    when d like '62%' then d
    when d like '0%'  then '62' || substr(d, 2)
    when d like '8%'  then '62' || d
    else d
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) x;
$$;

-- Rapikan nomor yang sudah ada
update public.profiles set no_hp = public.normal_hp(no_hp)
where no_hp is distinct from public.normal_hp(no_hp);

-- Nomor ganda yang sudah terlanjur ada: dipertahankan pada akun paling lama, akun lain dikosongkan
do $$
declare v_n int;
begin
  with ganda as (
    select id, row_number() over (partition by no_hp order by created_at, id) as urut
    from public.profiles where no_hp is not null
  )
  update public.profiles p set no_hp = null from ganda g where g.id = p.id and g.urut > 1;
  get diagnostics v_n = row_count;
  if v_n > 0 then
    raise notice '% akun memakai nomor HP yang sama dengan akun lain; nomornya dikosongkan agar diisi ulang.', v_n;
  end if;
end $$;

create unique index if not exists profiles_no_hp_unik on public.profiles (no_hp);
create unique index if not exists profiles_email_unik on public.profiles (lower(email));

-- Nomor HP selalu disimpan dalam format baku
create or replace function public._rapikan_hp()
returns trigger language plpgsql as $$
begin
  new.no_hp := public.normal_hp(new.no_hp);
  return new;
end $$;

drop trigger if exists profiles_rapikan_hp on public.profiles;
create trigger profiles_rapikan_hp
  before insert or update of no_hp on public.profiles
  for each row execute function public._rapikan_hp();

-- Dipakai form daftar & ubah profil untuk memberi pesan yang jelas sebelum menyimpan
create or replace function public.no_hp_terpakai(p_no_hp text, p_kecuali uuid default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where no_hp = public.normal_hp(p_no_hp)
      and (p_kecuali is null or id <> p_kecuali)
  );
$$;

revoke execute on function public._rapikan_hp() from public, anon, authenticated;
grant execute on function public.no_hp_terpakai(text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- B. Katalog: urutan acak (berseed, agar halaman berikutnya tidak berulang),
--    dan buku dengan jumlah eksemplar 0 disembunyikan kecuali sedang dipinjam.
-- ---------------------------------------------------------------------
create or replace function public.katalog(
  p_cari     text   default null,
  p_kategori bigint default null,
  p_status   text   default null,   -- null | 'tersedia' | 'dipinjam'
  p_urut     text   default 'acak', -- 'acak' | 'judul' | 'terbaru'
  p_seed     text   default '',
  p_offset   int    default 0,
  p_limit    int    default 24
)
returns json language sql stable set search_path = public as $$
  with dasar as (
    select s.*
    from public.buku_status s
    where (s.jumlah > 0 or s.dipinjam > 0)
      and (p_kategori is null or s.kategori_id = p_kategori)
      and (
        coalesce(p_status, '') = ''
        or (p_status = 'tersedia' and s.tersedia > 0)
        or (p_status = 'dipinjam' and s.tersedia = 0)
      )
      and (
        coalesce(trim(p_cari), '') = ''
        or s.judul ilike '%' || trim(p_cari) || '%'
        or s.pengarang ilike '%' || trim(p_cari) || '%'
        or s.isbn ilike '%' || trim(p_cari) || '%'
      )
  )
  select json_build_object(
    'total', (select count(*) from dasar),
    'data', coalesce((
      select json_agg(x) from (
        select * from dasar
        order by
          case when p_urut = 'judul' then lower(judul) end,
          case when p_urut = 'terbaru' then created_at end desc,
          md5(id::text || coalesce(p_seed, '')),
          id
        offset greatest(coalesce(p_offset, 0), 0)
        limit least(greatest(coalesce(p_limit, 24), 1), 100)
      ) x
    ), '[]'::json)
  );
$$;

grant execute on function public.katalog(text, bigint, text, text, text, int, int) to anon, authenticated;

notify pgrst, 'reload schema';
