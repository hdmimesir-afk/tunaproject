import "server-only";
import { isKelompok } from "@/lib/logic/jasaProduksi";
import { createClient } from "@/lib/supabase/server";
import type { BatchJasa, TarifJasa } from "@/lib/types/jasaProduksi";

/* Tarif jasa produksi per kg dan rekap tagihan per batch (1 Des 2026). Sebelum migrasi 20261201000100 jalan, tabel dan
   fungsinya belum ada: daftarnya kosong aja, halaman tetap kebuka. */

export async function daftarTarifJasa(): Promise<TarifJasa[]> {
  const sb = await createClient();
  const { data, error } = await sb.from("tarif_jasa_produksi").select("id, kelompok, nama, keterangan, harga_per_kg, urutan").order("urutan");
  if (error) return [];
  return (data ?? []).filter((x) => isKelompok(x.kelompok)).map((x) => ({ ...(x as TarifJasa), harga_per_kg: Number(x.harga_per_kg) }));
}

const angkaAtauNull = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export async function rekapJasaProduksi(): Promise<BatchJasa[]> {
  const sb = await createClient();
  const { data, error } = await sb.rpc("rekap_jasa_produksi");
  if (error || !Array.isArray(data)) return [];
  return (data as Record<string, unknown>[]).map((r) => ({
    ...(r as unknown as BatchJasa),
    jumlah_produksi: Number(r.jumlah_produksi ?? 0),
    produksi_berjalan: Number(r.produksi_berjalan ?? 0),
    berat: ((r.berat as { kelompok: string | null; sumber: string; kg: number }[]) ?? []).map((b) => ({
      kelompok: isKelompok(b.kelompok) ? b.kelompok : null, sumber: b.sumber, kg: Number(b.kg),
    })),
    tagihan: ((r.tagihan as { kelompok: string; kg: number; harga_per_kg: number; jumlah: number }[]) ?? [])
      .filter((b) => isKelompok(b.kelompok))
      .map((b) => ({ kelompok: b.kelompok as BatchJasa["tagihan"][number]["kelompok"], kg: Number(b.kg), harga_per_kg: Number(b.harga_per_kg), jumlah: Number(b.jumlah) })),
    subtotal: angkaAtauNull(r.subtotal),
    diskon: angkaAtauNull(r.diskon),
    pajak: angkaAtauNull(r.pajak),
    total: angkaAtauNull(r.total),
  }));
}
