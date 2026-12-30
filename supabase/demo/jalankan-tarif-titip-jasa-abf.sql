-- Jalanin sekali di Supabase SQL Editor (produksi), SEBELUM push. Isinya sama persis dengan migrasi:
--   20261230000100_tarif_titip_jasa_abf: tarif simpan dan harga ABF per titipan, lini Jasa ABF (invoice jasa_abf, biaya lini abf),
--   komponen hasil 11 jenis sesuai urutan tim, produk Ikan utuh.
-- Syarat: bundel sebelumnya (sampai metode bayar 10 Des) udah dijalanin. Satu transaksi, aman dijalanin ulang.

begin;
-- 30 Des 2026 (permintaan tim Katalis lewat mas Hilmi):
--   1. Tarif simpan per titipan (Rp/kg/hari). Pas terima titipan keisi otomatis dari tarif simpan yg berlaku, tapi bisa
--      diganti per pelanggan. Tagihan simpan pas barang keluar pakai tarif titipannya. Ganti tarif belakangan wajib alasan.
--   2. Jasa ABF jadi lini bisnis sendiri. Harga ABF per kg diisi per titipan (bawaan Rp3.500), invoice ABF dipisah dari
--      invoice simpan (jenis jasa_abf), dan biaya bisa dicatat ke lini abf.
--   3. Komponen hasil produksi jadi 11 jenis sesuai urutan tim. Nama lama yg mirip diganti namanya, sisanya (Kepala utuh,
--      Daging kerok) disembunyiin, angka produksi lama tetap ada. Kelompok tarif jasa produksi ikut nama baru.
--   4. Produk Ikan utuh buat titip barang.
-- Aman dijalanin ulang.

-- ============================================================ 1. tarif per titipan
-- Kosong = ikut tarif umum di Gudang Dingin (titipan lama sebelum fitur ini).
alter table public.storage_units add column if not exists tarif_simpan numeric(16,2) check (tarif_simpan >= 0);
alter table public.storage_units add column if not exists tarif_abf numeric(16,2) check (tarif_abf >= 0);

-- Atur tarif satu titipan. Null = nggak diubah. Dipanggil abis terima titipan (tanpa alasan) dan dari tombol Tarif
-- (wajib alasan kalau ganti angka yg udah ada). Biaya ABF yg belum ditagih ikut dihitung ulang. Tarif simpan baru
-- berlaku buat barang yg keluar setelahnya; tagihan yg udah dibikin nggak berubah.
create or replace function public.atur_tarif_titipan(p_unit uuid, p_tarif_simpan numeric, p_tarif_abf numeric, p_alasan text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u public.storage_units;
  simpan_baru numeric(16,2);
  abf_baru numeric(16,2);
  ganti boolean;
begin
  perform private.wajib_izin('gudang.write');
  select * into u from public.storage_units where id = p_unit for update;
  if not found or u.buyer_id is null then
    raise exception 'Titipan nggak ketemu.' using errcode = 'KT001';
  end if;
  if p_tarif_simpan is not null and (p_tarif_simpan < 0 or round(p_tarif_simpan, 2) <> p_tarif_simpan or p_tarif_simpan > 100000000) then
    raise exception 'Tarif simpan harus angka nol atau lebih.' using errcode = 'KT001';
  end if;
  if p_tarif_abf is not null and (p_tarif_abf < 0 or round(p_tarif_abf, 2) <> p_tarif_abf or p_tarif_abf > 100000000) then
    raise exception 'Harga ABF harus angka nol atau lebih.' using errcode = 'KT001';
  end if;
  if p_tarif_abf is not null and not u.perlu_abf then
    raise exception 'Titipan % nggak masuk ABF, jadi nggak ada harga ABF-nya.', u.kode using errcode = 'KT001';
  end if;

  simpan_baru := coalesce(p_tarif_simpan, u.tarif_simpan);
  abf_baru := coalesce(p_tarif_abf, u.tarif_abf);
  if simpan_baru is not distinct from u.tarif_simpan and abf_baru is not distinct from u.tarif_abf then
    return;
  end if;
  ganti := (u.tarif_simpan is not null and simpan_baru is distinct from u.tarif_simpan)
        or (u.tarif_abf is not null and abf_baru is distinct from u.tarif_abf);
  if ganti then
    perform private.cek_alasan(p_alasan, 'Tulis alasan ganti tarifnya.');
  end if;
  if abf_baru is distinct from u.tarif_abf
     and exists (select 1 from public.service_charges where unit_id = u.id and jenis = 'abf' and invoice_id is not null) then
    raise exception 'Biaya ABF titipan % udah ditagih, jadi harganya nggak bisa diganti.', u.kode using errcode = 'KT001';
  end if;

  update public.storage_units set tarif_simpan = simpan_baru, tarif_abf = abf_baru where id = u.id;
  if abf_baru is distinct from u.tarif_abf then
    update public.service_charges
    set tarif_per_kg = abf_baru, jumlah = round(kg_dasar * abf_baru, 2),
        rincian = rincian || jsonb_build_object('tarif_per_kg', abf_baru)
    where unit_id = u.id and jenis = 'abf' and invoice_id is null;
  end if;
  if ganti then
    perform private.catat_koreksi('storage_units', u.id, u.kode, p_alasan,
      jsonb_build_object('tarif_simpan', u.tarif_simpan, 'tarif_abf', u.tarif_abf),
      jsonb_build_object('tarif_simpan', simpan_baru, 'tarif_abf', abf_baru));
  end if;
end;
$$;
revoke all on function public.atur_tarif_titipan(uuid, numeric, numeric, text) from public, anon;
grant execute on function public.atur_tarif_titipan(uuid, numeric, numeric, text) to authenticated;

-- Ambil stok: tagihan simpan titipan pakai tarif titipannya (kosong = tarif umum yg berlaku pas barang masuk).
create or replace function public.ambil_stok(p_unit uuid, p_kg numeric, p_alasan text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  u public.storage_units;
  porsi numeric(12,3);
  id_gerak uuid;
  id_tagih uuid;
  simpan public.tariff_rules;
  transit public.tariff_rules;
  dasar numeric;
  biaya jsonb;
  sekarang timestamptz := now();
  dipesan numeric(12,3) := 0;
begin
  select * into u from public.storage_units where id = p_unit for update;
  if not found then
    raise exception 'Unit stok tidak ditemukan.' using errcode = 'KT001';
  end if;
  perform private.wajib_izin(case when u.buyer_id is null then 'stok.write' else 'gudang.write' end);
  perform private.valid_kg(p_kg, 'Berat keluar');
  if u.status <> 'aktif' then
    raise exception 'Unit % sudah habis.', u.kode using errcode = 'KT001';
  end if;
  if p_kg > u.sisa_kg then
    raise exception 'Unit % hanya tersisa % kg.', u.kode, u.sisa_kg::text using errcode = 'KT001';
  end if;
  -- Stok sendiri yang udah dipesan nggak boleh diambil di luar pengiriman pesanannya.
  if u.buyer_id is null then
    dipesan := private.kg_dipesan(u.id);
    if p_kg > u.sisa_kg - dipesan then
      raise exception 'Unit % tinggal % kg, % kg di antaranya udah dipesan %. Yang bisa diambil maksimal % kg.',
        u.kode, trim_scale(u.sisa_kg)::text, trim_scale(dipesan)::text, private.pesanan_pemegang(u.id), trim_scale(greatest(u.sisa_kg - dipesan, 0))::text
        using errcode = 'KT001';
    end if;
  end if;

  porsi := case when p_kg = u.sisa_kg then u.sisa_dasar_masuk else round(u.sisa_dasar_masuk * p_kg / u.sisa_kg, 3) end;
  update public.storage_units
  set sisa_kg = sisa_kg - p_kg, sisa_dasar_masuk = sisa_dasar_masuk - porsi,
      status = case when sisa_kg - p_kg = 0 then 'habis' else 'aktif' end
  where id = u.id;
  insert into public.storage_movements (unit_id, jenis, kg, kg_dasar, alasan, waktu)
  values (u.id, 'keluar', p_kg, porsi, coalesce(p_alasan, ''), sekarang)
  returning id into id_gerak;

  if u.buyer_id is not null then
    simpan := private.aturan_tarif('simpan', (u.masuk_pada at time zone 'Asia/Jakarta')::date);
    transit := private.aturan_tarif('transit', (u.masuk_pada at time zone 'Asia/Jakarta')::date);
    dasar := case when simpan.dasar_berat = 'masuk' then porsi else p_kg end;
    biaya := public.hitung_biaya_simpan(dasar, u.masuk_pada, sekarang, coalesce(u.tarif_simpan, simpan.tarif_per_kg), transit.tarif_per_kg, simpan.masa_transit_jam, simpan.minimum_hari);
    insert into public.service_charges (unit_id, movement_id, buyer_id, pemilik_nama, jenis, kg_dasar, tarif_per_kg, hari_ditagih, jumlah, rincian, masuk_pada, keluar_pada)
    values (
      u.id, id_gerak, u.buyer_id, u.pemilik_nama,
      case when (biaya ->> 'transit')::boolean then 'transit' else 'simpan' end,
      dasar, (biaya ->> 'tarif_per_kg')::numeric, (biaya ->> 'hari_ditagih')::int, (biaya ->> 'jumlah')::numeric,
      biaya || jsonb_build_object('dasar_berat', simpan.dasar_berat, 'kg_timbang_keluar', p_kg,
        'dikonfirmasi', simpan.dikonfirmasi or u.tarif_simpan is not null, 'tarif_titipan', u.tarif_simpan is not null),
      u.masuk_pada, sekarang
    ) returning id into id_tagih;
  end if;
  return jsonb_build_object('movement_id', id_gerak, 'charge_id', id_tagih, 'jumlah', (biaya ->> 'jumlah')::numeric);
end;
$$;

-- ============================================================ 2. lini jasa ABF
alter table public.invoices drop constraint if exists invoices_jenis_check;
alter table public.invoices add constraint invoices_jenis_check check (jenis in ('penjualan', 'gudang_dingin', 'jasa_produksi', 'jasa_abf'));

alter table public.expenses drop constraint if exists expenses_lini_bisnis_check;
alter table public.expenses add constraint expenses_lini_bisnis_check check (lini_bisnis in ('jual', 'jasa', 'titip', 'abf'));

create or replace function public.atur_lini_biaya(p_id uuid, p_lini text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.expenses;
begin
  perform private.wajib_izin('keuangan.write');
  if p_lini is not null and p_lini not in ('jual', 'jasa', 'titip', 'abf') then
    raise exception 'Lini bisnis nggak dikenal.' using errcode = 'KT001';
  end if;
  select * into e from public.expenses where id = p_id for update;
  if not found then
    raise exception 'Biaya tidak ditemukan.' using errcode = 'KT001';
  end if;
  if e.lini_bisnis is not distinct from p_lini or e.cycle_id is not null then
    return;
  end if;
  update public.expenses set lini_bisnis = p_lini where id = e.id;
end;
$$;

-- Invoice jasa gudang: tagihan ABF jadi invoice Jasa ABF sendiri, simpan/transit jadi invoice gudang dingin. Nggak boleh dicampur.
create or replace function public.terbitkan_invoice_jasa(p_buyer uuid, p_charge_ids uuid[], p_catatan text default '')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.buyers;
  n int;
  n_abf int;
  baris jsonb;
  total numeric(16,2);
  id_inv uuid;
begin
  perform private.wajib_izin('invoice.write');
  select * into b from public.buyers where id = p_buyer;
  if not found then
    raise exception 'Pelanggan tidak ditemukan.' using errcode = 'KT001';
  end if;
  if p_charge_ids is null or cardinality(p_charge_ids) = 0 then
    raise exception 'Pilih minimal satu tagihan jasa.' using errcode = 'KT001';
  end if;
  select count(*), count(*) filter (where c.jenis = 'abf'), jsonb_agg(jsonb_build_object(
           'uraian', case when c.jenis = 'abf' then 'Jasa ABF ' else 'Jasa ' || c.jenis || ' ' end || c.kode,
           'kg', c.kg_dasar, 'harga_per_kg', c.tarif_per_kg, 'hari', c.hari_ditagih,
           'jumlah', c.jumlah, 'rincian', c.rincian) order by c.dibuat_pada), sum(c.jumlah)
  into n, n_abf, baris, total
  from public.service_charges c
  where c.id = any(p_charge_ids) and c.buyer_id = b.id and c.invoice_id is null;
  if n <> cardinality(p_charge_ids) then
    raise exception 'Sebagian tagihan jasa bukan milik pelanggan ini atau sudah ditagihkan.' using errcode = 'KT001';
  end if;
  if n_abf > 0 and n_abf < n then
    raise exception 'Tagihan ABF dibikin invoice sendiri, pisah dari biaya simpan. Pilih salah satu dulu.' using errcode = 'KT001';
  end if;
  if total is null or total <= 0 then
    raise exception 'Total tagihan jasa nol, tidak perlu invoice.' using errcode = 'KT001';
  end if;
  insert into public.invoices (jenis, buyer_id, buyer_nama, tanggal, jatuh_tempo, total, subtotal, baris, catatan)
  values (case when n_abf > 0 then 'jasa_abf' else 'gudang_dingin' end, b.id, b.nama, (now() at time zone 'Asia/Jakarta')::date,
          (now() at time zone 'Asia/Jakarta')::date + b.tempo_hari, total, total, baris, coalesce(p_catatan, ''))
  returning id into id_inv;
  update public.service_charges set invoice_id = id_inv where id = any(p_charge_ids);
  return id_inv;
end;
$$;

-- ============================================================ 3. komponen hasil produksi
-- Urutan dari tim. Tiap jenis nyari nama lama yg cocok (urutan kandidat = prioritas), diganti namanya. Yg nggak ketemu dibikin baru.
do $$
declare
  t record;
  kat uuid;
  dipakai uuid[] := '{}';
  lama text;
begin
  for t in
    select * from (values
      (1, 'Rahang', array['rahang']),
      (2, 'Toro/Belly', array['toro/belly', 'toro jeroan', 'toro', 'toro belly', 'belly']),
      (3, 'Tetelan merah', array['tetelan merah']),
      (4, 'Daging hitam', array['daging hitam', 'tetelan hitam']),
      (5, 'Tetelan coklat', array['tetelan coklat']),
      (6, 'Tulang belakang', array['tulang belakang', 'tulang']),
      (7, 'Kepala tanpa rahang', array['kepala tanpa rahang', 'kepala']),
      (8, 'Ekor', array['ekor']),
      (9, 'Sirip', array['sirip']),
      (10, 'Iga', array['iga', 'tulang iga']),
      (11, 'Kulit', array['kulit'])
    ) as x(urutan, nama, kandidat)
  loop
    select c.id, c.nama into kat, lama from public.component_categories c
    where c.komponen = 'hasil_samping' and lower(trim(c.nama)) = any(t.kandidat) and not (c.id = any(dipakai))
    order by array_position(t.kandidat, lower(trim(c.nama))), c.aktif desc, c.dibuat_pada
    limit 1;
    if kat is null then
      -- Nama baru bisa aja kepake jenis lain (misalnya limbah); kalau gitu dilewatin.
      if not exists (select 1 from public.component_categories where lower(nama) = lower(t.nama)) then
        insert into public.component_categories (nama, komponen, urutan) values (t.nama, 'hasil_samping', t.urutan) returning id into kat;
      end if;
    else
      update public.component_categories set nama = t.nama, urutan = t.urutan, aktif = true where id = kat;
      -- Produk stok otomatis ikut nama baru biar pilihan produk nggak dobel.
      if lower(lama) <> lower(t.nama) and not exists (select 1 from public.products where lower(nama) = lower(t.nama)) then
        update public.products set nama = t.nama where lower(nama) = lower(lama);
      end if;
    end if;
    if kat is not null then
      dipakai := dipakai || kat;
    end if;
  end loop;
  update public.component_categories set aktif = false where komponen = 'hasil_samping' and not (id = any(dipakai)) and aktif;
  update public.component_categories set urutan = 12 where komponen = 'limbah';
  update public.component_categories set urutan = 13 where komponen = 'susut';
end;
$$;

-- Kelompok tarif jasa produksi dari nama jenis hasil samping (nama lama tetap dikenal buat produksi lama).
create or replace function private.kelompok_samping(p_nama text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case lower(trim(coalesce(p_nama, '')))
    when 'rahang' then 'rahang'
    when 'toro' then 'toro'
    when 'toro/belly' then 'toro'
    when 'toro belly' then 'toro'
    when 'toro jeroan' then 'toro'
    when 'belly' then 'toro'
    when 'tetelan merah' then 'tetelan_merah'
    when 'tetelan hitam' then 'tetelan_hitam'
    when 'daging hitam' then 'tetelan_hitam'
    when 'kepala' then 'limbah'
    when 'kepala tanpa rahang' then 'limbah'
    when 'kepala utuh' then 'limbah'
    when 'tulang' then 'limbah'
    when 'tulang belakang' then 'limbah'
    when 'iga' then 'limbah'
    when 'tulang iga' then 'limbah'
    when 'ekor' then 'limbah'
    when 'kulit' then 'limbah'
    when 'sirip' then 'limbah'
  end;
$$;
revoke all on function private.kelompok_samping(text) from public, anon, authenticated;

update public.tarif_jasa_produksi set nama = 'Toro/Belly' where kelompok = 'toro' and nama = 'Toro';
update public.tarif_jasa_produksi set nama = 'Daging hitam' where kelompok = 'tetelan_hitam' and nama = 'Tetelan hitam';
update public.tarif_jasa_produksi set keterangan = 'Kepala tanpa rahang, tulang belakang, iga, ekor, kulit, sirip, dan limbah total'
where kelompok = 'limbah' and keterangan = 'Kepala, tulang, ekor, kulit, sirip, dan limbah total';

-- ============================================================ 4. produk ikan utuh
insert into public.products (nama, satuan, kelompok) values ('Ikan utuh', 'kg', 'utuh')
on conflict ((lower(nama))) do update set aktif = true;

insert into supabase_migrations.schema_migrations (version, name) values
  ('20261230000100', 'tarif_titip_jasa_abf')
on conflict do nothing;

commit;

-- Cek abis jalan (cuma baca).
-- 1) Harus keluar 11 baris: Rahang, Toro/Belly, Tetelan merah, Daging hitam, Tetelan coklat, Tulang belakang,
--    Kepala tanpa rahang, Ekor, Sirip, Iga, Kulit.
select urutan, nama from public.component_categories where komponen = 'hasil_samping' and aktif order by urutan;
-- 2) Yg disembunyiin (data lama tetap ada), misalnya Kepala utuh sama Daging kerok.
select nama from public.component_categories where komponen = 'hasil_samping' and not aktif order by nama;
-- 3) Harus keluar Ikan utuh, aktif.
select nama, kelompok, aktif from public.products where nama = 'Ikan utuh';
-- 4) Harus keluar 2 kolom: tarif_abf sama tarif_simpan.
select column_name from information_schema.columns where table_schema = 'public' and table_name = 'storage_units' and column_name like 'tarif%' order by 1;
notify pgrst, 'reload schema';