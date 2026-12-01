-- 2 Des 2026: tarif dan tagihan jasa produksi cuma buat Finance (izin tarif_jasa.kelola). Jalankan: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000431', 'finance43@uji.local'),
  ('00000000-0000-0000-0000-000000000432', 'produksi43@uji.local'),
  ('00000000-0000-0000-0000-000000000433', 'admin43@uji.local');
update public.profiles set role_id = 'finance', aktif = true, nama = 'Finance 43' where user_id = '00000000-0000-0000-0000-000000000431';
update public.profiles set role_id = 'kepala_produksi', aktif = true, nama = 'Produksi 43' where user_id = '00000000-0000-0000-0000-000000000432';
update public.profiles set role_id = 'super_admin', aktif = true, nama = 'Admin 43' where user_id = '00000000-0000-0000-0000-000000000433';
insert into public.buyers (id, nama, tempo_hari) values ('b4300000-0000-0000-0000-000000000001', 'PT Pemilik 43', 10);
insert into public.cycles (id, ref_po_pembeli, nama, lini_bisnis, pt_id) values
  ('c4300000-0000-0000-0000-000000000001', 'PO-UJI-43', 'Batch 43', 'jasa', 'b4300000-0000-0000-0000-000000000001');
insert into public.productions (id, status, catatan, cycle_id, kg_masuk_pt) values
  ('d4300000-0000-0000-0000-000000000001', 'berjalan', 'uji43', 'c4300000-0000-0000-0000-000000000001', 100);

select is((select count(*)::int from public.role_permissions where aksi = 'tarif_jasa.kelola' and role_id in ('finance', 'super_admin')), 2, 'finance dan super admin dapat izin tarif');
select is((select count(*)::int from public.role_permissions where aksi = 'tarif_jasa.kelola' and role_id = 'kepala_produksi'), 0, 'kepala produksi nggak dapat izin tarif');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000432", "role": "authenticated", "aal": "aal1"}';
select is((select count(*)::int from public.tarif_jasa_produksi), 0, 'kepala produksi nggak bisa liat tarif');
select throws_ok($$select public.simpan_tarif_jasa('[{"kelompok": "loin_co", "harga_per_kg": 15000}]'::jsonb)$$, '42501', null, 'kepala produksi nggak bisa ngisi tarif');
select throws_ok($$select count(*) from public.rekap_jasa_produksi()$$, '42501', null, 'kepala produksi nggak bisa liat rekap tagihan jasa');
select lives_ok($$select public.atur_perlakuan_loin('d4300000-0000-0000-0000-000000000001', 'co')$$, 'kepala produksi tetap bisa pilih loin CO atau natural');

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000431", "role": "authenticated", "aal": "aal1"}';
select is(public.simpan_tarif_jasa('[{"kelompok": "loin_co", "harga_per_kg": 15000}, {"kelompok": "rahang", "harga_per_kg": 3000}]'::jsonb), 2, 'finance bisa ngisi tarif');
select is((select count(*)::int from public.tarif_jasa_produksi where harga_per_kg > 0), 2, 'finance bisa liat tarif');
select lives_ok($$select public.simpan_tagihan_jasa_produksi('c4300000-0000-0000-0000-000000000001', '[{"kelompok": "loin_co", "kg": 10, "harga_per_kg": 15000}, {"kelompok": "rahang", "kg": 2, "harga_per_kg": 3000}]'::jsonb)$$,
  'finance bisa bikin tagihan jasa per batch');
select is((select total::numeric from public.rekap_jasa_produksi() where cycle_id = 'c4300000-0000-0000-0000-000000000001'), 156000::numeric, 'total tagihan: 150rb + 6rb');
select is((select count(*)::int from public.koreksi_data where tabel = 'tarif_jasa_produksi'), 2, 'finance bisa liat riwayat tarif');

select * from finish();
rollback;
