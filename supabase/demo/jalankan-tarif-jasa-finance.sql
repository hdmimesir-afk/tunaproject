-- Jalanin sekali di Supabase SQL Editor (produksi), SEBELUM push. Isinya sama persis dengan migrasi:
--   20261202000100_tarif_jasa_finance: tarif dan tagihan jasa produksi cuma bisa diisi Finance (izin tarif_jasa.kelola)
-- Syarat: bundel jalankan-tarif-jasa-produksi.sql udah dijalanin. Satu transaksi, aman dijalanin ulang.

begin;

-- 2 Des 2026 (balasan tim Katalis): harga jasa produksi bersifat rahasia, jadi yg ngisi tarif dan bikin tagihan jasa cuma Finance
-- (Owner dan Super Admin ikut bisa). Admin produksi (kepala produksi) tetap input hasil produksi dan pilih loin CO atau natural,
-- tapi nggak bisa liat atau ngisi tarif. Berat hasil produksi otomatis nyambung ke tagihan yg diisi Finance.
-- Izin baru: tarif_jasa.kelola. Dipakai buat baca dan nulis tarif, rekap tagihan jasa per batch, dan riwayat koreksi tarifnya.

insert into public.role_permissions (role_id, aksi) values
  ('finance', 'tarif_jasa.kelola'),
  ('super_admin', 'tarif_jasa.kelola')
on conflict do nothing;

drop policy if exists "tarif jasa terbaca" on public.tarif_jasa_produksi;
create policy "tarif jasa terbaca" on public.tarif_jasa_produksi for select to authenticated using ((select private.has_permission('tarif_jasa.kelola')));

drop policy if exists "koreksi terbaca" on public.koreksi_data;
create policy "koreksi terbaca" on public.koreksi_data for select to authenticated using (
  case when tabel in ('purchase_orders', 'payments') then (select private.has_permission('pembelian.read'))
       when tabel = 'expenses' then (select private.has_permission('keuangan.read'))
       when tabel in ('sales_orders', 'customer_payments', 'service_items') then (select private.has_permission('penjualan.read'))
       when tabel = 'tarif_jasa_produksi' then (select private.has_permission('tarif_jasa.kelola'))
       when tabel = 'storage_units' then (select private.has_permission('gudang.read'))
       else (select private.has_permission('mutu.read')) or (select private.has_permission('produksi.read')) or (select private.has_permission('pembelian.read'))
  end
);

create or replace function public.simpan_tarif_jasa(p_tarif jsonb, p_alasan text default '')
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  t public.tarif_jasa_produksi;
  n int := 0;
begin
  perform private.wajib_izin('tarif_jasa.kelola');
  if p_tarif is null or jsonb_typeof(p_tarif) <> 'array' then
    raise exception 'Isian tarifnya nggak valid.' using errcode = 'KT001';
  end if;
  for r in select * from jsonb_to_recordset(p_tarif) as x(kelompok text, harga_per_kg numeric) loop
    if r.harga_per_kg is null or r.harga_per_kg < 0 or round(r.harga_per_kg, 2) <> r.harga_per_kg or r.harga_per_kg > 100000000 then
      raise exception 'Tarif per kg harus angka nol atau lebih.' using errcode = 'KT001';
    end if;
    if not exists (select 1 from public.tarif_jasa_produksi where kelompok = r.kelompok) then
      raise exception 'Kelompok hasil % nggak dikenal.', coalesce(r.kelompok, '') using errcode = 'KT001';
    end if;
  end loop;
  if exists (
    select 1 from jsonb_to_recordset(p_tarif) as x(kelompok text, harga_per_kg numeric)
    join public.tarif_jasa_produksi tj on tj.kelompok = x.kelompok
    where tj.harga_per_kg > 0 and tj.harga_per_kg <> x.harga_per_kg
  ) then
    perform private.cek_alasan(p_alasan, 'Ada tarif yg udah keisi diganti. Tulis alasannya, misalnya tarif baru mulai bulan ini.');
  end if;
  for r in select * from jsonb_to_recordset(p_tarif) as x(kelompok text, harga_per_kg numeric) loop
    select * into t from public.tarif_jasa_produksi where kelompok = r.kelompok for update;
    if t.harga_per_kg = r.harga_per_kg then
      continue;
    end if;
    update public.tarif_jasa_produksi set harga_per_kg = r.harga_per_kg where id = t.id;
    perform private.catat_koreksi('tarif_jasa_produksi', t.id, t.nama,
      case when t.harga_per_kg = 0 and length(trim(coalesce(p_alasan, ''))) = 0 then 'Isi tarif awal' else p_alasan end,
      jsonb_build_object('harga_per_kg', t.harga_per_kg), jsonb_build_object('harga_per_kg', r.harga_per_kg));
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function public.rekap_jasa_produksi()
returns table (
  cycle_id uuid, kode text, nama text, status text, pt_id uuid, pt_nama text,
  jumlah_produksi int, produksi_berjalan int, tanggal_awal date,
  berat jsonb, order_id uuid, order_kode text, order_tanggal date, invoice_id uuid, invoice_kode text,
  subtotal numeric, diskon numeric, pajak numeric, total numeric, tagihan jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.wajib_izin('tarif_jasa.kelola');
  return query
  select
    c.id, c.kode, coalesce(c.nama, ''), c.status, c.pt_id, b.nama,
    coalesce(pr.n, 0)::int, coalesce(pr.berjalan, 0)::int, pr.awal,
    coalesce(br.isi, '[]'::jsonb),
    o.id, o.kode, o.tanggal, i.id, i.kode, i.subtotal, i.diskon, i.pajak, i.total,
    coalesce(tl.isi, '[]'::jsonb)
  from public.cycles c
  left join public.buyers b on b.id = c.pt_id
  left join lateral (
    select count(*) as n, count(*) filter (where p.status = 'berjalan') as berjalan, min(p.tanggal) as awal
    from public.productions p where p.cycle_id = c.id
  ) pr on true
  left join lateral (
    select jsonb_agg(jsonb_build_object('kelompok', x.kelompok, 'sumber', x.sumber, 'kg', x.kg) order by x.sumber) as isi
    from private.berat_jasa(c.id) x
  ) br on true
  left join lateral (
    select so.id, so.kode, so.tanggal from public.sales_orders so
    where so.cycle_id = c.id and so.jenis = 'jasa' and so.status <> 'dibatalkan'
      and exists (select 1 from public.sales_service_lines l where l.order_id = so.id and not l.batal and l.kelompok is not null)
    order by so.dibuat_pada desc limit 1
  ) o on true
  left join lateral (
    select iv.id, iv.kode, coalesce(iv.subtotal, iv.total) as subtotal, iv.diskon, iv.pajak, iv.total
    from public.invoices iv where iv.order_id = o.id and iv.status = 'terbit' limit 1
  ) i on true
  left join lateral (
    select jsonb_agg(jsonb_build_object('kelompok', l.kelompok, 'kg', l.kg, 'harga_per_kg', l.harga_per_kg, 'jumlah', l.harga) order by l.urutan) as isi
    from public.sales_service_lines l where l.order_id = o.id and not l.batal and l.kelompok is not null
  ) tl on true
  where c.lini_bisnis = 'jasa'
  order by coalesce(pr.awal, (c.dibuat_pada at time zone 'Asia/Jakarta')::date), c.kode;
end;
$$;

create or replace function public.simpan_tagihan_jasa_produksi(p_cycle uuid, p_baris jsonb, p_tanggal date default null, p_alasan text default '')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.cycles;
  b public.buyers;
  o public.sales_orders;
  t public.tarif_jasa_produksi;
  r record;
  id_o uuid;
  ada boolean;
  jumlah numeric(16,2);
  n int := 0;
  sebelum jsonb := '[]'::jsonb;
  sesudah jsonb := '[]'::jsonb;
begin
  perform private.wajib_izin('tarif_jasa.kelola');
  select * into c from public.cycles where id = p_cycle for update;
  if not found or c.lini_bisnis is distinct from 'jasa' then
    raise exception 'Proyek jasa nggak ketemu.' using errcode = 'KT001';
  end if;
  select * into b from public.buyers where id = c.pt_id;
  if not found then
    raise exception 'Proyek % belum punya PT pemilik ikan. Isi dulu lewat koreksi produksinya.', c.kode using errcode = 'KT001';
  end if;
  if p_baris is null or jsonb_typeof(p_baris) <> 'array' then
    raise exception 'Isian tagihannya nggak valid.' using errcode = 'KT001';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_baris) as x(kelompok text, kg numeric, harga_per_kg numeric)
    where coalesce(x.kg, 0) > 0 group by x.kelompok having count(*) > 1
  ) then
    raise exception 'Satu kelompok hasil cuma boleh sekali.' using errcode = 'KT001';
  end if;

  select so.* into o from public.sales_orders so
  where so.cycle_id = c.id and so.jenis = 'jasa' and so.status <> 'dibatalkan'
    and exists (select 1 from public.sales_service_lines l where l.order_id = so.id and not l.batal and l.kelompok is not null)
  order by so.dibuat_pada desc limit 1
  for update;
  ada := found;

  if ada then
    perform private.cek_alasan(p_alasan, 'Tagihan batch ini udah ada. Tulis alasan koreksinya.');
    select coalesce(jsonb_agg(jsonb_build_object('kelompok', kelompok, 'kg', kg, 'harga_per_kg', harga_per_kg, 'jumlah', harga) order by urutan), '[]'::jsonb) into sebelum
    from public.sales_service_lines where order_id = o.id and not batal;
    update public.sales_service_lines set batal = true where order_id = o.id and not batal;
    id_o := o.id;
  else
    insert into public.sales_orders (jenis, buyer_id, buyer_nama, cycle_id, tanggal, tempo_hari, catatan)
    values ('jasa', b.id, b.nama, c.id, coalesce(p_tanggal, (now() at time zone 'Asia/Jakarta')::date), b.tempo_hari,
            'Tagihan jasa produksi ' || coalesce(nullif(trim(c.nama), ''), c.kode))
    returning id into id_o;
  end if;

  for r in select * from jsonb_to_recordset(p_baris) as x(kelompok text, kg numeric, harga_per_kg numeric) loop
    if coalesce(r.kg, 0) = 0 then
      continue;
    end if;
    select * into t from public.tarif_jasa_produksi where kelompok = r.kelompok;
    if not found then
      raise exception 'Kelompok hasil % nggak dikenal.', coalesce(r.kelompok, '') using errcode = 'KT001';
    end if;
    perform private.valid_kg(r.kg, 'Berat ' || t.nama);
    if r.harga_per_kg is null or r.harga_per_kg <= 0 or round(r.harga_per_kg, 2) <> r.harga_per_kg then
      raise exception 'Tarif % belum diisi. Isi dulu tarif per kg-nya.', t.nama using errcode = 'KT001';
    end if;
    jumlah := round(round(r.kg, 3) * r.harga_per_kg, 2);
    if jumlah <= 0 then
      raise exception 'Tagihan % jadi nol. Cek berat sama tarifnya.', t.nama using errcode = 'KT001';
    end if;
    insert into public.sales_service_lines (order_id, keterangan, harga, urutan, kelompok, kg, harga_per_kg)
    values (id_o, t.nama, jumlah, t.urutan, t.kelompok, round(r.kg, 3), r.harga_per_kg);
    sesudah := sesudah || jsonb_build_array(jsonb_build_object('kelompok', t.kelompok, 'kg', round(r.kg, 3), 'harga_per_kg', r.harga_per_kg, 'jumlah', jumlah));
    n := n + 1;
  end loop;
  if n = 0 then
    raise exception 'Isi minimal satu kelompok hasil yg ada beratnya.' using errcode = 'KT001';
  end if;

  if ada then
    update public.sales_orders set tanggal = coalesce(p_tanggal, o.tanggal) where id = o.id;
    if exists (select 1 from public.invoices where order_id = o.id and status = 'terbit') then
      perform private.hitung_ulang_invoice(o.id);
    else
      perform public.terbitkan_invoice(o.id);
    end if;
    perform private.catat_koreksi('sales_orders', o.id, o.kode, p_alasan,
      jsonb_build_object('tanggal', o.tanggal, 'baris', sebelum),
      jsonb_build_object('tanggal', coalesce(p_tanggal, o.tanggal), 'baris', sesudah));
  else
    perform public.terbitkan_invoice(id_o);
  end if;
  return id_o;
end;
$$;

insert into supabase_migrations.schema_migrations (version, name) values
  ('20261202000100', 'tarif_jasa_finance')
on conflict do nothing;

commit;

-- Cek abis jalan (cuma baca): harus keluar finance dan super_admin.
select role_id, aksi from public.role_permissions where aksi = 'tarif_jasa.kelola' order by role_id;
notify pgrst, 'reload schema';
