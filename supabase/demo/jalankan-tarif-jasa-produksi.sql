-- Jalanin sekali di Supabase SQL Editor (produksi), SEBELUM push. Isinya sama persis dengan migrasi:
--   20261201000100_tarif_jasa_produksi: tarif jasa produksi per kg, loin CO/natural per produksi, tagihan jasa per batch
-- Satu transaksi: kalau ada yg gagal, nggak ada yg berubah. Aman dijalanin ulang.

begin;

-- 1 Des 2026 (permintaan tim Katalis lewat mas Bisma): tarif jasa produksi per kg buat 7 kelompok hasil, biar tagihan ke
-- pemilik ikan dan pendapatan per batch jasa produksi langsung kehitung.
--   1. Tarif per kg (Rp) per kelompok: Loin CO, Loin natural, Rahang, Toro, Tetelan merah, Tetelan hitam, Sisa/Limbah.
--      Ganti tarif yg udah keisi wajib alasan dan kecatat di riwayat koreksi.
--   2. Loin CO atau natural dipilih per produksi (semua loin di produksi itu masuk kelompok yg dipilih).
--   3. Berat tiap kelompok per batch (proyek jasa) diambil otomatis dari hasil produksi sesuai nama jenis hasil samping.
--      Sisa/Limbah = limbah total + kepala, tulang, ekor, kulit, sirip. Pas bikin tagihan kg-nya masih bisa dikoreksi.
--   4. Tagihan per batch jadi pesanan jasa yg langsung ditagih (invoice jasa produksi), jadi otomatis masuk pendapatan
--      lini jasa dan laba rugi proyeknya. Koreksi tagihan wajib alasan, invoice dihitung ulang.

-- ============================================================ catatan koreksi
alter table public.koreksi_data drop constraint koreksi_data_tabel_check;
alter table public.koreksi_data add constraint koreksi_data_tabel_check
  check (tabel in ('lots', 'purchase_orders', 'payments', 'productions', 'cycles', 'expenses', 'sales_orders', 'customer_payments', 'storage_units', 'service_items', 'tarif_jasa_produksi'));
drop policy "koreksi terbaca" on public.koreksi_data;
create policy "koreksi terbaca" on public.koreksi_data for select to authenticated using (
  case when tabel in ('purchase_orders', 'payments') then (select private.has_permission('pembelian.read'))
       when tabel = 'expenses' then (select private.has_permission('keuangan.read'))
       when tabel in ('sales_orders', 'customer_payments', 'service_items', 'tarif_jasa_produksi') then (select private.has_permission('penjualan.read'))
       when tabel = 'storage_units' then (select private.has_permission('gudang.read'))
       else (select private.has_permission('mutu.read')) or (select private.has_permission('produksi.read')) or (select private.has_permission('pembelian.read'))
  end
);

-- ============================================================ 1. tarif per kg
create table if not exists public.tarif_jasa_produksi (
  id uuid primary key default gen_random_uuid(),
  kelompok text not null unique check (kelompok in ('loin_co', 'loin_natural', 'rahang', 'toro', 'tetelan_merah', 'tetelan_hitam', 'limbah')),
  nama text not null check (length(trim(nama)) between 1 and 60),
  keterangan text not null default '',
  harga_per_kg numeric(16,2) not null default 0 check (harga_per_kg >= 0),
  urutan int not null default 0,
  dibuat_pada timestamptz not null default now(),
  dibuat_oleh uuid default auth.uid(),
  diubah_pada timestamptz not null default now(),
  diubah_oleh uuid
);
do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'tarif_jasa_produksi_jejak') then
    perform private.pasang_aturan_tabel('public.tarif_jasa_produksi');
  end if;
end;
$$;
revoke insert, update on public.tarif_jasa_produksi from authenticated;
drop policy if exists "tarif jasa terbaca" on public.tarif_jasa_produksi;
create policy "tarif jasa terbaca" on public.tarif_jasa_produksi for select to authenticated using ((select private.has_permission('penjualan.read')));

insert into public.tarif_jasa_produksi (kelompok, nama, keterangan, urutan) values
  ('loin_co', 'Loin CO', 'Loin dari produksi yg dicatat CO', 1),
  ('loin_natural', 'Loin natural', 'Loin dari produksi yg dicatat natural', 2),
  ('rahang', 'Rahang', '', 3),
  ('toro', 'Toro', '', 4),
  ('tetelan_merah', 'Tetelan merah', '', 5),
  ('tetelan_hitam', 'Tetelan hitam', '', 6),
  ('limbah', 'Sisa/Limbah', 'Kepala, tulang, ekor, kulit, sirip, dan limbah total', 7)
on conflict (kelompok) do nothing;

-- Simpan tarif sekaligus. p_tarif: [{"kelompok": "loin_co", "harga_per_kg": 15000}, ...]. Yg nggak berubah dilewatin.
-- Ganti tarif yg udah keisi (lebih dari nol) wajib alasan. Isi pertama kali kecatat juga, alasannya "Isi tarif awal".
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
  perform private.wajib_izin('penjualan.write');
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

-- ============================================================ 2. loin CO atau natural per produksi
alter table public.productions add column if not exists perlakuan_loin text not null default 'natural' check (perlakuan_loin in ('co', 'natural'));

create or replace view public.v_productions with (security_invoker = true) as
select
  p.id, p.kode, p.tanggal, p.status, p.cycle_id, cy.kode as siklus_kode, p.catatan,
  n.masuk_kg, n.loin_kg, n.jumlah_loin, n.samping_kg, n.limbah_kg, n.susut_kg, n.belum_jelas_kg, n.hasil_pct, n.belum_jelas_pct,
  p.penjelasan_selisih, p.selisih_diterima, p.catatan_perbaikan,
  p.selesai_oleh, p.selesai_pada, p.qc_oleh, p.qc_pada, p.owner_oleh, p.owner_pada, p.dibuat_pada,
  p.kg_masuk_pt, cy.nama as proyek_nama, coalesce(cy.lini_bisnis, 'jual') as lini_bisnis, cy.pt_id, b.nama as pt_nama,
  exists (select 1 from public.storage_units u where u.production_id = p.id) as sudah_stok,
  p.jumlah_ekor,
  p.loin_berat_total, p.loin_jumlah_total,
  p.perlakuan_loin
from public.productions p
left join public.cycles cy on cy.id = p.cycle_id
left join public.buyers b on b.id = cy.pt_id
left join public.v_neraca_produksi n on n.production_id = p.id;

-- Bisa diganti kapan aja (cuma nentuin kelompok tarif). Tiap ganti kecatat di riwayat koreksi produksinya.
-- Tagihan yg udah terbit nggak ikut berubah; di rekap tagihan kelihatan beratnya beda, tinggal diperbarui.
create or replace function public.atur_perlakuan_loin(p_production uuid, p_perlakuan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.productions;
begin
  perform private.wajib_izin('produksi.write');
  if p_perlakuan is null or p_perlakuan not in ('co', 'natural') then
    raise exception 'Pilih loin CO atau natural.' using errcode = 'KT001';
  end if;
  p := private.produksi_terkunci(p_production);
  if p.perlakuan_loin = p_perlakuan then
    return;
  end if;
  update public.productions set perlakuan_loin = p_perlakuan where id = p.id;
  perform private.catat_koreksi('productions', p.id, p.kode, 'Loin dicatat ' || case when p_perlakuan = 'co' then 'CO' else 'natural' end,
    jsonb_build_object('perlakuan_loin', p.perlakuan_loin), jsonb_build_object('perlakuan_loin', p_perlakuan));
end;
$$;

-- ============================================================ 3. berat per kelompok per batch
-- Jenis hasil samping masuk kelompok tarif sesuai namanya. Yg nggak cocok (misalnya Daging kerok) nggak ditagih.
create or replace function private.kelompok_samping(p_nama text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case lower(trim(coalesce(p_nama, '')))
    when 'rahang' then 'rahang'
    when 'toro' then 'toro'
    when 'tetelan merah' then 'tetelan_merah'
    when 'tetelan hitam' then 'tetelan_hitam'
    when 'kepala' then 'limbah'
    when 'tulang' then 'limbah'
    when 'ekor' then 'limbah'
    when 'kulit' then 'limbah'
    when 'sirip' then 'limbah'
  end;
$$;
revoke all on function private.kelompok_samping(text) from public, anon, authenticated;

-- Berat hasil produksi satu proyek per sumber: loin (per CO/natural), tiap jenis hasil samping, dan limbah total.
create or replace function private.berat_jasa(p_cycle uuid)
returns table (kelompok text, sumber text, kg numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select case when p.perlakuan_loin = 'co' then 'loin_co' else 'loin_natural' end,
         case when p.perlakuan_loin = 'co' then 'Loin CO' else 'Loin natural' end,
         sum(n.loin_kg)::numeric(12,3)
  from public.productions p join public.v_neraca_produksi n on n.production_id = p.id
  where p.cycle_id = p_cycle
  group by 1, 2
  having sum(n.loin_kg) > 0
  union all
  select private.kelompok_samping(k.nama), k.nama, sum(pc.kg)::numeric(12,3)
  from public.production_components pc
  join public.productions p on p.id = pc.production_id
  join public.component_categories k on k.id = pc.category_id
  where p.cycle_id = p_cycle
  group by k.nama
  having sum(pc.kg) > 0
  union all
  select 'limbah', 'Limbah (total)', sum(p.limbah_kg)::numeric(12,3)
  from public.productions p
  where p.cycle_id = p_cycle
  having coalesce(sum(p.limbah_kg), 0) > 0;
$$;
revoke all on function private.berat_jasa(uuid) from public, anon, authenticated;

-- ============================================================ 4. tagihan per batch
alter table public.sales_service_lines
  add column if not exists kelompok text check (kelompok in ('loin_co', 'loin_natural', 'rahang', 'toro', 'tetelan_merah', 'tetelan_hitam', 'limbah')),
  add column if not exists kg numeric(12,3) check (kg > 0),
  add column if not exists harga_per_kg numeric(16,2) check (harga_per_kg > 0);
alter table public.sales_service_lines drop constraint if exists sales_service_lines_per_kg;
alter table public.sales_service_lines add constraint sales_service_lines_per_kg check ((kelompok is null) = (kg is null) and (kg is null) = (harga_per_kg is null));

-- Rekap semua proyek jasa: hasil produksi per sumber, tagihan yg udah ada (kalau ada), dan isinya.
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
  perform private.wajib_izin('penjualan.read');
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

-- Bikin atau perbarui tagihan satu batch. p_baris: [{"kelompok": "loin_co", "kg": 812.5, "harga_per_kg": 15000}, ...].
-- Baris yg kg-nya kosong atau nol dilewatin. Belum ada tagihan: pesanan jasa dibikin dan invoice-nya langsung terbit.
-- Udah ada: wajib alasan, isinya diganti, invoice dihitung ulang (pajak dan diskon yg udah diatur tetap).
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
  perform private.wajib_izin('penjualan.write');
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

-- Isi invoice: baris jasa per kg ikut bawa kg dan tarifnya biar kelihatan di invoice.
create or replace function private.isi_invoice(p_order uuid, out baris jsonb, out subtotal numeric)
language plpgsql
stable
set search_path = ''
as $$
declare
  o public.sales_orders;
begin
  select * into o from public.sales_orders where id = p_order;
  if o.jenis = 'jasa' then
    select jsonb_agg(jsonb_build_object('uraian', l.keterangan, 'kelompok', 'jasa', 'jumlah', l.harga)
             || case when l.kg is not null then jsonb_build_object('kg', l.kg, 'harga_per_kg', l.harga_per_kg) else '{}'::jsonb end
             order by l.urutan, l.dibuat_pada, l.id), sum(l.harga)
    into baris, subtotal
    from public.sales_service_lines l where l.order_id = o.id and not l.batal;
  else
    select jsonb_agg(jsonb_build_object(
             'uraian', a.product_nama || coalesce(' ' || a.grade_kode, ''), 'unit', a.unit_kode, 'kelompok', a.kelompok,
             'kg', coalesce(a.kg_diterima, a.kg_kirim), 'dasar', case when a.kg_diterima is not null then 'diterima pembeli' else 'dikirim' end,
             'harga_per_kg', a.harga_per_kg, 'jumlah', round(coalesce(a.kg_diterima, a.kg_kirim) * a.harga_per_kg, 2)) order by a.dibuat_pada, a.id),
           sum(round(coalesce(a.kg_diterima, a.kg_kirim) * a.harga_per_kg, 2))
    into baris, subtotal
    from public.sale_allocations a where a.order_id = o.id and not a.batal;
  end if;
end;
$$;
revoke all on function private.isi_invoice(uuid) from public, anon, authenticated;

-- Tagihan per kg dikoreksi lewat rekap tagihan jasa produksi, bukan form jasa biasa (biar kg dan tarifnya nggak ilang).
create or replace function private.isi_baris_jasa(p_order uuid, p_baris jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  n int := 0;
  manual int := 0;
  hasil jsonb := '[]'::jsonb;
begin
  if exists (select 1 from public.sales_service_lines where order_id = p_order and not batal and kelompok is not null) then
    raise exception 'Ini tagihan jasa produksi per kg. Koreksinya lewat Keuangan, Jasa proses loin, Tagihan jasa per batch.' using errcode = 'KT001';
  end if;
  if p_baris is null or jsonb_typeof(p_baris) <> 'array' or jsonb_array_length(p_baris) = 0 then
    raise exception 'Isi minimal satu jasa.' using errcode = 'KT001';
  end if;
  update public.sales_service_lines set batal = true where order_id = p_order and not batal;
  for r in select * from jsonb_to_recordset(p_baris) as x(service_item_id uuid, keterangan text, harga numeric) loop
    n := n + 1;
    if r.service_item_id is null then
      manual := manual + 1;
    elsif not exists (select 1 from public.service_items where id = r.service_item_id) then
      raise exception 'Jasa yang dipilih nggak ada di daftar.' using errcode = 'KT001';
    end if;
    if length(trim(coalesce(r.keterangan, ''))) = 0 then
      raise exception 'Tulis keterangan jasa di baris %.', n using errcode = 'KT001';
    end if;
    if r.harga is null or r.harga <= 0 or round(r.harga, 2) <> r.harga then
      raise exception 'Harga jasa di baris % harus lebih dari nol.', n using errcode = 'KT001';
    end if;
    insert into public.sales_service_lines (order_id, service_item_id, keterangan, harga, urutan)
    values (p_order, r.service_item_id, trim(r.keterangan), r.harga, n);
    hasil := hasil || jsonb_build_array(jsonb_build_object('keterangan', trim(r.keterangan), 'harga', r.harga));
  end loop;
  if manual > 5 then
    raise exception 'Baris manual paling banyak 5.' using errcode = 'KT001';
  end if;
  if n > 10 then
    raise exception 'Satu pesanan jasa paling banyak 10 baris.' using errcode = 'KT001';
  end if;
  return hasil;
end;
$$;
revoke all on function private.isi_baris_jasa(uuid, jsonb) from public, anon, authenticated;

-- ============================================================ hak panggil
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.simpan_tarif_jasa(jsonb, text)',
    'public.atur_perlakuan_loin(uuid, text)',
    'public.rekap_jasa_produksi()',
    'public.simpan_tagihan_jasa_produksi(uuid, jsonb, date, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
revoke all on public.v_productions from anon;

-- Catat migrasinya biar Supabase tahu udah jalan.
insert into supabase_migrations.schema_migrations (version, name) values
  ('20261201000100', 'tarif_jasa_produksi')
on conflict do nothing;

commit;

-- Cek abis jalan (cuma baca): harus keluar 7 kelompok tarif, semuanya masih 0 (diisi dari aplikasi).
select kelompok, nama, harga_per_kg from public.tarif_jasa_produksi order by urutan;
notify pgrst, 'reload schema';
