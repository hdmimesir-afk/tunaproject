-- 1 Des 2026: tarif jasa produksi per kg, loin CO/natural per produksi, tagihan per batch. Jalankan: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000421', 'admin42@uji.local'),
  ('00000000-0000-0000-0000-000000000422', 'petugas42@uji.local');
update public.profiles set role_id = 'super_admin', aktif = true, nama = 'Admin 42' where user_id = '00000000-0000-0000-0000-000000000421';
update public.profiles set role_id = 'petugas_lapangan', aktif = true, nama = 'Petugas 42' where user_id = '00000000-0000-0000-0000-000000000422';
insert into public.buyers (id, nama, tempo_hari) values ('b4200000-0000-0000-0000-000000000001', 'PT Pemilik 42', 10);
insert into public.cycles (id, ref_po_pembeli, nama, lini_bisnis, pt_id) values
  ('c4200000-0000-0000-0000-000000000001', 'PO-UJI-42', 'Batch 42', 'jasa', 'b4200000-0000-0000-0000-000000000001'),
  ('c4200000-0000-0000-0000-000000000002', 'PO-UJI-42B', 'Jual 42', 'jual', null);
insert into public.component_categories (nama, komponen, urutan) values ('Tetelan merah', 'hasil_samping', 90)
  on conflict do nothing;
insert into public.productions (id, status, catatan, cycle_id, kg_masuk_pt, limbah_kg) values
  ('d4200000-0000-0000-0000-000000000001', 'berjalan', 'uji42-a', 'c4200000-0000-0000-0000-000000000001', 300, 30),
  ('d4200000-0000-0000-0000-000000000002', 'berjalan', 'uji42-b', 'c4200000-0000-0000-0000-000000000001', 100, null);
insert into public.production_loin_totals (production_id, grade_id, kg) values
  ('d4200000-0000-0000-0000-000000000001', (select id from public.grades where kode = 'A-SO'), 100),
  ('d4200000-0000-0000-0000-000000000002', (select id from public.grades where kode = 'A-SO'), 50);
insert into public.production_components (production_id, category_id, kg) values
  ('d4200000-0000-0000-0000-000000000001', (select id from public.component_categories where nama = 'Rahang'), 10),
  ('d4200000-0000-0000-0000-000000000001', (select id from public.component_categories where nama = 'Toro/Belly'), 5),
  ('d4200000-0000-0000-0000-000000000001', (select id from public.component_categories where nama = 'Kepala tanpa rahang'), 20),
  ('d4200000-0000-0000-0000-000000000001', (select id from public.component_categories where lower(nama) = 'daging kerok'), 3),
  ('d4200000-0000-0000-0000-000000000002', (select id from public.component_categories where nama = 'Tetelan merah'), 4);

select is((select count(*)::int from public.tarif_jasa_produksi where harga_per_kg = 0), 7, '7 kelompok tarif, awalnya nol');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000422", "role": "authenticated", "aal": "aal1"}';
select throws_ok($$select public.simpan_tarif_jasa('[{"kelompok": "loin_co", "harga_per_kg": 15000}]'::jsonb)$$, '42501', null, 'petugas nggak bisa ngisi tarif');
select throws_ok($$select public.simpan_tagihan_jasa_produksi('c4200000-0000-0000-0000-000000000001', '[]'::jsonb)$$, '42501', null, 'petugas nggak bisa bikin tagihan');

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000421", "role": "authenticated", "aal": "aal1"}';
-- ============================================================ tarif
select throws_ok($$select public.simpan_tarif_jasa('[{"kelompok": "loin_co", "harga_per_kg": -1}]'::jsonb)$$, 'KT001', null, 'tarif minus ditolak');
select throws_ok($$select public.simpan_tarif_jasa('[{"kelompok": "ikan_lain", "harga_per_kg": 100}]'::jsonb)$$, 'KT001', null, 'kelompok asing ditolak');
select is(public.simpan_tarif_jasa('[
  {"kelompok": "loin_co", "harga_per_kg": 15000}, {"kelompok": "loin_natural", "harga_per_kg": 12000}, {"kelompok": "rahang", "harga_per_kg": 3000},
  {"kelompok": "toro", "harga_per_kg": 8000}, {"kelompok": "tetelan_merah", "harga_per_kg": 2000}, {"kelompok": "tetelan_hitam", "harga_per_kg": 1500},
  {"kelompok": "limbah", "harga_per_kg": 500}]'::jsonb), 7, 'isi tarif awal tanpa alasan');
select is((select count(*)::int from public.koreksi_data where tabel = 'tarif_jasa_produksi' and alasan = 'Isi tarif awal'), 7, 'isi awal kecatat');
select throws_ok($$select public.simpan_tarif_jasa('[{"kelompok": "loin_co", "harga_per_kg": 16000}]'::jsonb)$$, 'KT001', null, 'ganti tarif yg udah keisi wajib alasan');
select is(public.simpan_tarif_jasa('[{"kelompok": "loin_co", "harga_per_kg": 16000}, {"kelompok": "rahang", "harga_per_kg": 3000}]'::jsonb, 'tarif Desember'), 1,
  'cuma yg berubah yg disimpan');
select results_eq($$select (sebelum ->> 'harga_per_kg')::numeric, (sesudah ->> 'harga_per_kg')::numeric from public.koreksi_data where tabel = 'tarif_jasa_produksi' and alasan = 'tarif Desember'$$,
  $$values (15000::numeric, 16000::numeric)$$, 'koreksi tarif kecatat sebelum sesudahnya');

-- ============================================================ CO / natural
select throws_ok($$select public.atur_perlakuan_loin('d4200000-0000-0000-0000-000000000001', 'beku')$$, 'KT001', null, 'perlakuan selain CO/natural ditolak');
select lives_ok($$select public.atur_perlakuan_loin('d4200000-0000-0000-0000-000000000001', 'co')$$, 'produksi A dicatat CO');
select is((select perlakuan_loin from public.v_productions where id = 'd4200000-0000-0000-0000-000000000001'), 'co', 'kelihatan di v_productions');
select ok(exists (select 1 from public.koreksi_data where tabel = 'productions' and ref_id = 'd4200000-0000-0000-0000-000000000001' and alasan = 'Loin dicatat CO'), 'ganti perlakuan kecatat');

-- ============================================================ rekap berat
select results_eq($$
  select x.kelompok, sum(x.kg)::numeric from public.rekap_jasa_produksi() r, jsonb_to_recordset(r.berat) as x(kelompok text, sumber text, kg numeric)
  where r.cycle_id = 'c4200000-0000-0000-0000-000000000001' and x.kelompok is not null group by x.kelompok order by x.kelompok$$,
  $$values ('limbah'::text, 50::numeric), ('loin_co', 100), ('loin_natural', 50), ('rahang', 10), ('tetelan_merah', 4), ('toro', 5)$$,
  'berat per kelompok: loin ikut CO/natural, limbah = limbah total + kepala');
select is((select x.sumber from public.rekap_jasa_produksi() r, jsonb_to_recordset(r.berat) as x(kelompok text, sumber text, kg numeric)
  where r.cycle_id = 'c4200000-0000-0000-0000-000000000001' and x.kelompok is null), 'Daging kerok', 'hasil samping yg nggak cocok kelompok kelihatan, nggak ditagih');
select is((select count(*)::int from public.rekap_jasa_produksi() where cycle_id = 'c4200000-0000-0000-0000-000000000002'), 0, 'proyek jual nggak masuk rekap jasa');

-- ============================================================ tagihan
select throws_ok($$select public.simpan_tagihan_jasa_produksi('c4200000-0000-0000-0000-000000000002', '[{"kelompok": "toro", "kg": 1, "harga_per_kg": 1}]'::jsonb)$$,
  'KT001', null, 'proyek bukan jasa ditolak');
select throws_ok($$select public.simpan_tagihan_jasa_produksi('c4200000-0000-0000-0000-000000000001', '[{"kelompok": "toro", "kg": 5, "harga_per_kg": 1}, {"kelompok": "toro", "kg": 1, "harga_per_kg": 1}]'::jsonb)$$,
  'KT001', null, 'kelompok dobel ditolak');
select throws_ok($$select public.simpan_tagihan_jasa_produksi('c4200000-0000-0000-0000-000000000001', '[{"kelompok": "toro", "kg": 5, "harga_per_kg": 0}]'::jsonb)$$,
  'KT001', null, 'tarif nol ditolak');
select lives_ok($$select public.simpan_tagihan_jasa_produksi('c4200000-0000-0000-0000-000000000001', '[
  {"kelompok": "loin_co", "kg": 100, "harga_per_kg": 16000}, {"kelompok": "loin_natural", "kg": 50, "harga_per_kg": 12000},
  {"kelompok": "rahang", "kg": 10, "harga_per_kg": 3000}, {"kelompok": "toro", "kg": 5, "harga_per_kg": 8000},
  {"kelompok": "limbah", "kg": 50, "harga_per_kg": 500}, {"kelompok": "tetelan_hitam", "kg": 0, "harga_per_kg": 1500}]'::jsonb)$$, 'tagihan batch dibikin');
select results_eq($$select i.jenis, i.buyer_nama, i.total::numeric, o.status from public.invoices i join public.sales_orders o on o.id = i.order_id
  where o.cycle_id = 'c4200000-0000-0000-0000-000000000001'$$,
  $$values ('jasa_produksi'::text, 'PT Pemilik 42'::text, 2295000::numeric, 'terkirim'::text)$$, 'invoice jasa langsung terbit ke pemilik ikan: 1,6jt + 600rb + 30rb + 40rb + 25rb');
select is((select (i.baris -> 0 ->> 'kg')::numeric from public.invoices i join public.sales_orders o on o.id = i.order_id where o.cycle_id = 'c4200000-0000-0000-0000-000000000001'),
  100::numeric, 'baris invoice bawa kg');
select is((select pendapatan_total::numeric from public.v_laba_rugi_siklus where cycle_id = 'c4200000-0000-0000-0000-000000000001'), 2295000::numeric, 'masuk pendapatan batch');
select throws_ok($$select public.koreksi_pesanan_jasa((select id from public.sales_orders where cycle_id = 'c4200000-0000-0000-0000-000000000001'), null, null,
  '[{"keterangan": "x", "harga": 1}]'::jsonb, 'coba')$$, 'KT001', null, 'tagihan per kg nggak bisa dikoreksi lewat form jasa biasa');

-- Koreksi tagihan: wajib alasan, invoice dihitung ulang.
select throws_ok($$select public.simpan_tagihan_jasa_produksi('c4200000-0000-0000-0000-000000000001', '[{"kelompok": "loin_co", "kg": 90, "harga_per_kg": 16000}]'::jsonb)$$,
  'KT001', null, 'perbarui tagihan wajib alasan');
select lives_ok($$select public.simpan_tagihan_jasa_produksi('c4200000-0000-0000-0000-000000000001', '[
  {"kelompok": "loin_co", "kg": 90, "harga_per_kg": 16000}, {"kelompok": "loin_natural", "kg": 50, "harga_per_kg": 12000},
  {"kelompok": "rahang", "kg": 10, "harga_per_kg": 3000}, {"kelompok": "toro", "kg": 5, "harga_per_kg": 8000},
  {"kelompok": "limbah", "kg": 50, "harga_per_kg": 500}]'::jsonb, null, 'loin CO salah timbang')$$, 'tagihan dikoreksi');
select results_eq($$select r.total::numeric, jsonb_array_length(r.tagihan) from public.rekap_jasa_produksi() r where r.cycle_id = 'c4200000-0000-0000-0000-000000000001'$$,
  $$values (2135000::numeric, 5)$$, 'invoice dihitung ulang, rekap nampilin isi tagihan baru');
select ok(exists (select 1 from public.koreksi_data where tabel = 'sales_orders' and alasan = 'loin CO salah timbang'), 'koreksi tagihan kecatat');

select * from finish();
rollback;
