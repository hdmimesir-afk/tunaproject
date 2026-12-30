-- Jalanin sekali di Supabase SQL Editor (produksi), SEBELUM push. Isinya sama persis dengan migrasi:
--   20261230000400_tanggal_titipan: tanggal masuk pas terima titipan, tanggal keluar pas ambil, biaya simpan ngikut dua tanggal itu.
-- Syarat: bundel nama produk unit (30 Des) udah dijalanin. Satu transaksi, aman dijalanin ulang.

begin;
-- Permintaan tim 30 Des 2026: titip barang butuh tanggal masuk dan tanggal keluar yg bisa diisi (barang sering dicatat belakangan).
--   1. Terima titipan dapet isian tanggal dan jam masuk (p_masuk). Kosong = sekarang. Nggak boleh lewat dari sekarang.
--      Masuk_pada unit, waktu pergerakan masuk, dan biaya ABF ikut tanggal ini.
--   2. Ambil stok dapet isian tanggal dan jam keluar (p_keluar). Kosong = sekarang. Nggak boleh lewat dari sekarang dan nggak boleh
--      sebelum barangnya masuk. Biaya simpan dihitung dari tanggal masuk sampai tanggal keluar ini.
-- Isi fungsi lainnya sama dengan versi sebelumnya (20261230000200 dan 20261230000100).

-- ============================================================ 1. terima titipan + tanggal masuk
drop function if exists public.terima_titipan(uuid, uuid, uuid, text, numeric, text, boolean, text, uuid, uuid);
drop function if exists public.terima_titipan(uuid, uuid, uuid, text, numeric, text, boolean, text, uuid, uuid, timestamptz);
create function public.terima_titipan(
  p_buyer uuid, p_product uuid, p_grade uuid, p_kondisi text, p_kg numeric,
  p_lokasi text default '', p_perlu_abf boolean default false, p_catatan text default '', p_room uuid default null,
  p_cycle uuid default null, p_masuk timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.buyers;
  prod public.products;
  gr public.grades;
  kode_grade text;
  id_unit uuid;
  abf public.tariff_rules;
  masuk timestamptz := coalesce(p_masuk, now());
begin
  perform private.wajib_izin('gudang.write');
  perform private.valid_kg(p_kg, 'Berat titipan');
  if masuk > now() + interval '5 minutes' then
    raise exception 'Tanggal masuk nggak boleh lewat dari sekarang.' using errcode = 'KT001';
  end if;
  select * into b from public.buyers where id = p_buyer and aktif;
  if not found then
    raise exception 'Pilih pelanggan pemilik titipan.' using errcode = 'KT001';
  end if;
  if p_kondisi not in ('fresh', 'beku') then
    raise exception 'Kondisi harus fresh atau beku.' using errcode = 'KT001';
  end if;
  if p_perlu_abf and p_kondisi <> 'fresh' then
    raise exception 'ABF cuma buat ikan fresh yang dibekukan.' using errcode = 'KT001';
  end if;
  select * into prod from public.products where id = p_product and aktif;
  if not found then
    raise exception 'Pilih produk.' using errcode = 'KT001';
  end if;
  if p_grade is not null then
    select * into gr from public.grades where id = p_grade and aktif;
    if not found then
      raise exception 'Grade nggak dikenal.' using errcode = 'KT001';
    end if;
    kode_grade := gr.kode;
  end if;
  if p_cycle is not null and not exists (select 1 from public.cycles c where c.id = p_cycle and c.status = 'terbuka') then
    raise exception 'Proyeknya nggak ketemu atau udah ditutup.' using errcode = 'KT001';
  end if;

  if p_room is not null then
    perform private.cek_ruangan(p_room, p_kg);
  end if;

  insert into public.storage_units (
    buyer_id, pemilik_nama, product_id, product_nama, grade_id, grade_kode, kondisi, lokasi,
    kg_masuk, sisa_kg, sisa_dasar_masuk, perlu_abf, catatan, room_id, cycle_id, masuk_pada
  ) values (
    b.id, b.nama, prod.id, prod.nama, p_grade, kode_grade, p_kondisi, coalesce(p_lokasi, ''),
    p_kg, p_kg, p_kg, coalesce(p_perlu_abf, false), coalesce(p_catatan, ''), p_room, p_cycle, masuk
  ) returning id into id_unit;

  insert into public.storage_movements (unit_id, jenis, kg, kg_dasar, alasan, waktu)
  values (id_unit, 'masuk', p_kg, p_kg, 'Titipan ' || b.nama, masuk);

  if coalesce(p_perlu_abf, false) then
    abf := private.aturan_tarif('abf', (masuk at time zone 'Asia/Jakarta')::date);
    insert into public.service_charges (unit_id, buyer_id, pemilik_nama, jenis, kg_dasar, tarif_per_kg, jumlah, rincian, masuk_pada)
    values (
      id_unit, b.id, b.nama, 'abf', p_kg, abf.tarif_per_kg, round(p_kg * abf.tarif_per_kg, 2),
      jsonb_build_object('kg_dasar', p_kg, 'tarif_per_kg', abf.tarif_per_kg, 'dikonfirmasi', abf.dikonfirmasi), masuk
    );
  end if;
  return id_unit;
end;
$$;

-- ============================================================ 2. ambil stok + tanggal keluar
drop function if exists public.ambil_stok(uuid, numeric, text);
drop function if exists public.ambil_stok(uuid, numeric, text, timestamptz);
create function public.ambil_stok(p_unit uuid, p_kg numeric, p_alasan text default '', p_keluar timestamptz default null)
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
  sekarang timestamptz := coalesce(p_keluar, now());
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
  if sekarang > now() + interval '5 minutes' then
    raise exception 'Tanggal keluar nggak boleh lewat dari sekarang.' using errcode = 'KT001';
  end if;
  if sekarang < u.masuk_pada then
    raise exception 'Tanggal keluar nggak boleh sebelum barangnya masuk (%).',
      to_char(u.masuk_pada at time zone 'Asia/Jakarta', 'DD-MM-YYYY HH24:MI') using errcode = 'KT001';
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

revoke all on function public.terima_titipan(uuid, uuid, uuid, text, numeric, text, boolean, text, uuid, uuid, timestamptz) from public, anon;
grant execute on function public.terima_titipan(uuid, uuid, uuid, text, numeric, text, boolean, text, uuid, uuid, timestamptz) to authenticated;
revoke all on function public.ambil_stok(uuid, numeric, text, timestamptz) from public, anon;
grant execute on function public.ambil_stok(uuid, numeric, text, timestamptz) to authenticated;

insert into supabase_migrations.schema_migrations (version, name) values
  ('20261230000400', 'tanggal_titipan')
on conflict do nothing;

commit;

-- Cek abis jalan (cuma baca). Harus keluar 2 baris: ambil_stok sama terima_titipan, dua-duanya ada p_keluar / p_masuk.
select proname, pg_get_function_identity_arguments(oid) as isian from pg_proc
where pronamespace = 'public'::regnamespace and proname in ('terima_titipan', 'ambil_stok') order by 1;
notify pgrst, 'reload schema';