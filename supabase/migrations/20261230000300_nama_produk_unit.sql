-- 30 Des 2026: komponen hasil udah ganti nama (Toro jeroan jadi Toro/Belly, Tetelan hitam jadi Daging hitam, Tulang jadi
-- Tulang belakang, Tulang iga jadi Iga), tapi unit gudang yg masuk sebelumnya masih nyimpen nama lama di product_nama.
-- Samain nama produk di unit gudang dengan nama produknya sekarang. Cuma nama yg berubah, berat dan riwayat nggak disentuh.
update public.storage_units u
set product_nama = p.nama
from public.products p
where p.id = u.product_id and u.product_nama is distinct from p.nama;
