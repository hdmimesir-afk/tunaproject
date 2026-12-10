-- Metode bayar kosong untuk riwayat lama dan pemanggil RPC lama.
alter table public.payments add column metode_bayar text
  check (metode_bayar in ('transfer', 'tunai'));
alter table public.customer_payments add column metode_bayar text
  check (metode_bayar in ('transfer', 'tunai'));

create or replace function public.catat_bayar(p_po uuid, p_jumlah numeric, p_tanggal date, p_catatan text, p_metode text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  po public.purchase_orders;
  sudah numeric(16,2);
  id_bayar uuid;
begin
  perform private.wajib_izin('pembayaran.write');
  if p_metode is null or p_metode not in ('transfer', 'tunai') then
    raise exception 'Pilih metode bayar: Transfer atau Tunai.' using errcode = 'KT001';
  end if;
  select * into po from public.purchase_orders where id = p_po for update;
  if not found then
    raise exception 'PO nggak ketemu.' using errcode = 'KT001';
  end if;
  if po.status_persetujuan <> 'disetujui' then
    raise exception 'PO % belum disetujui. Pembayarannya nunggu persetujuan dulu.', coalesce(po.kode, '(belum terbit)') using errcode = 'KT001';
  end if;
  if p_jumlah is null or p_jumlah <= 0 then
    raise exception 'Jumlah bayar harus lebih dari nol.' using errcode = 'KT001';
  end if;
  select coalesce(sum(jumlah), 0) into sudah from public.payments where po_id = po.id and not batal;
  if sudah + round(p_jumlah, 2) > po.total then
    raise exception 'Pembayaran lebih dari total PO. Sisa yang boleh dibayar: %.', (po.total - sudah)::text using errcode = 'KT001';
  end if;
  insert into public.payments (po_id, jumlah, tanggal, catatan, metode_bayar)
  values (po.id, round(p_jumlah, 2), coalesce(p_tanggal, current_date), coalesce(p_catatan, ''), p_metode)
  returning id into id_bayar;
  return id_bayar;
end;
$$;

create or replace function public.terima_pembayaran(p_invoice uuid, p_jumlah numeric, p_tanggal date, p_catatan text, p_metode text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.invoices;
  sudah numeric(16,2);
  id_bayar uuid;
begin
  perform private.wajib_izin('terima_bayar.write');
  if p_metode is null or p_metode not in ('transfer', 'tunai') then
    raise exception 'Pilih metode bayar: Transfer atau Tunai.' using errcode = 'KT001';
  end if;
  select * into i from public.invoices where id = p_invoice for update;
  if not found or i.status <> 'terbit' then
    raise exception 'Invoice tidak ditemukan atau sudah dibatalkan.' using errcode = 'KT001';
  end if;
  if p_jumlah is null or p_jumlah <= 0 or round(p_jumlah, 2) <> p_jumlah then
    raise exception 'Jumlah bayar harus lebih dari nol dengan paling banyak dua desimal.' using errcode = 'KT001';
  end if;
  select coalesce(sum(jumlah), 0) into sudah from public.customer_payments where invoice_id = i.id;
  if sudah + p_jumlah > i.total then
    raise exception 'Pembayaran melebihi tagihan. Sisa tagihan %.', (i.total - sudah)::text using errcode = 'KT001';
  end if;
  insert into public.customer_payments (invoice_id, jumlah, tanggal, catatan, metode_bayar)
  values (i.id, p_jumlah, coalesce(p_tanggal, current_date), coalesce(p_catatan, ''), p_metode)
  returning id into id_bayar;
  return id_bayar;
end;
$$;

create or replace function public.koreksi_uang_masuk(p_payment uuid, p_jumlah numeric, p_tanggal date, p_catatan text, p_alasan text, p_metode text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.customer_payments;
  i public.invoices;
  lain numeric(16,2);
  tgl date;
begin
  perform private.wajib_izin('terima_bayar.write');
  perform private.cek_alasan(p_alasan, 'Tulis alasan koreksinya.');
  select * into c from public.customer_payments where id = p_payment for update;
  if not found then
    raise exception 'Uang masuk nggak ketemu.' using errcode = 'KT001';
  end if;
  select * into i from public.invoices where id = c.invoice_id for update;
  if p_jumlah is null or p_jumlah <= 0 or round(p_jumlah, 2) <> p_jumlah then
    raise exception 'Jumlah bayar harus lebih dari nol dengan paling banyak dua desimal.' using errcode = 'KT001';
  end if;
  tgl := coalesce(p_tanggal, c.tanggal);
  if private.periode_ditutup(c.tanggal) or private.periode_ditutup(tgl) then
    raise exception 'Buku bulan % udah ditutup, jadi uang masuk % nggak bisa dikoreksi.',
      to_char(case when private.periode_ditutup(c.tanggal) then c.tanggal else tgl end, 'YYYY-MM'), c.kode using errcode = 'KT001';
  end if;
  select coalesce(sum(jumlah), 0) into lain from public.customer_payments where invoice_id = c.invoice_id and id <> c.id;
  if lain + p_jumlah > i.total then
    raise exception 'Pembayaran melebihi tagihan %. Maksimal %.', i.kode, (i.total - lain)::text using errcode = 'KT001';
  end if;
  update public.customer_payments set jumlah = p_jumlah, tanggal = tgl, catatan = coalesce(trim(p_catatan), ''), metode_bayar = coalesce(p_metode, c.metode_bayar) where id = c.id;
  update public.ledger set jumlah = p_jumlah, tanggal = tgl where ref_tabel = 'customer_payments' and ref_id = c.id;
  perform private.catat_koreksi('customer_payments', c.id, c.kode, p_alasan,
    jsonb_build_object('jumlah', c.jumlah, 'tanggal', c.tanggal, 'catatan', c.catatan, 'metode_bayar', c.metode_bayar),
    jsonb_build_object('jumlah', p_jumlah, 'tanggal', tgl, 'catatan', coalesce(trim(p_catatan), ''), 'metode_bayar', coalesce(p_metode, c.metode_bayar)));
end;
$$;

revoke execute on function public.catat_bayar(uuid, numeric, date, text, text) from public, anon;
grant execute on function public.catat_bayar(uuid, numeric, date, text, text) to authenticated;
revoke execute on function public.terima_pembayaran(uuid, numeric, date, text, text) from public, anon;
grant execute on function public.terima_pembayaran(uuid, numeric, date, text, text) to authenticated;
revoke execute on function public.koreksi_uang_masuk(uuid, numeric, date, text, text, text) from public, anon;
grant execute on function public.koreksi_uang_masuk(uuid, numeric, date, text, text, text) to authenticated;
