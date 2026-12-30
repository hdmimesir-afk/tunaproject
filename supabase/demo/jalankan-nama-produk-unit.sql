-- Jalanin sekali di Supabase SQL Editor (produksi), SEBELUM push. Isinya sama persis dengan migrasi:
--   20261230000300_nama_produk_unit: nama produk di unit gudang (hasil jasa, titipan, stok) disamain dengan nama produk sekarang.
-- Syarat: bundel kapasitas peringatan (30 Des) udah dijalanin. Satu transaksi, aman dijalanin ulang.

-- Cek sebelum jalan (cuma baca): unit yg masih pakai nama lama.
select u.product_nama as nama_lama, p.nama as nama_baru, count(*) as jumlah_unit
from public.storage_units u join public.products p on p.id = u.product_id
where u.product_nama is distinct from p.nama group by 1, 2 order by 1;

begin;
-- 30 Des 2026: komponen hasil udah ganti nama (Toro jeroan jadi Toro/Belly, Tetelan hitam jadi Daging hitam, Tulang jadi
-- Tulang belakang, Tulang iga jadi Iga), tapi unit gudang yg masuk sebelumnya masih nyimpen nama lama di product_nama.
-- Samain nama produk di unit gudang dengan nama produknya sekarang. Cuma nama yg berubah, berat dan riwayat nggak disentuh.
update public.storage_units u
set product_nama = p.nama
from public.products p
where p.id = u.product_id and u.product_nama is distinct from p.nama;

insert into supabase_migrations.schema_migrations (version, name) values
  ('20261230000300', 'nama_produk_unit')
on conflict do nothing;

commit;

-- Cek abis jalan (cuma baca). Harus keluar 0.
select count(*) as masih_nama_lama from public.storage_units u join public.products p on p.id = u.product_id where u.product_nama is distinct from p.nama;
notify pgrst, 'reload schema';