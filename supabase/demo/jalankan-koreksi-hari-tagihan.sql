-- Jalanin sekali di Supabase SQL Editor (produksi), SEBELUM push. Isinya sama persis dengan migrasi:
--   20270101000100_koreksi_hari_tagihan: tombol Koreksi hari di tagihan jasa simpan (yg belum masuk invoice).
-- Nggak ngubah data apa pun, cuma nambah fungsi. Satu transaksi, aman dijalanin ulang.

begin;
-- Permintaan tim 1 Jan 2027: jumlah hari di tagihan jasa simpan bisa dikoreksi abis kecatat (contoh: 25 hari harusnya 26).
--   Cuma buat tagihan simpan yg belum masuk invoice. Kalau udah masuk invoice, batalin invoicenya dulu di Penjualan.
--   Jumlah dihitung ulang: berat dasar x tarif x hari baru. Wajib alasan, kecatat di riwayat koreksi titipannya.

create or replace function public.koreksi_hari_tagihan(p_charge uuid, p_hari int, p_alasan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.service_charges;
  jumlah_baru numeric(16,2);
begin
  perform private.wajib_izin('gudang.write');
  perform private.cek_alasan(p_alasan, 'Tulis alasan koreksinya.');
  select * into t from public.service_charges where id = p_charge for update;
  if not found then
    raise exception 'Tagihan nggak ketemu.' using errcode = 'KT001';
  end if;
  if t.jenis <> 'simpan' then
    raise exception 'Cuma tagihan simpan yang harinya bisa dikoreksi.' using errcode = 'KT001';
  end if;
  if t.invoice_id is not null then
    raise exception 'Tagihan % udah masuk invoice. Batalin invoicenya dulu di Penjualan, baru koreksi harinya.', t.kode using errcode = 'KT001';
  end if;
  if p_hari is null or p_hari < 1 or p_hari > 3650 then
    raise exception 'Isi jumlah hari 1 sampai 3650.' using errcode = 'KT001';
  end if;
  if p_hari = t.hari_ditagih then
    raise exception 'Jumlah harinya masih sama (% hari).', p_hari using errcode = 'KT001';
  end if;

  jumlah_baru := round(t.kg_dasar * t.tarif_per_kg * p_hari, 2);
  update public.service_charges
  set hari_ditagih = p_hari, jumlah = jumlah_baru,
      rincian = rincian || jsonb_build_object('hari_ditagih', p_hari, 'jumlah', jumlah_baru, 'hari_dikoreksi', true,
        'hari_sebelum', coalesce((rincian ->> 'hari_sebelum')::int, t.hari_ditagih), 'alasan_koreksi', trim(p_alasan))
  where id = t.id;

  perform private.catat_koreksi('storage_units', t.unit_id, t.kode, p_alasan,
    jsonb_build_object('hari', t.hari_ditagih, 'jumlah', t.jumlah),
    jsonb_build_object('hari', p_hari, 'jumlah', jumlah_baru));
end;
$$;

revoke all on function public.koreksi_hari_tagihan(uuid, int, text) from public, anon;
grant execute on function public.koreksi_hari_tagihan(uuid, int, text) to authenticated;

insert into supabase_migrations.schema_migrations (version, name) values
  ('20270101000100', 'koreksi_hari_tagihan')
on conflict do nothing;

commit;

-- Cek abis jalan (cuma baca). Harus keluar 1 baris: koreksi_hari_tagihan.
select proname, pg_get_function_identity_arguments(oid) as isian from pg_proc
where pronamespace = 'public'::regnamespace and proname = 'koreksi_hari_tagihan';
notify pgrst, 'reload schema';