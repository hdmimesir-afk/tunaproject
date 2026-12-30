-- Jalanin sekali di Supabase SQL Editor (produksi), SEBELUM push. Isinya sama persis dengan migrasi:
--   20261230000200_kapasitas_peringatan: titipan nggak ditolak lagi kalau total isi gudang lewat kapasitas (cuma peringatan di layar).
-- Syarat: bundel tarif titip dan jasa ABF (30 Des) udah dijalanin. Satu transaksi, aman dijalanin ulang.

begin;
-- Laporan tim 30 Des 2026: titipan baru ditolak "Kapasitas gudang nggak cukup" padahal yg menuhin gudang hasil jasa produksi
-- pelanggan (CV DUS), dan angka kapasitas ruangan masih sementara. Keputusan: kapasitas total gudang jadi peringatan di layar,
-- bukan penghalang. Terima titipan dan koreksi titipan nggak lagi nolak kalau total isi gudang lewat kapasitas.
-- Kapasitas per ruangan (kalau ruangannya dipilih) tetap dicek, soalnya itu ruangan yg dipilih sendiri.
-- Isi fungsi lainnya sama persis dengan versi sebelumnya (20261117000100 dan 20261123000800).

create or replace function public.terima_titipan(
  p_buyer uuid, p_product uuid, p_grade uuid, p_kondisi text, p_kg numeric,
  p_lokasi text default '', p_perlu_abf boolean default false, p_catatan text default '', p_room uuid default null,
  p_cycle uuid default null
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
begin
  perform private.wajib_izin('gudang.write');
  perform private.valid_kg(p_kg, 'Berat titipan');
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
    kg_masuk, sisa_kg, sisa_dasar_masuk, perlu_abf, catatan, room_id, cycle_id
  ) values (
    b.id, b.nama, prod.id, prod.nama, p_grade, kode_grade, p_kondisi, coalesce(p_lokasi, ''),
    p_kg, p_kg, p_kg, coalesce(p_perlu_abf, false), coalesce(p_catatan, ''), p_room, p_cycle
  ) returning id into id_unit;

  insert into public.storage_movements (unit_id, jenis, kg, kg_dasar, alasan)
  values (id_unit, 'masuk', p_kg, p_kg, 'Titipan ' || b.nama);

  if coalesce(p_perlu_abf, false) then
    abf := private.aturan_tarif('abf', current_date);
    insert into public.service_charges (unit_id, buyer_id, pemilik_nama, jenis, kg_dasar, tarif_per_kg, jumlah, rincian, masuk_pada)
    values (
      id_unit, b.id, b.nama, 'abf', p_kg, abf.tarif_per_kg, round(p_kg * abf.tarif_per_kg, 2),
      jsonb_build_object('kg_dasar', p_kg, 'tarif_per_kg', abf.tarif_per_kg, 'dikonfirmasi', abf.dikonfirmasi), now()
    );
  end if;
  return id_unit;
end;
$$;

create or replace function public.koreksi_titipan(
  p_unit uuid, p_buyer uuid, p_product uuid, p_grade uuid, p_kondisi text, p_kg_masuk numeric, p_cycle uuid, p_catatan text, p_alasan text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  u public.storage_units;
  b public.buyers;
  prod public.products;
  kode_grade text;
  keluar numeric(12,3);
  selisih numeric(12,3);
  ada_tagihan boolean;
  abf_ditagih boolean;
begin
  perform private.wajib_izin('gudang.write');
  perform private.cek_alasan(p_alasan, 'Tulis alasan koreksinya.');
  select * into u from public.storage_units where id = p_unit for update;
  if not found or u.buyer_id is null then
    raise exception 'Titipan nggak ketemu.' using errcode = 'KT001';
  end if;
  perform private.valid_kg(p_kg_masuk, 'Berat masuk');
  select * into b from public.buyers where id = p_buyer;
  if not found then
    raise exception 'Pilih pelanggan pemilik titipan.' using errcode = 'KT001';
  end if;
  select * into prod from public.products where id = p_product;
  if not found then
    raise exception 'Pilih produk.' using errcode = 'KT001';
  end if;
  if p_kondisi not in ('fresh', 'beku') then
    raise exception 'Kondisi harus fresh atau beku.' using errcode = 'KT001';
  end if;
  if u.perlu_abf and p_kondisi <> 'fresh' then
    raise exception 'Titipan ini masuk ABF, jadi kondisinya tetap fresh.' using errcode = 'KT001';
  end if;
  if p_grade is not null then
    select g.kode into kode_grade from public.grades g where g.id = p_grade;
    if kode_grade is null then
      raise exception 'Grade nggak dikenal.' using errcode = 'KT001';
    end if;
  end if;
  if p_cycle is not null and p_cycle is distinct from u.cycle_id
     and not exists (select 1 from public.cycles c where c.id = p_cycle and c.status = 'terbuka') then
    raise exception 'Proyeknya nggak ketemu atau udah ditutup.' using errcode = 'KT001';
  end if;

  ada_tagihan := exists (select 1 from public.service_charges where unit_id = u.id and jenis <> 'abf');
  abf_ditagih := exists (select 1 from public.service_charges where unit_id = u.id and jenis = 'abf' and invoice_id is not null);
  if p_buyer <> u.buyer_id and (ada_tagihan or abf_ditagih) then
    raise exception 'Titipan % udah ada tagihannya, jadi pemiliknya nggak bisa diganti.', u.kode using errcode = 'KT001';
  end if;

  keluar := u.kg_masuk - u.sisa_kg;
  selisih := round(p_kg_masuk, 3) - u.kg_masuk;
  if p_kg_masuk < keluar then
    raise exception 'Titipan % udah keluar % kg, jadi berat masuknya nggak bisa kurang dari itu.', u.kode, trim_scale(keluar)::text using errcode = 'KT001';
  end if;
  if selisih <> 0 and abf_ditagih then
    raise exception 'Biaya ABF titipan % udah ditagih, jadi beratnya nggak bisa diubah.', u.kode using errcode = 'KT001';
  end if;
  if selisih > 0 and u.room_id is not null then
    perform private.cek_ruangan(u.room_id, selisih);
  end if;

  update public.storage_units
  set buyer_id = b.id, pemilik_nama = b.nama, product_id = prod.id, product_nama = prod.nama, grade_id = p_grade, grade_kode = kode_grade,
      kondisi = p_kondisi, kg_masuk = round(p_kg_masuk, 3), sisa_kg = sisa_kg + selisih, sisa_dasar_masuk = greatest(sisa_dasar_masuk + selisih, 0),
      status = case when sisa_kg + selisih > 0 then 'aktif' else 'habis' end, cycle_id = p_cycle, catatan = coalesce(trim(p_catatan), '')
  where id = u.id;
  if selisih <> 0 then
    insert into public.storage_movements (unit_id, jenis, kg, kg_dasar, alasan)
    values (u.id, 'koreksi', selisih, selisih, 'Koreksi titipan: ' || trim(p_alasan));
  end if;
  -- Biaya ABF yg belum ditagih ikut pemilik dan berat baru.
  update public.service_charges
  set buyer_id = b.id, pemilik_nama = b.nama, kg_dasar = round(p_kg_masuk, 3), jumlah = round(round(p_kg_masuk, 3) * tarif_per_kg, 2)
  where unit_id = u.id and jenis = 'abf' and invoice_id is null;

  perform private.catat_koreksi('storage_units', u.id, u.kode, p_alasan,
    jsonb_build_object('pemilik', u.pemilik_nama, 'produk', u.product_nama, 'grade', u.grade_kode, 'kondisi', u.kondisi, 'kg', u.kg_masuk, 'cycle_id', u.cycle_id, 'catatan', u.catatan),
    jsonb_build_object('pemilik', b.nama, 'produk', prod.nama, 'grade', kode_grade, 'kondisi', p_kondisi, 'kg', round(p_kg_masuk, 3), 'cycle_id', p_cycle, 'catatan', coalesce(trim(p_catatan), '')));
end;
$$;

insert into supabase_migrations.schema_migrations (version, name) values
  ('20261230000200', 'kapasitas_peringatan')
on conflict do nothing;

commit;

-- Cek abis jalan (cuma baca).
-- 1) Harus keluar false: terima titipan udah nggak ngecek total kapasitas gudang.
select prosrc like '%kapasitas_total%' as masih_cek_kapasitas from pg_proc where proname = 'terima_titipan' and pronamespace = 'public'::regnamespace;
-- 2) Isi gudang sekarang vs kapasitas (buat liat seberapa lewat).
select kapasitas_kg, isi_sendiri_kg, isi_titipan_kg from public.v_gudang_isi;
notify pgrst, 'reload schema';