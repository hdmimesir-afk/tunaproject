-- 30 Des 2026: tanggal masuk titipan dan tanggal keluar pas diambil bisa diisi, biaya simpan ngikut dua tanggal itu.
-- Jalankan: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000451', 'admin45@uji.local');
update public.profiles set role_id = 'super_admin', aktif = true, nama = 'Admin 45' where user_id = '00000000-0000-0000-0000-000000000451';
insert into public.buyers (id, nama) values ('b4500000-0000-0000-0000-000000000001', 'Pemilik titipan 45');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-000000000451", "role": "authenticated", "aal": "aal1"}';

-- ============================================================ tanggal masuk
select lives_ok($$select public.terima_titipan('b4500000-0000-0000-0000-000000000001', (select id from public.products where nama = 'Ikan utuh'), null, 'beku', 10,
  '', false, 'uji45-a', null, null, now() - interval '20 days')$$, 'titipan dicatat belakangan dengan tanggal masuk 20 hari lalu');
select ok((select masuk_pada between now() - interval '20 days 1 minute' and now() - interval '19 days 23 hours' from public.storage_units where catatan = 'uji45-a'),
  'tanggal masuk unit sesuai isian');
select ok((select m.waktu = u.masuk_pada from public.storage_movements m join public.storage_units u on u.id = m.unit_id where u.catatan = 'uji45-a' and m.jenis = 'masuk'),
  'waktu pergerakan masuk ikut tanggal masuk');
select throws_ok($$select public.terima_titipan('b4500000-0000-0000-0000-000000000001', (select id from public.products where nama = 'Ikan utuh'), null, 'beku', 10,
  '', false, 'uji45-x', null, null, now() + interval '1 day')$$, 'KT001', null, 'tanggal masuk besok ditolak');
select lives_ok($$select public.terima_titipan('b4500000-0000-0000-0000-000000000001', (select id from public.products where nama = 'Ikan utuh'), null, 'beku', 10, '', false, 'uji45-b')$$,
  'tanpa tanggal masuk tetap jalan (pakai sekarang)');
select ok((select masuk_pada > now() - interval '1 minute' from public.storage_units where catatan = 'uji45-b'), 'tanpa isian, tanggal masuk = sekarang');

-- ============================================================ tanggal keluar
select lives_ok($$select public.atur_tarif_titipan((select id from public.storage_units where catatan = 'uji45-a'), 100, null)$$, 'tarif simpan titipan Rp100');
select throws_ok($$select public.ambil_stok((select id from public.storage_units where catatan = 'uji45-a'), 10, '', now() - interval '25 days')$$,
  'KT001', null, 'tanggal keluar sebelum masuk ditolak');
select throws_ok($$select public.ambil_stok((select id from public.storage_units where catatan = 'uji45-a'), 10, '', now() + interval '1 day')$$,
  'KT001', null, 'tanggal keluar besok ditolak');
select lives_ok($$select public.ambil_stok((select id from public.storage_units where catatan = 'uji45-a'), 10, '', now() - interval '5 days')$$,
  'titipan keluar 5 hari lalu');
select is((select hari_ditagih::text || ':' || jumlah::text from public.service_charges where unit_id = (select id from public.storage_units where catatan = 'uji45-a') and jenis = 'simpan'),
  '15:15000.00', 'biaya simpan dihitung dari tanggal masuk sampai tanggal keluar: 10 kg x Rp100 x 15 hari');

select * from finish();
rollback;
