-- 1 Jan 2027: jumlah hari tagihan simpan bisa dikoreksi selama belum masuk invoice.
-- Jalankan: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000461', 'admin46@uji.local'),
  ('00000000-0000-0000-0000-000000000462', 'finance46@uji.local');
update public.profiles set role_id = 'super_admin', aktif = true, nama = 'Admin 46' where user_id = '00000000-0000-0000-0000-000000000461';
update public.profiles set role_id = 'finance', aktif = true, nama = 'Finance 46' where user_id = '00000000-0000-0000-0000-000000000462';
insert into public.buyers (id, nama) values ('b4600000-0000-0000-0000-000000000001', 'Pemilik titipan 46');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000461", "role": "authenticated", "aal": "aal1"}';

select lives_ok($$select public.terima_titipan('b4600000-0000-0000-0000-000000000001', (select id from public.products where nama = 'Ikan utuh'), null, 'beku', 10,
  '', false, 'uji46', null, null, now() - interval '25 days')$$, 'titipan masuk 25 hari lalu');
select lives_ok($$select public.atur_tarif_titipan((select id from public.storage_units where catatan = 'uji46'), 100, null)$$, 'tarif Rp100');
select lives_ok($$select public.ambil_stok((select id from public.storage_units where catatan = 'uji46'), 10)$$, 'titipan keluar, tagihan 25 hari');

select throws_ok($$select public.koreksi_hari_tagihan((select id from public.service_charges where pemilik_nama = 'Pemilik titipan 46'), 26, '')$$,
  'KT001', null, 'tanpa alasan ditolak');
select throws_ok($$select public.koreksi_hari_tagihan((select id from public.service_charges where pemilik_nama = 'Pemilik titipan 46'), 0, 'salah hitung')$$,
  'KT001', null, 'hari 0 ditolak');
select lives_ok($$select public.koreksi_hari_tagihan((select id from public.service_charges where pemilik_nama = 'Pemilik titipan 46'), 26, 'kurang 1 hari')$$,
  'hari dikoreksi jadi 26');
select is((select hari_ditagih::text || ':' || jumlah::text || ':' || (rincian ->> 'hari_sebelum') from public.service_charges where pemilik_nama = 'Pemilik titipan 46'),
  '26:26000.00:25', 'jumlah dihitung ulang 10 kg x Rp100 x 26 hari, hari lama kecatat');
select ok(exists (select 1 from public.koreksi_data where tabel = 'storage_units' and alasan = 'kurang 1 hari' and (sesudah ->> 'hari')::int = 26),
  'koreksi kecatat di riwayat titipan');

select throws_ok($$select public.koreksi_hari_tagihan('00000000-0000-0000-0000-000000000000', 27, 'x')$$,
  null, null, 'tagihan yg nggak ada ditolak');

-- Tagihan ABF nggak punya hari, ditolak.
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000461", "role": "authenticated", "aal": "aal1"}';
select lives_ok($$select public.terima_titipan('b4600000-0000-0000-0000-000000000001', (select id from public.products where nama = 'Ikan utuh'), null, 'fresh', 5, '', true, 'uji46-abf')$$,
  'titipan ABF masuk');
select throws_ok($$select public.koreksi_hari_tagihan((select id from public.service_charges where pemilik_nama = 'Pemilik titipan 46' and jenis = 'abf'), 3, 'x')$$,
  'KT001', null, 'tagihan ABF ditolak');

select * from finish();
rollback;
