-- 30 Des 2026: tarif simpan dan harga ABF per titipan, invoice Jasa ABF terpisah, komponen hasil 11 jenis, produk Ikan utuh.
-- Jalankan: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000441', 'admin44@uji.local'),
  ('00000000-0000-0000-0000-000000000442', 'petugas44@uji.local');
update public.profiles set role_id = 'super_admin', aktif = true, nama = 'Admin 44' where user_id = '00000000-0000-0000-0000-000000000441';
update public.profiles set role_id = 'finance', aktif = true, nama = 'Finance 44' where user_id = '00000000-0000-0000-0000-000000000442';
insert into public.buyers (id, nama, tempo_hari) values ('b4400000-0000-0000-0000-000000000001', 'Pemilik titipan 44', 10);

-- ============================================================ komponen dan produk
select results_eq($$select nama from public.component_categories where komponen = 'hasil_samping' and aktif order by urutan$$,
  $$values ('Rahang'::text), ('Toro/Belly'), ('Tetelan merah'), ('Daging hitam'), ('Tetelan coklat'), ('Tulang belakang'),
    ('Kepala tanpa rahang'), ('Ekor'), ('Sirip'), ('Iga'), ('Kulit')$$, '11 jenis hasil samping sesuai urutan tim');
select results_eq($$select private.kelompok_samping(n) from unnest(array['Toro/Belly', 'Daging hitam', 'Tulang belakang', 'Iga', 'Kepala tanpa rahang', 'Toro jeroan']) n$$,
  $$values ('toro'::text), ('tetelan_hitam'), ('limbah'), ('limbah'), ('limbah'), ('toro')$$, 'nama baru dan lama masuk kelompok tarif jasa');
select ok(exists (select 1 from public.products where nama = 'Ikan utuh' and kelompok = 'utuh' and aktif), 'produk Ikan utuh ada');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000441", "role": "authenticated", "aal": "aal1"}';

-- ============================================================ terima titipan + tarif
select lives_ok($$select public.terima_titipan('b4400000-0000-0000-0000-000000000001', (select id from public.products where nama = 'Ikan utuh'), null, 'fresh', 100, '', true, 'uji44-a')$$,
  'titipan ikan utuh masuk ABF diterima');
select lives_ok($$select public.atur_tarif_titipan((select id from public.storage_units where catatan = 'uji44-a'), 80, 4000)$$, 'tarif titipan pertama diisi tanpa alasan');
select results_eq($$select tarif_simpan::numeric, tarif_abf::numeric from public.storage_units where catatan = 'uji44-a'$$,
  $$values (80::numeric, 4000::numeric)$$, 'tarif simpan dan ABF kesimpan di titipan');
select results_eq($$select tarif_per_kg::numeric, jumlah::numeric from public.service_charges where unit_id = (select id from public.storage_units where catatan = 'uji44-a') and jenis = 'abf'$$,
  $$values (4000::numeric, 400000::numeric)$$, 'biaya ABF ikut harga titipan (100 kg x 4.000)');
select is((select count(*)::int from public.koreksi_data where tabel = 'storage_units'), 0, 'isi tarif pertama nggak kecatat koreksi');

select throws_ok($$select public.atur_tarif_titipan((select id from public.storage_units where catatan = 'uji44-a'), 90, null)$$,
  'KT001', 'Tulis alasan ganti tarifnya.', 'ganti tarif wajib alasan');
select throws_ok($$select public.atur_tarif_titipan((select id from public.storage_units where catatan = 'uji44-a'), -1, null, 'x')$$,
  'KT001', null, 'tarif minus ditolak');
select lives_ok($$select public.atur_tarif_titipan((select id from public.storage_units where catatan = 'uji44-a'), 90, 3500, 'harga langganan')$$, 'ganti tarif pakai alasan');
select is((select jumlah::numeric from public.service_charges where unit_id = (select id from public.storage_units where catatan = 'uji44-a') and jenis = 'abf'), 350000::numeric,
  'biaya ABF yg belum ditagih dihitung ulang');
select is((select count(*)::int from public.koreksi_data where tabel = 'storage_units' and alasan = 'harga langganan'), 1, 'ganti tarif kecatat');

-- Barang keluar: tagihan simpan pakai tarif titipan (90), minimal 10 hari.
select lives_ok($$select public.ambil_stok((select id from public.storage_units where catatan = 'uji44-a'), 100)$$, 'titipan keluar semua');
select results_eq($$select tarif_per_kg::numeric, hari_ditagih, jumlah::numeric from public.service_charges where unit_id = (select id from public.storage_units where catatan = 'uji44-a') and jenis = 'simpan'$$,
  $$values (90::numeric, 10, 90000::numeric)$$, 'biaya simpan pakai tarif titipan: 100 kg x 90 x 10 hari');

-- Titipan tanpa tarif sendiri tetap pakai tarif umum.
select lives_ok($$select public.terima_titipan('b4400000-0000-0000-0000-000000000001', (select id from public.products where nama = 'Ikan utuh'), null, 'beku', 10, '', false, 'uji44-b')$$, 'titipan kedua tanpa tarif');
select lives_ok($$select public.ambil_stok((select id from public.storage_units where catatan = 'uji44-b'), 10)$$, 'titipan kedua keluar');
select is((select tarif_per_kg::numeric from public.service_charges where unit_id = (select id from public.storage_units where catatan = 'uji44-b')), 76::numeric, 'tanpa tarif titipan ikut tarif umum 76');

-- ============================================================ invoice Jasa ABF
select throws_ok($$select public.terbitkan_invoice_jasa('b4400000-0000-0000-0000-000000000001', array(select id from public.service_charges where buyer_id = 'b4400000-0000-0000-0000-000000000001'))$$,
  'KT001', null, 'ABF dan simpan nggak boleh dicampur satu invoice');
select lives_ok($$select public.terbitkan_invoice_jasa('b4400000-0000-0000-0000-000000000001', array(select id from public.service_charges where buyer_id = 'b4400000-0000-0000-0000-000000000001' and jenis = 'abf'))$$,
  'invoice ABF terbit');
select results_eq($$select jenis, total::numeric from public.invoices where buyer_id = 'b4400000-0000-0000-0000-000000000001'$$,
  $$values ('jasa_abf'::text, 350000::numeric)$$, 'invoice jenis jasa_abf');
select throws_ok($$select public.atur_tarif_titipan((select id from public.storage_units where catatan = 'uji44-a'), null, 5000, 'telat')$$,
  'KT001', null, 'harga ABF yg udah ditagih nggak bisa diganti');

-- ============================================================ izin dan lini biaya
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000442", "role": "authenticated", "aal": "aal2"}';
select throws_ok($$select public.atur_tarif_titipan((select id from public.storage_units where catatan = 'uji44-b'), 100, null, 'coba')$$, '42501', null, 'finance nggak bisa atur tarif titipan');
reset role;
select ok(pg_get_constraintdef((select oid from pg_constraint where conname = 'expenses_lini_bisnis_check')) like '%abf%', 'biaya bisa masuk lini abf');

select * from finish();
rollback;
